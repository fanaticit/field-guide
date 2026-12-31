// ─────────────────────────────────────────────────────────────
// SpeedRuns — leaderboards for Extreme Free Hunts, Arena, Radiant Hunt, Monster
// Challenge, Apex Challenge and limited-time events (/speed-runs).
// It opens on the board that got a run most recently, even if its week is over, so
// there is always a run to see. The address holds the board (?board=arena-w9-solo,
// or only a mode such as ?board=arena), co-op (&coop=1), the adventurer
// (&adventurer=…) and an open run (&run=…), so any view can be shared.
// ?board=extreme shows every Extreme Free Hunt with its fastest time. &add=1 opens the
// form for adding a run, with &build=… linked (from the home page and the invite).
// ─────────────────────────────────────────────────────────────
import { useEffect, useState } from 'react';
import { useSearchParams } from '../i18n/router';
import { Plus } from 'lucide-react';
import PageTitlePanel from '../components/layout/PageTitlePanel';
import LoginModal from '../components/auth/LoginModal';
import RunForm from '../components/runs/RunForm';
import EventArt from '../components/runs/EventArt';
import EventList from '../components/runs/EventList';
import HuntGrid from '../components/runs/HuntGrid';
import NextBoards from '../components/runs/NextBoards';
import OvertakenNotice from '../components/runs/OvertakenNotice';
import RunRow from '../components/runs/RunRow';
import { AdventurerIcon, Choice, MonsterName, PeriodSelect } from '../components/runs/parts';
import { useRunAdventurers, useLatestRuns, useRunBoards, useRuns } from '../hooks/useRuns';
import { useOvertakenModes } from '../hooks/useOvertaken';
import { useAuthStore } from '../store/authStore';
import { useUIStore } from '../store/uiStore';
import { boardOfType, boardPeriod, firstBoard, formatTime, hasCoOp, isHunt, isLive, MODE_IDS, MODES, periodsOf, rankRuns, ranksByLevel, typesOf, usesPoints, weekLabel, type Run, type RunBoard, type RunMode } from '../lib/runs';
import { forgetBuild } from '../lib/runInvite';
import { cn } from '../lib/utils';
import { useT } from '../i18n/useT';
import { msg } from '../i18n/translate';

const INTRO_HIDDEN_KEY = 'speed-runs-intro-hidden';
const SELECT = 'min-w-0 flex-1 rounded-lg sm:flex-none border border-white/10 bg-mh-slate-800 px-3 py-2 text-sm font-semibold text-white focus:border-[var(--theme-accent)] focus:outline-none';

