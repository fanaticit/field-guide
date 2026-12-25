// ─────────────────────────────────────────────────────────────
// SpeedRuns — leaderboards for Arena and Apex Challenge (/speed-runs).
// The address holds the board (?board=arena-w9-solo), co-op (&coop=1), the
// adventurer (&adventurer=…) and an open run (&run=…), so any view can be shared.
// ─────────────────────────────────────────────────────────────
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Plus } from 'lucide-react';
import PageTitlePanel from '../components/layout/PageTitlePanel';
import LoginModal from '../components/auth/LoginModal';
import RunForm from '../components/runs/RunForm';
import RunRow from '../components/runs/RunRow';
import { AdventurerIcon, Choice } from '../components/runs/parts';
import { useRunAdventurers, useRunBoards, useRuns } from '../hooks/useRuns';
import { useAuthStore } from '../store/authStore';
import { useUIStore } from '../store/uiStore';
import { boardPeriod, formatTime, MODE_LABEL, rankRuns, VARIANTS, weekLabel, type Run, type RunBoard, type RunMode } from '../lib/runs';
import { cn } from '../lib/utils';

const INTRO_HIDDEN_KEY = 'speed-runs-intro-hidden';
const MODES: { id: RunMode; label: string }[] = [
  { id: 'arena', label: MODE_LABEL.arena },
  { id: 'apex', label: MODE_LABEL.apex },
];
const SELECT = 'min-w-0 flex-1 rounded-lg sm:flex-none border border-white/10 bg-mh-slate-800 px-3 py-2 text-sm font-semibold text-white focus:border-[var(--theme-accent)] focus:outline-none';

function Targets({ board }: { board: RunBoard }) {
  const targets = [
    ['S', board.s_ms, 'text-rarity-superior'],
    ['A', board.a_ms, 'text-rarity-epic'],
    ['B', board.b_ms, 'text-rarity-rare'],
    ['Limit', board.limit_ms, 'text-mh-slate-300'],
  ] as const;
  return (
    <dl className="flex gap-4 sm:gap-6">
      {targets.map(([name, ms, colour]) => (
        <div key={name}>
          <dt className={cn('font-display text-xs font-bold', colour)}>{name}</dt>
          <dd className="font-display text-base font-bold tabular-nums text-white">{formatTime(ms)}</dd>
        </div>
      ))}
    </dl>
  );
}

