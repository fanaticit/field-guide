#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────
// Interactive build + Cloudflare Pages preview loop.
//
// Runs `npm run build` and starts `npm run preview` (wrangler).
// Press `r` anytime in the terminal to stop the preview server,
// rebuild from scratch, and start it back up — without needing
// Ctrl+C or retyping commands.
// ─────────────────────────────────────────────────────────────
import { spawn, spawnSync } from 'node:child_process';
import readline from 'node:readline';

let activeProc = null;
let isBusy = false;
let isShuttingDown = false;

const COLOR = {
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  dim: '\x1b[2m',
  reset: '\x1b[0m',
};

function printHint() {
  console.log(
    `\n${COLOR.cyan}➜ Press [r] to rebuild & restart  •  [q] or Ctrl+C to quit${COLOR.reset}\n`,
  );
}

function killProcessTree(proc, signal = 'SIGTERM') {
  if (!proc?.pid) return;
  try {
    if (process.platform !== 'win32') {
      // Children are spawned with `detached: true`, so negative PID kills the
      // entire process group (npm -> npx -> wrangler -> workerd).
      process.kill(-proc.pid, signal);
      return;
    }
    // Windows has no process groups: end the shell and everything it started,
    // otherwise wrangler keeps running and holds the port.
    const { status } = spawnSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], {
      stdio: 'ignore',
    });
    if (status === 0) return;
  } catch {
    // Process group may already have exited.
  }
  try {
    proc.kill(signal);
  } catch {
    // Ignore if already exited.
  }
}

function stopActiveProcess() {
  const proc = activeProc;
  if (!proc) return Promise.resolve();

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(forceKillTimer);
      if (activeProc === proc) {
        activeProc = null;
      }
      resolve();
    };

    proc.once('exit', finish);
    proc.once('error', finish);

    killProcessTree(proc, 'SIGTERM');

    const forceKillTimer = setTimeout(() => {
      killProcessTree(proc, 'SIGKILL');
      finish();
    }, 3000);
  });
}

function runBuild() {
  return new Promise((resolve) => {
    console.log(`${COLOR.yellow}⚙ Running npm run build...${COLOR.reset}\n`);
    const child = spawn('npm run build', {
      shell: true, // Node on Windows refuses to spawn npm.cmd without a shell (EINVAL).
      stdio: ['ignore', 'inherit', 'inherit'],
      detached: process.platform !== 'win32',
      env: { ...process.env, FORCE_COLOR: process.env.FORCE_COLOR ?? '1' },
    });
    activeProc = child;

    child.once('exit', (code, signal) => {
      if (activeProc === child) {
        activeProc = null;
      }
      resolve({ code, signal });
    });

    child.once('error', (err) => {
      console.error(`${COLOR.red}✖ Failed to start build:${COLOR.reset}`, err.message);
      if (activeProc === child) {
        activeProc = null;
      }
      resolve({ code: 1, signal: null });
    });
  });
}

function startPreview() {
  console.log(`\n${COLOR.green}✔ Build succeeded. Starting preview server...${COLOR.reset}\n`);
  let shownReadyHint = false;

  // Keep stdin as an open pipe so wrangler does not attach to TTY raw mode
  // (which would intercept keypresses from this wrapper) or exit on stdin EOF.
  const child = spawn('npm run preview', {
    shell: true,
    stdio: ['pipe', 'pipe', 'pipe'],
    detached: process.platform !== 'win32',
    env: { ...process.env, FORCE_COLOR: process.env.FORCE_COLOR ?? '1' },
  });
  activeProc = child;

  const fallbackHintTimer = setTimeout(() => {
    if (!shownReadyHint && activeProc === child && !isShuttingDown) {
      shownReadyHint = true;
      printHint();
    }
  }, 8000);

  const forward = (stream) => (chunk) => {
    stream.write(chunk);
    if (!shownReadyHint && /Ready on/i.test(chunk.toString())) {
      shownReadyHint = true;
      clearTimeout(fallbackHintTimer);
      printHint();
    }
  };

  child.stdout?.on('data', forward(process.stdout));
  child.stderr?.on('data', forward(process.stderr));

  child.once('exit', (code, signal) => {
    clearTimeout(fallbackHintTimer);
    if (activeProc === child) {
      activeProc = null;
      if (!isShuttingDown && !isBusy) {
        console.log(
          `\n${COLOR.yellow}⚠ Preview server stopped (${signal ?? `exit ${code}`}).${COLOR.reset}`,
        );
        printHint();
      }
    }
  });
}

async function buildAndStart() {
  if (isBusy || isShuttingDown) {
    if (isBusy) {
      console.log(`${COLOR.dim}Build/restart already in progress...${COLOR.reset}`);
    }
    return;
  }

  isBusy = true;
  try {
    if (activeProc) {
      console.log(`\n${COLOR.cyan}↻ Stopping preview server...${COLOR.reset}`);
      await stopActiveProcess();
    }
    if (isShuttingDown) return;

    const { code } = await runBuild();
    if (isShuttingDown) return;

    if (code !== 0) {
      console.log(`\n${COLOR.red}✖ Build failed (exit ${code ?? 'unknown'}).${COLOR.reset}`);
      printHint();
      return;
    }

    startPreview();
  } finally {
    isBusy = false;
  }
}

async function shutdown(exitCode = 0) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  if (process.stdin.isTTY) {
    try {
      process.stdin.setRawMode(false);
    } catch {
      // Ignore TTY teardown errors.
    }
    process.stdin.pause();
  }

  console.log(`\n${COLOR.dim}Shutting down...${COLOR.reset}`);
  await stopActiveProcess();
  process.exit(exitCode);
}

function setupInput() {
  if (process.stdin.isTTY) {
    readline.emitKeypressEvents(process.stdin);
    process.stdin.setRawMode(true);
    process.stdin.resume();

    process.stdin.on('keypress', (str, key) => {
      if ((key?.ctrl && key?.name === 'c') || str === '\u0003') {
        void shutdown(0);
        return;
      }

      const name = key?.name?.toLowerCase() ?? str?.toLowerCase();
      if (name === 'q') {
        void shutdown(0);
      } else if (name === 'r') {
        void buildAndStart();
      }
    });
  } else {
    // Non-TTY fallback: accept line-based `r` / `q`.
    const rl = readline.createInterface({ input: process.stdin });
    rl.on('line', (line) => {
      const cmd = line.trim().toLowerCase();
      if (cmd === 'q') {
        void shutdown(0);
      } else if (cmd === 'r') {
        void buildAndStart();
      }
    });
  }
}

process.on('SIGINT', () => void shutdown(0));
process.on('SIGTERM', () => void shutdown(0));

setupInput();
void buildAndStart();