function Targets({ board }: { board: RunBoard }) {
  const t = useT();
  const ranks = [
    ['S', board.s_ms, 'text-rarity-superior'],
    ['A', board.a_ms, 'text-rarity-epic'],
    ['B', board.b_ms, 'text-rarity-rare'],
  ] as const;
  // Radiant Hunt and events rank by difficulty, so only the limit is worth showing
  const targets = [...(ranksByLevel(board.mode) ? [] : ranks), ['Limit', board.limit_ms, 'text-mh-slate-300'] as const];
  return (
    <dl className="flex gap-4 sm:gap-6">
      {targets.map(([name, ms, colour]) => (
        <div key={name}>
          <dt className={cn('font-display text-xs font-bold', colour)}>{t(name)}</dt>
          <dd className="font-display text-base font-bold tabular-nums text-white">{t(formatTime(ms))}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The run form: closed, adding a run, or changing one */
type FormState = { run?: Run; buildId?: string } | null;

/** Changes the address; anything not named is dropped, except the board and co-op. */
type Go = (next: { board?: string; coop?: boolean; adventurer?: string | null; run?: string | null }) => void;

const HUNTERS = [{ id: 'solo', label: msg('Solo') }, { id: 'coop', label: 'Co-op' }];
const HuntersChoice = ({ coOp, go }: { coOp: boolean; go: Go }) => {
  const t = useT();
  return (
  <Choice label={t('Hunters')} options={HUNTERS} value={coOp ? 'coop' : 'solo'} onChange={(v) => go({ coop: v === 'coop' })} />
);
};

function Board({ boards, next, board, coOp, go, onEdit }: { boards: RunBoard[]; next: RunBoard[]; board: RunBoard; coOp: boolean; go: Go; onEdit: (run: Run) => void }) {
  const t = useT();
  const [params] = useSearchParams();
  const adventurers = useRunAdventurers();
  const { data: allRuns = [], isLoading, isError } = useRuns({ boardId: board.id });

  const adventurerId = params.get('adventurer');
  const openRun = params.get('run');
  const mode = MODES[board.mode];
  const types = typesOf(boards, board);

  const runs = allRuns.filter((r) => r.co_op === coOp);
  const played = (r: Run) => [r.adventurer_id, r.s2_adventurer_id].filter((id): id is string => Boolean(id));
  const ranked = rankRuns(adventurerId ? runs.filter((r) => played(r).includes(adventurerId)) : runs);
  const hidden = runs.filter((r) => r.hidden); // only its hunter and admins are sent these
  const filterIds = board.mode === 'arena' ? board.adventurer_ids : [...new Set(runs.flatMap((r) => (r.hidden ? [] : played(r))))];
  const ended = !isLive(board);
  const coOpBoard = hasCoOp(board);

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
      onEdit={() => onEdit(run)}
    />
  );

  return (
    <>
      <section className="mho-panel mho-card-rarity relative isolate flex flex-col gap-4 overflow-hidden p-4">
        <EventArt board={board} />
        {board.mode === 'event' && (
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-display text-lg font-bold text-white">{boardPeriod(board)}</span>
            <span className="text-sm text-mh-slate-300">{weekLabel(board)}{ended ? '' : ' (now)'}</span>
          </p>
        )}
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <h2 className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-2">
            {board.monster ? <MonsterName monster={board.monster} big /> : <span className="font-display text-xl font-bold text-white">{t(mode.label)}</span>}
            {board.monster_2 && <span className="hidden text-sm font-normal text-mh-slate-400 sm:inline">{t('then')}</span>}
            <MonsterName monster={board.monster_2} big />
          </h2>
          <div className="sm:ml-auto">
            <Targets board={board} />
          </div>
        </div>
        {(types.length > 1 || coOpBoard) && (
          <div className="flex flex-wrap items-center gap-2">
            {board.mode === 'monster' && <span className="text-sm font-semibold text-mh-slate-200">{t('Master')}</span>}
            {isHunt(board.mode) && <span className="text-sm font-semibold text-mh-slate-200">{t(boardPeriod(board))}</span>}
            {types.length > 1 && (
              <Choice label={mode.typeLabel} options={types} value={board.variant} onChange={(v) => go({ board: boardOfType(boards, board, v).id })} />
            )}
            {coOpBoard && <HuntersChoice coOp={coOp} go={go} />}
          </div>
        )}
        {board.mode === 'radiant' && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-mh-slate-200">
            <span className="text-xs text-mh-slate-400">{t('Bonus coins')}</span>
            {board.adventurer_ids.map((id) => (
              <span key={id} className="inline-flex items-center gap-2">
                <AdventurerIcon adventurer={adventurers.get(id)} size={28} /> {t(adventurers.get(id)?.name)}
              </span>
            ))}
          </div>
        )}
        {filterIds.length > 0 && (
          <div role="group" aria-label={t('Adventurer')} className="flex flex-wrap gap-2">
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
                {id ? t(adventurers.get(id)?.name) : 'Everyone'}
              </button>
            ))}
          </div>
        )}
        {(board.note || ended || board.mode === 'event') && (
          <p className="text-xs text-mh-slate-300">
            {[board.mode === 'event' ? t(usesPoints(board) ? 'Ranked by points, then time.' : 'Ranked by Challenge Level, then time.') : null, t(board.note?.replace(/\.?$/, '.')), board.mode === 'radiant' && !ended ? t('Trial times count too.') : null, ended ? t(`This ${mode.period} is over. You can still add a run you did in it.`) : null].filter(Boolean).join(' ')}
          </p>
        )}
      </section>

      {!ended && <NextBoards key={`next-${board.mode}`} boards={next.filter((b) => b.mode === board.mode)} adventurers={adventurers} />}

      {isError ? (
        <p role="alert" className="text-sm text-mh-slate-300">{t('The runs couldn’t be loaded. Refresh the page to try again.')}</p>
      ) : isLoading ? (
        <p className="text-sm text-mh-slate-400">{t('Loading runs…')}</p>
      ) : ranked.length ? (
        <ol className="flex flex-col gap-2" aria-label={t('Leaderboard')}>
          {ranked.map(({ run, place }) => row(run, place))}
        </ol>
      ) : (
        <div className="mho-panel flex flex-col items-center gap-3 px-4 py-10 text-center">
          <p className="font-display text-lg font-bold text-white">{t('1st place is open')}</p>
          <p className="text-sm text-mh-slate-300">
            {adventurerId ? t('Nobody has added a run with {value} yet.', { value: adventurers.get(adventurerId)?.name ?? 'this adventurer' }) : t('Nobody has added a run here yet.')}
          </p>
        </div>
      )}

      {board.mode === 'event' && <EventList events={boards.filter((b) => b.mode === 'event' && b.id !== board.id)} />}

      {hidden.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-display text-base font-bold text-white">{t('Hidden runs')}</h2>
          <p className="text-sm text-mh-slate-400">{t('An admin took these off the board. Only the hunter who added a run and admins can see it here.')}</p>
          <ul className="flex flex-col gap-2">{hidden.map((r) => row(r))}</ul>
        </section>
      )}
    </>
  );
}