function Board({ boards, board }: { boards: RunBoard[]; board: RunBoard }) {
  const user = useAuthStore((s) => s.user);
  const [params, setParams] = useSearchParams();
  const adventurers = useRunAdventurers();
  const { data: allRuns = [], isLoading, isError } = useRuns({ boardId: board.id });
  const { data: myRuns = [], isLoading: myRunsLoading } = useRuns({ authorId: user?.id });
  const [form, setForm] = useState<{ run?: Run } | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);

  const coOp = board.mode === 'apex' && params.get('coop') === '1';
  const adventurerId = params.get('adventurer');
  const openRun = params.get('run');

  /** Changes the address; anything not named is dropped, except the board and co-op */
  const go = (next: { board?: string; coop?: boolean; adventurer?: string | null; run?: string | null }) => {
    const p = new URLSearchParams({ board: next.board ?? board.id });
    if (next.coop ?? coOp) p.set('coop', '1');
    if (next.adventurer) p.set('adventurer', next.adventurer);
    if (next.run) p.set('run', next.run);
    setParams(p, { replace: true, preventScrollReset: true });
  };

  const sameMode = boards.filter((b) => b.mode === board.mode);
  const samePeriod = (b: RunBoard) => b.season === board.season && b.week === board.week;
  const periods = sameMode.filter((b, i) => sameMode.findIndex((x) => x.season === b.season && x.week === b.week) === i);
  const periodId = periods.find(samePeriod)?.id ?? board.id;
  /** The same Solo/Squad or difficulty in another week or season */
  const goPeriod = (id: string) => {
    const to = sameMode.find((b) => b.id === id);
    const match = to && sameMode.find((b) => b.season === to.season && b.week === to.week && b.variant === board.variant);
    if (to) go({ board: (match ?? to).id });
  };
  const goMode = (mode: RunMode) => {
    const inMode = boards.filter((b) => b.mode === mode);
    const first = inMode.find((b) => b.season === inMode[0].season && b.week === inMode[0].week && b.variant === VARIANTS[mode][0].id) ?? inMode[0];
    if (first && mode !== board.mode) go({ board: first.id, coop: false });
  };

  const runs = allRuns.filter((r) => r.co_op === coOp);
  const ranked = rankRuns(adventurerId ? runs.filter((r) => r.adventurer_id === adventurerId) : runs);
  const hidden = runs.filter((r) => r.hidden); // only its hunter and admins are sent these
  const filterIds = board.mode === 'arena' ? board.adventurer_ids : [...new Set(runs.flatMap((r) => (r.hidden || !r.adventurer_id ? [] : [r.adventurer_id])))];
  const ended = Date.parse(board.ends_at) < Date.now();

  const add = () => (user ? setForm({}) : setLoginOpen(true));
  const row = (run: Run, place?: number) => (
    <RunRow
      key={run.id}
      run={run}
      board={board}
      place={place}
      bestMs={ranked[0]?.run.time_ms}
      adventurers={adventurers}
      open={openRun === run.id}
      arrive={openRun === run.id}
      onToggle={() => go({ adventurer: adventurerId, run: openRun === run.id ? null : run.id })}
      onEdit={() => setForm({ run })}
    />
  );

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Choice label="Challenge" options={MODES.filter((m) => boards.some((b) => b.mode === m.id))} value={board.mode} onChange={goMode} />
        {board.mode === 'arena' ? (
          <select aria-label="Week" value={periodId} onChange={(e) => goPeriod(e.target.value)} className={SELECT}>
            {periods.map((b) => (
              <option key={b.id} value={b.id}>
                {weekLabel(b)}{Date.parse(b.ends_at) > Date.now() ? ' (this week)' : ''}
              </option>
            ))}
          </select>
        ) : (
          <select aria-label="Season" value={periodId} onChange={(e) => goPeriod(e.target.value)} className={SELECT}>
            {periods.map((b) => (
              <option key={b.id} value={b.id}>{boardPeriod(b)}</option>
            ))}
          </select>
        )}
        <button type="button" onClick={add} disabled={Boolean(user) && myRunsLoading} className="btn-mho-gold ml-auto !px-4 !py-2.5">
          <Plus size={16} /> Add your run
        </button>
      </div>

      <section className="mho-panel mho-card-rarity flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <div className="flex min-w-0 items-center gap-3">
            {board.monster?.icon && <img src={board.monster.icon} alt="" className="h-16 w-16 shrink-0 object-contain" />}
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">{board.monster?.name ?? MODE_LABEL[board.mode]}</h2>
          </div>
          <div className="sm:ml-auto">
            <Targets board={board} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Choice
            label={board.mode === 'arena' ? 'Arena type' : 'Difficulty'}
            options={VARIANTS[board.mode].filter((v) => sameMode.some((b) => samePeriod(b) && b.variant === v.id))}
            value={board.variant}
            onChange={(v) => go({ board: sameMode.find((b) => samePeriod(b) && b.variant === v)?.id })}
          />
          {board.mode === 'apex' && (
            <Choice label="Hunters" options={[{ id: 'solo', label: 'Solo' }, { id: 'coop', label: 'Co-op' }]} value={coOp ? 'coop' : 'solo'} onChange={(v) => go({ coop: v === 'coop' })} />
          )}
        </div>
        {filterIds.length > 0 && (
          <div role="group" aria-label="Adventurer" className="flex flex-wrap gap-2">
            {[null, ...filterIds].map((id) => (
              <button
                key={id ?? 'all'}
                type="button"
                aria-pressed={adventurerId === id}
                onClick={() => go({ adventurer: id })}
                className={cn(
                  'inline-flex h-10 items-center gap-2 rounded-lg border px-2.5 text-xs font-semibold',
                  adventurerId === id ? 'border-[var(--theme-accent)] bg-white/10 text-white' : 'border-white/10 text-mh-slate-300 hover:border-white/30'
                )}
              >
                {id && <AdventurerIcon adventurer={adventurers.get(id)} size={26} />}
                {id ? adventurers.get(id)?.name : 'Everyone'}
              </button>
            ))}
          </div>
        )}
        {(board.note || ended) && (
          <p className="text-xs text-mh-slate-300">
            {[board.note?.replace(/\.?$/, '.'), ended ? `This ${board.mode === 'arena' ? 'week' : 'season'} is over. You can still add a run you did in it.` : null].filter(Boolean).join(' ')}
          </p>
        )}
      </section>

      {isError ? (
        <p role="alert" className="text-sm text-mh-slate-300">The runs couldn’t be loaded. Refresh the page to try again.</p>
      ) : isLoading ? (
        <p className="text-sm text-mh-slate-400">Loading runs…</p>
      ) : ranked.length ? (
        <ol className="flex flex-col gap-2" aria-label="Leaderboard">
          {ranked.map(({ run, place }) => row(run, place))}
        </ol>
      ) : (
        <div className="mho-panel flex flex-col items-center gap-3 px-4 py-10 text-center">
          <p className="font-display text-lg font-bold text-white">1st place is open</p>
          <p className="text-sm text-mh-slate-300">
            {adventurerId ? `Nobody has added a run with ${adventurers.get(adventurerId)?.name ?? 'this adventurer'} yet.` : 'Nobody has added a run here yet.'}
          </p>
        </div>
      )}

      {hidden.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-display text-base font-bold text-white">Hidden runs</h2>
          <p className="text-sm text-mh-slate-400">An admin took these off the board. Only the hunter who added a run and admins can see it here.</p>
          <ul className="flex flex-col gap-2">{hidden.map((r) => row(r))}</ul>
        </section>
      )}

      {form && user && (
        <RunForm
          userId={user.id}
          boards={boards}
          boardId={board.id}
          coOp={coOp}
          myRuns={myRuns}
          run={form.run}
          onClose={() => setForm(null)}
          onSaved={(savedBoard, run, savedCoOp) => {
            setForm(null);
            go({ board: savedBoard, coop: savedCoOp, run });
          }}
        />
      )}
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </>
  );
}

