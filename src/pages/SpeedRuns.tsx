// ─────────────────────────────────────────────────────────────
// SpeedRuns — leaderboards for Arena, Radiant Hunt, Monster Challenge and Apex
// Challenge (/speed-runs).
// The address holds the board (?board=arena-w9-solo), co-op (&coop=1), the
// adventurer (&adventurer=…) and an open run (&run=…), so any view can be shared.
// ─────────────────────────────────────────────────────────────
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Plus } from 'lucide-react';
import PageTitlePanel from '../components/layout/PageTitlePanel';
import LoginModal from '../components/auth/LoginModal';
import RunForm from '../components/runs/RunForm';
import NextBoards from '../components/runs/NextBoards';
import RunRow from '../components/runs/RunRow';
import { AdventurerIcon, Choice, MonsterName, PeriodSelect } from '../components/runs/parts';
import { useRunAdventurers, useRunBoards, useRuns } from '../hooks/useRuns';
import { useAuthStore } from '../store/authStore';
import { useUIStore } from '../store/uiStore';
import { boardOfType, formatTime, isLive, MODE_IDS, MODES, periodsOf, rankRuns, typesOf, type Run, type RunBoard, type RunMode } from '../lib/runs';
import { cn } from '../lib/utils';

const INTRO_HIDDEN_KEY = 'speed-runs-intro-hidden';
const SELECT = 'min-w-0 flex-1 rounded-lg sm:flex-none border border-white/10 bg-mh-slate-800 px-3 py-2 text-sm font-semibold text-white focus:border-[var(--theme-accent)] focus:outline-none';

function Targets({ board }: { board: RunBoard }) {
  const ranks = [
    ['S', board.s_ms, 'text-rarity-superior'],
    ['A', board.a_ms, 'text-rarity-epic'],
    ['B', board.b_ms, 'text-rarity-rare'],
  ] as const;
  // Radiant Hunt ranks by difficulty, so only its limit is worth showing
  const targets = [...(board.mode === 'radiant' ? [] : ranks), ['Limit', board.limit_ms, 'text-mh-slate-300'] as const];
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

/** The run form: closed, adding a run, or changing one */
type FormState = { run?: Run } | null;

function Board({ boards, next, board, form, setForm }: { boards: RunBoard[]; next: RunBoard[]; board: RunBoard; form: FormState; setForm: (form: FormState) => void }) {
  const user = useAuthStore((s) => s.user);
  const [params, setParams] = useSearchParams();
  const adventurers = useRunAdventurers();
  const { data: allRuns = [], isLoading, isError } = useRuns({ boardId: board.id });
  const { data: myRuns = [] } = useRuns({ authorId: user?.id });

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

  const mode = MODES[board.mode];
  const periods = periodsOf(boards, board.mode);
  const types = typesOf(boards, board);
  const goMode = (to: RunMode) => {
    const first = boards.find((b) => b.mode === to); // newest first, then in order of type
    if (first && to !== board.mode) go({ board: first.id, coop: false });
  };

  const runs = allRuns.filter((r) => r.co_op === coOp);
  const played = (r: Run) => [r.adventurer_id, r.s2_adventurer_id].filter((id): id is string => Boolean(id));
  const ranked = rankRuns(adventurerId ? runs.filter((r) => played(r).includes(adventurerId)) : runs);
  const hidden = runs.filter((r) => r.hidden); // only its hunter and admins are sent these
  const filterIds = board.mode === 'arena' ? board.adventurer_ids : [...new Set(runs.flatMap((r) => (r.hidden ? [] : played(r))))];
  const ended = !isLive(board);

  const row = (run: Run, place?: number) => (
    <RunRow
      key={run.id}
      run={run}
      board={board}
      place={place}
      best={ranked[0]?.run}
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
        <Choice
          label="Challenge"
          options={MODE_IDS.filter((m) => boards.some((b) => b.mode === m)).map((m) => ({ id: m, label: MODES[m].label }))}
          value={board.mode}
          onChange={goMode}
        />
        <PeriodSelect periods={periods} board={board} onChange={(to) => go({ board: boardOfType(boards, to, board.variant).id })} className={SELECT} />
      </div>

      <section className="mho-panel mho-card-rarity flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <h2 className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-2">
            {board.monster ? <MonsterName monster={board.monster} big /> : <span className="font-display text-xl font-bold text-white">{mode.label}</span>}
            {board.monster_2 && <span className="hidden text-sm font-normal text-mh-slate-400 sm:inline">then</span>}
            <MonsterName monster={board.monster_2} big />
          </h2>
          <div className="sm:ml-auto">
            <Targets board={board} />
          </div>
        </div>
        {(types.length > 1 || board.mode === 'apex') && (
          <div className="flex flex-wrap items-center gap-2">
            {board.mode === 'monster' && <span className="text-sm font-semibold text-mh-slate-200">Master</span>}
            {types.length > 1 && (
              <Choice label={mode.typeLabel} options={types} value={board.variant} onChange={(v) => go({ board: boardOfType(boards, board, v).id })} />
            )}
            {board.mode === 'apex' && (
              <Choice label="Hunters" options={[{ id: 'solo', label: 'Solo' }, { id: 'coop', label: 'Co-op' }]} value={coOp ? 'coop' : 'solo'} onChange={(v) => go({ coop: v === 'coop' })} />
            )}
          </div>
        )}
        {board.mode === 'radiant' && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-mh-slate-200">
            <span className="text-xs text-mh-slate-400">Bonus coins</span>
            {board.adventurer_ids.map((id) => (
              <span key={id} className="inline-flex items-center gap-2">
                <AdventurerIcon adventurer={adventurers.get(id)} size={28} /> {adventurers.get(id)?.name}
              </span>
            ))}
          </div>
        )}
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
            {[board.note?.replace(/\.?$/, '.'), board.mode === 'radiant' && !ended ? 'Trial times count too.' : null, ended ? `This ${mode.period} is over. You can still add a run you did in it.` : null].filter(Boolean).join(' ')}
          </p>
        )}
      </section>

      {!ended && <NextBoards key={board.mode} boards={next.filter((b) => b.mode === board.mode)} adventurers={adventurers} />}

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
    </>
  );
}