/** Every hunt that never changes, with its fastest time */
function Hunts({ boards, coOp, go }: { boards: RunBoard[]; coOp: boolean; go: Go }) {
  const t = useT();
  return (
    <>
      <section className="mho-panel mho-card-rarity flex flex-wrap items-center gap-x-6 gap-y-3 p-4">
        <div className="min-w-0 flex-1 basis-64">
          <h2 className="font-display text-lg font-bold text-white">{t('Extreme Free Hunts')}</h2>
          <p className="text-sm text-mh-slate-300">{t('These hunts stay the same every week and season, so your time stays on the board.')}</p>
        </div>
        <HuntersChoice coOp={coOp} go={go} />
      </section>
      <HuntGrid boards={boards} coOp={coOp} />
    </>
  );
}

export default function SpeedRuns() {
  const t = useT();
  const theme = useUIStore((s) => s.getThemeForPath('/speed-runs'));
  const [params, setParams] = useSearchParams();
  const { data, isLoading, isError } = useRunBoards();
  const boards = data?.open;
  const user = useAuthStore((s) => s.user);
  const authLoading = useAuthStore((s) => s.loading);
  const { data: myRuns = [], isLoading: myRunsLoading } = useRuns({ authorId: user?.id }); // the form starts from these
  const overtaken = useOvertakenModes();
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

  const openForm = (buildId?: string) => (user ? setForm({ buildId }) : setLoginOpen(true));
  const wantsForm = params.get('add') === '1' && Boolean(boards?.length) && !authLoading && !(user && myRunsLoading);
  useEffect(() => {
    if (!wantsForm) return;
    openForm(params.get('build') ?? undefined);
    const p = new URLSearchParams(params);
    p.delete('build');
    p.delete('add'); // so closing the form or reloading doesn't open it again
    setParams(p, { replace: true, preventScrollReset: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when everything the form needs is there
  }, [wantsForm]);

  const wanted = params.get('board');
  const hunts = (boards ?? []).filter((b) => isHunt(b.mode));
  // Without a board in the address: where the newest run is
  const { data: latestRuns, isFetching: latestLoading } = useLatestRuns(!wanted);
  const latest = wanted ? undefined : latestRuns?.find((r) => boards?.some((b) => b.id === r.board_id));
  // A mode, or an old address, opens the newest board of that mode. With no runs yet the page shows every hunt.
  const wantedMode = MODE_IDS.find((m) => wanted === m || wanted?.startsWith(`${m}-`));
  const board =
    boards?.find((b) => b.id === (wanted ?? latest?.board_id)) ??
    (boards && wantedMode && !isHunt(wantedMode) ? firstBoard(boards, wantedMode) : undefined) ??
    (hunts.length ? undefined : (boards?.find((b) => b.mode === 'arena') ?? boards?.[0]));
  const mode: RunMode = board?.mode ?? 'extreme';
  const coOp = (board ? hasCoOp(board) : Boolean(MODES[mode].coOp)) && (latest ? latest.co_op : params.get('coop') === '1');

  const go: Go = (next) => {
    const p = new URLSearchParams({ board: next.board ?? board?.id ?? 'extreme' });
    if (next.coop ?? coOp) p.set('coop', '1');
    if (next.adventurer) p.set('adventurer', next.adventurer);
    if (next.run) p.set('run', next.run);
    setParams(p, { replace: true, preventScrollReset: true });
  };
  // The tab on screen goes back to the start of its mode
  const goMode = (to: RunMode) => go({ board: isHunt(to) ? to : boards && firstBoard(boards, to)?.id, coop: false });

  return (
    <div data-rarity-theme={theme} className="section-theme mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 pb-6 pt-5 lg:px-6 lg:pt-7">
      <PageTitlePanel
        icon="/img/ui/AggPageIcon_Rank.png"
        title={t('Speed Runs')}
        description={t('Watch the fastest hunts, see the squads and builds behind them, and add your own.')}
        hidden={introHidden}
        onToggleHidden={toggleIntro}
      >
        <button
          type="button"
          onClick={() => openForm()}
          disabled={!boards?.length || (Boolean(user) && myRunsLoading)}
          className="btn-mho-gold shrink-0 !px-3 !py-1.5 !text-xs"
        >
          <Plus size={15} />
          <span>{t('Add your run')}</span>
        </button>
      </PageTitlePanel>
      {isError ? (
        <p role="alert" className="text-sm text-mh-slate-300">{t('The boards couldn’t be loaded. Refresh the page to try again.')}</p>
      ) : isLoading || (!wanted && latestLoading) ? (
        <p className="text-sm text-mh-slate-400">{t('Loading boards…')}</p>
      ) : !data?.open.length ? (
        <p className="text-sm text-mh-slate-300">{t('No boards are open right now.')}</p>
      ) : (
        <>
          {wanted && wanted !== board?.id && wanted !== wantedMode && (
            <p role="status" className="text-sm text-mh-slate-300">
              {t('That board isn’t open.')}{' '}{board ? t('Boards are cleared after their season. Here’s the latest one.') : t('Pick a hunt or another challenge.')}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <Choice
              label={t('Challenge')}
              options={MODE_IDS.filter((m) => data.open.some((b) => b.mode === m)).map((m) => ({
                id: m,
                label: MODES[m].label,
                news: m !== mode && overtaken.has(m) ? 'someone has overtaken you' : undefined,
              }))}
              value={mode}
              onChange={goMode}
            />
            <PeriodSelect
              mode={mode}
              periods={periodsOf(data.open, mode)}
              board={board ?? null}
              emptyLabel={isHunt(mode) ? msg('All hunts') : undefined}
              onChange={(to) => go({ board: to ? boardOfType(data.open, to, board?.variant ?? to.variant).id : 'extreme' })}
              className={SELECT}
            />
          </div>
          {user && <OvertakenNotice key={mode} mode={mode} boards={data.open} />}
          {board ? (
            <Board boards={data.open} next={data.next} board={board} coOp={coOp} go={go} onEdit={(run) => setForm({ run })} />
          ) : (
            <Hunts boards={hunts} coOp={coOp} go={go} />
          )}
          {form && user && (
            <RunForm
              userId={user.id}
              boards={data.open}
              mode={mode}
              boardId={board?.id}
              coOp={coOp}
              myRuns={myRuns}
              buildId={form.buildId}
              run={form.run}
              onClose={() => setForm(null)}
              onSaved={(savedBoard, run, savedCoOp) => {
                setForm(null);
                forgetBuild();
                go({ board: savedBoard, coop: savedCoOp, run });
              }}
            />
          )}
        </>
      )}
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </div>
  );
}