export default function SpeedRuns() {
  const theme = useUIStore((s) => s.getThemeForPath('/speed-runs'));
  const [params] = useSearchParams();
  const { data: boards, isLoading, isError } = useRunBoards();
  const [introHidden, setIntroHidden] = useState(() => {
    try {
      return localStorage.getItem(INTRO_HIDDEN_KEY) === '1';
    } catch {
      return false;
    }
  });
  const toggleIntro = () => {
    setIntroHidden(!introHidden);
    try {
      localStorage.setItem(INTRO_HIDDEN_KEY, introHidden ? '0' : '1');
    } catch {
      /* storage blocked */
    }
  };

  const wanted = params.get('board');
  // Newest Arena week, Solo, unless the address names a board
  const board =
    boards?.find((b) => b.id === wanted) ?? boards?.find((b) => b.mode === 'arena' && b.variant === 'solo') ?? boards?.[0];

  return (
    <div data-rarity-theme={theme} className="section-theme mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 pb-6 pt-5 lg:px-6 lg:pt-7">
      <PageTitlePanel
        icon="/img/ui/AggPageIcon_Rank.png"
        title="Speed Runs"
        description="Watch the fastest hunts, see the squads and builds behind them, and add your own."
        hidden={introHidden}
        onToggleHidden={toggleIntro}
      />
      {isError ? (
        <p role="alert" className="text-sm text-mh-slate-300">The boards couldn’t be loaded. Refresh the page to try again.</p>
      ) : isLoading ? (
        <p className="text-sm text-mh-slate-400">Loading boards…</p>
      ) : !board || !boards ? (
        <p className="text-sm text-mh-slate-300">No boards are open right now.</p>
      ) : (
        <>
          {wanted && wanted !== board.id && (
            <p role="status" className="text-sm text-mh-slate-300">That board isn’t open. Arena weeks are cleared when their season ends. Here’s the latest one.</p>
          )}
          <Board boards={boards} board={board} />
        </>
      )}
    </div>
  );
}