export default function SpeedRuns() {
  const theme = useUIStore((s) => s.getThemeForPath('/speed-runs'));
  const [params] = useSearchParams();
  const { data, isLoading, isError } = useRunBoards();
  const boards = data?.open;
  const user = useAuthStore((s) => s.user);
  const { isLoading: myRunsLoading } = useRuns({ authorId: user?.id }); // the form starts from these
  const [form, setForm] = useState<FormState>(null);
  const [loginOpen, setLoginOpen] = useState(false);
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
      >
        <button
          type="button"
          onClick={() => (user ? setForm({}) : setLoginOpen(true))}
          disabled={!board || (Boolean(user) && myRunsLoading)}
          className="btn-mho-gold shrink-0 !px-3 !py-1.5 !text-xs"
        >
          <Plus size={15} />
          <span>Add your run</span>
        </button>
      </PageTitlePanel>
      {isError ? (
        <p role="alert" className="text-sm text-mh-slate-300">The boards couldn’t be loaded. Refresh the page to try again.</p>
      ) : isLoading ? (
        <p className="text-sm text-mh-slate-400">Loading boards…</p>
      ) : !board || !data ? (
        <p className="text-sm text-mh-slate-300">No boards are open right now.</p>
      ) : (
        <>
          {wanted && wanted !== board.id && (
            <p role="status" className="text-sm text-mh-slate-300">That board isn’t open. Boards are cleared after their season. Here’s the latest one.</p>
          )}
          <Board boards={data.open} next={data.next} board={board} form={form} setForm={setForm} />
        </>
      )}
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </div>
  );
}
