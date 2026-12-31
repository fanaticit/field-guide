// ─────────────────────────────────────────────────────────────
// RunBoardsManager — Admin panel for speed run boards: what is live, what is
// coming up, what is missing, and changes after an announcement.
// ─────────────────────────────────────────────────────────────
import { useEffect, useId, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from '../../../i18n/router';
import { AlertTriangle, CheckCircle2, Loader2, Pencil, Plus, Trash2, Trophy, X } from 'lucide-react';
import {
  boardProblems,
  hasAdventurers,
  useAdminRunBoards,
  useBoardMonsters,
  useRunBoardActions,
  type AdminBoard,
  type BoardInput,
  type BoardMonster,
} from '../../../hooks/useAdminRunBoards';
import { useRunAdventurers, type RunAdventurer } from '../../../hooks/useRuns';
import { boardLabel, boardMonsters, boardPeriod, formatTime, isHunt, MODE_IDS, MODES, parseTime, type RunMode } from '../../../lib/runs';
import { AdventurerIcon } from '../../../components/runs/parts';
import { useNow } from '../../../hooks/useNow';
import { cn } from '../../../lib/utils';

const INPUT =
  'w-full rounded-lg border border-mh-slate-600 bg-mh-slate-800 px-3 py-2 text-sm text-white focus:border-mh-gold-500 focus:outline-none';
const BUTTON =
  'inline-flex items-center gap-1.5 rounded-lg border border-mh-slate-600 px-3 py-2 text-xs font-semibold text-mh-slate-200 hover:border-mh-slate-400 hover:text-white disabled:opacity-60';
const WEEK = 7 * 86_400_000;

/** <input type="datetime-local"> holds UTC here, the same as the game schedule */
const toField = (iso: string) => new Date(iso).toISOString().slice(0, 16);
const fromField = (value: string) => (value ? `${value}:00Z` : '');
const shortDay = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const shortDate = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });

/** Hunts don't close, and events stay on the site for good. The database needs a date, so theirs is far away. */
const NEVER = '2099-12-31T00:00:00Z';

/** The next board that isn't loaded yet, filled in from the last one of its kind */
function nextBoard(boards: AdminBoard[], mode: RunMode, variant: string): BoardInput {
  const last = boards.filter((b) => b.mode === mode && b.variant === variant).at(-1) ?? boards.filter((b) => b.mode === mode).at(-1);
  const { period } = MODES[mode];
  const numbered = period === 'week' || period === 'cycle';
  const hunt = isHunt(mode);
  const event = mode === 'event';
  const length = { week: 1, cycle: 2, season: 8, hunt: 0, event: 2 }[period] * WEEK;
  const starts = last && !hunt && !event ? last.ends_at : new Date().toISOString();
  const ends = hunt ? NEVER : new Date(Date.parse(starts) + length).toISOString();
  const season = hunt ? 0 : (last?.season ?? 1) + (last && !numbered && !event ? 1 : 0);
  const week = numbered ? (last?.week ?? 0) + 1 : null;
  const seasonEnd = boards.find((b) => b.mode === 'apex' && b.season === season)?.ends_at;
  const later = [ends, seasonEnd ?? ends].sort((a, b) => Date.parse(a) - Date.parse(b))[1];
  // Weekly boards go with their season; the others stay for one more
  const keep = hunt || event ? NEVER : period === 'week' ? later : new Date(Date.parse(later) + 8 * WEEK).toISOString();
  return {
    id: '',
    mode,
    variant,
    season,
    week,
    monster_id: null,
    monster_2_id: null,
    starts_at: starts,
    ends_at: ends,
    visible_until: keep,
    s_ms: last?.s_ms ?? 210_000,
    a_ms: last?.a_ms ?? 240_000,
    b_ms: last?.b_ms ?? 300_000,
    limit_ms: last?.limit_ms ?? (event ? 900_000 : 480_000),
    adventurer_ids: [],
    note: null,
    locked: true,
    ...(event && { title: '', max_level: 60 }),
  };
}

/** An event's address comes from its name, with a number when an event of that name has run before */
function eventId(title: string, boards: AdminBoard[]) {
  const id = `event-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
  const taken = (x: string) => boards.some((b) => b.id === x);
  let n = 1;
  while (taken(n === 1 ? id : `${id}-${n}`)) n++;
  return n === 1 ? id : `${id}-${n}`;
}

const boardId = (b: Pick<BoardInput, 'mode' | 'week' | 'season' | 'variant' | 'monster_id'>) =>
  b.mode === 'arena'
    ? `arena-w${b.week}-${b.variant}`
    : b.mode === 'radiant'
      ? `radiant-w${b.week}`
      : b.mode === 'monster'
        ? `monster-c${b.week}-t${b.variant.split('-')[1]}`
        : b.mode === 'extreme'
          ? `extreme-${b.monster_id}`
          : `apex-s${b.season}-${b.variant}`;

function Field({ label, help, children }: { label: string; help?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-xs font-semibold text-mh-slate-300">
      {label}
      {children}
      {help && <span className="font-normal text-mh-slate-400">{help}</span>}
    </label>
  );
}

function BoardForm({
  boards,
  board,
  monsters,
  adventurers,
  onClose,
}: {
  boards: AdminBoard[];
  board: AdminBoard | null;
  monsters: BoardMonster[];
  adventurers: Map<string, RunAdventurer>;
  onClose: () => void;
}) {
  const uid = useId();
  const { save, remove } = useRunBoardActions();
  const start = (b: BoardInput) => ({
    ...b,
    times: { s_ms: formatTime(b.s_ms), a_ms: formatTime(b.a_ms), b_ms: formatTime(b.b_ms), limit_ms: formatTime(b.limit_ms) },
  });
  const [v, setV] = useState(() => {
    if (!board) return start(nextBoard(boards, 'arena', 'solo'));
    const input: Partial<AdminBoard> = { ...board };
    delete input.monster; // joined in for display, not columns
    delete input.monster_2;
    delete input.runs;
    return start({ ...(input as BoardInput), locked: true });
  });
  const [error, setError] = useState<string | null>(null);
  const [askDelete, setAskDelete] = useState(false);
  const set = (next: Partial<typeof v>) => setV({ ...v, ...next });
  const picks = hasAdventurers(v);
  const numbered = ['week', 'cycle'].includes(MODES[v.mode].period);
  const runCount = board?.runs[0]?.count ?? 0;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const { times, ...rest } = v;
    const event = v.mode === 'event';
    const title = v.title?.trim() ?? '';
    const typed = [times.s_ms, times.a_ms, times.b_ms, times.limit_ms].map(parseTime);
    const limit = typed[3];
    // Events have no S, A or B time. The columns still need one, so they get a share of the limit.
    const [s, a, b] = event && limit ? [limit / 5, (limit * 4) / 15, limit / 3].map(Math.round) : typed;
    if (event && !title) return setError('Enter the event’s name.');
    if (event && !(v.max_level && v.max_level > 0 && v.max_level <= 2000)) return setError('Enter the highest level, up to 2000.');
    if (event && !limit) return setError('Enter the time limit, such as 15:00.');
    if (!s || !a || !b || !limit || !(s < a && a < b && b <= limit)) {
      return setError('Enter times such as 3:30, with S fastest, then A, B and the limit.');
    }
    if (!v.starts_at || !v.ends_at || !v.visible_until) return setError('Fill in all three dates.');
    if (!(Date.parse(v.starts_at) < Date.parse(v.ends_at) && Date.parse(v.ends_at) <= Date.parse(v.visible_until))) {
      return setError('The board has to end after it starts, and stay until at least then.');
    }
    if (!v.monster_id) return setError('Pick the monster.');
    if (v.mode === 'monster' && !v.monster_2_id) return setError('Pick the monster in the second fight.');
    if (picks && !v.adventurer_ids.length) return setError('Pick the adventurers.');
    if (numbered && !v.week) return setError('Enter the week or cycle number.');
    setError(null);
    save.mutate(
      {
        isNew: !board,
        input: {
          ...rest,
          id: board?.id ?? (event ? eventId(title, boards) : boardId(v)),
          ...(event && { title }),
          week: numbered ? v.week : null,
          monster_2_id: v.mode === 'monster' ? v.monster_2_id : null,
          adventurer_ids: picks ? v.adventurer_ids : [],
          note: v.note?.trim() || null,
          s_ms: s,
          a_ms: a,
          b_ms: b,
          limit_ms: limit,
        },
      },
      { onSuccess: onClose }
    );
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 p-3">
      <form role="dialog" aria-modal="true" aria-labelledby={`${uid}-t`} noValidate onSubmit={submit} className="flex max-h-[94dvh] w-full max-w-2xl flex-col rounded-2xl border border-mh-slate-700 bg-mh-slate-900 shadow-2xl">
        <div className="flex items-center border-b border-mh-slate-700 px-5 py-3">
          <h2 id={`${uid}-t`} className="flex-1 font-display text-lg font-bold text-white">
            {board ? `${boardLabel(board)}, ${boardPeriod(board)}` : 'Add a board'}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-mh-slate-400 hover:text-white">
            <X size={18} />
          </button>
        </div>
        <div className="flex flex-col gap-4 overflow-y-auto px-5 py-4">
          {!board && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Field label="Challenge">
                <select value={v.mode} onChange={(e) => setV(start(nextBoard(boards, e.target.value as RunMode, MODES[e.target.value as RunMode].variants[0].id)))} className={INPUT}>
                  {MODE_IDS.map((m) => <option key={m} value={m}>{MODES[m].label}</option>)}
                </select>
              </Field>
              <Field label="Type">
                <select value={v.variant} onChange={(e) => setV(start(nextBoard(boards, v.mode, e.target.value)))} className={INPUT}>
                  {MODES[v.mode].variants.map((x) => <option key={x.id} value={x.id}>{x.full ?? x.label}</option>)}
                </select>
              </Field>
              {!isHunt(v.mode) && (
                <Field label="Season">
                  <input type="number" min={0} value={v.season} onChange={(e) => set({ season: Number(e.target.value) })} className={INPUT} />
                </Field>
              )}
              {numbered && (
                <Field label={v.mode === 'monster' ? 'Cycle number' : 'Week number'}>
                  <input type="number" min={1} value={v.week ?? ''} onChange={(e) => set({ week: Number(e.target.value) || null })} className={INPUT} />
                </Field>
              )}
            </div>
          )}
          {v.mode === 'event' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Event name">
                <input value={v.title ?? ''} onChange={(e) => set({ title: e.target.value })} maxLength={80} className={INPUT} />
              </Field>
              <p className="text-xs text-mh-slate-400 sm:order-last sm:col-span-2">
                For its picture, save it in the site’s files as public/images/events/{board?.id ?? (v.title?.trim() ? eventId(v.title.trim(), boards) : 'event-name')}.webp.
              </p>
              <Field label="Highest level" help="The hardest difficulty plus every Omen. Over 100 is shown as points.">
                <input type="number" min={1} max={2000} value={v.max_level ?? ''} onChange={(e) => set({ max_level: Number(e.target.value) || null })} className={INPUT} />
              </Field>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {(v.mode === 'monster' ? (['monster_id', 'monster_2_id'] as const) : (['monster_id'] as const)).map((key) => (
              <Field key={key} label={v.mode !== 'monster' ? 'Monster' : key === 'monster_id' ? 'First fight' : 'Second fight'}>
                <select value={v[key] ?? ''} onChange={(e) => set({ [key]: e.target.value || null })} className={INPUT}>
                  <option value="">Choose</option>
                  {monsters.filter((m) => m.is_active || m.id === v[key]).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </Field>
            ))}
          </div>
          {picks && (
            <div className="flex flex-col gap-1.5">
              <p className="text-xs font-semibold text-mh-slate-300">{v.mode === 'radiant' ? 'Adventurers who earn bonus coins' : 'Adventurers hunters can play'} ({v.adventurer_ids.length} picked, the game has 3)</p>
              <div role="group" aria-label="Adventurers" className="flex flex-wrap gap-1.5">
                {[...adventurers.values()].map((a) => {
                  const on = v.adventurer_ids.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => set({ adventurer_ids: on ? v.adventurer_ids.filter((x) => x !== a.id) : [...v.adventurer_ids, a.id] })}
                      className={cn('inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-semibold', on ? 'border-mh-gold-500 bg-mh-gold-500/10 text-white' : 'border-mh-slate-700 text-mh-slate-400 hover:text-white')}
                    >
                      <AdventurerIcon adventurer={a} size={22} /> {a.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-3">
            {([['starts_at', 'Starts (UTC)'], ['ends_at', 'Ends (UTC)'], ['visible_until', 'Stays on the site until (UTC)']] as const).map(([key, label]) => (
              <Field key={key} label={label}>
                <input type="datetime-local" value={v[key] ? toField(v[key]) : ''} onChange={(e) => set({ [key]: fromField(e.target.value) })} className={cn(INPUT, '[color-scheme:dark]')} />
              </Field>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-3">
            {([['s_ms', 'S'], ['a_ms', 'A'], ['b_ms', 'B'], ['limit_ms', 'Limit']] as const).filter(([key]) => v.mode !== 'event' || key === 'limit_ms').map(([key, label]) => (
              <Field key={key} label={label}>
                <input value={v.times[key]} onChange={(e) => set({ times: { ...v.times, [key]: e.target.value } })} className={cn(INPUT, 'tabular-nums')} />
              </Field>
            ))}
          </div>
          <Field label="Note shown on the board (optional)">
            <input value={v.note ?? ''} onChange={(e) => set({ note: e.target.value })} maxLength={200} className={INPUT} />
          </Field>
          <label className="flex items-start gap-2 text-sm text-mh-slate-200">
            <input type="checkbox" checked={v.locked} onChange={(e) => set({ locked: e.target.checked })} className="mt-1" />
            <span>
              Keep these changes when game data is imported
              <span className="block text-xs text-mh-slate-400">Untick this to let the next import replace them.</span>
            </span>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-mh-slate-700 px-5 py-3">
          {(error || save.isError || remove.isError) && (
            <p role="alert" className="w-full text-sm text-red-300">{error ?? save.error?.message ?? 'The board couldn’t be deleted. Try again.'}</p>
          )}
          {board &&
            (runCount ? (
              <span className="text-xs text-mh-slate-400">This board has {runCount} {runCount === 1 ? 'run' : 'runs'}, so it can’t be deleted here.</span>
            ) : askDelete ? (
              <button type="button" disabled={remove.isPending} onClick={() => remove.mutate(board.id, { onSuccess: onClose })} className={cn(BUTTON, '!border-red-400/60 !text-red-300')}>
                <Trash2 size={13} /> Delete this board for good
              </button>
            ) : (
              <button type="button" onClick={() => setAskDelete(true)} className={BUTTON}><Trash2 size={13} /> Delete</button>
            ))}
          <button type="submit" disabled={save.isPending} className="btn-mho-gold ml-auto !px-5 !py-2">
            {save.isPending && <Loader2 size={14} className="animate-spin" />} {board ? 'Save changes' : 'Add board'}
          </button>
        </div>
      </form>
    </div>
  );
}

function SeasonEnd({ season, end }: { season: number; end: string }) {
  const { moveSeasonEnd } = useRunBoardActions();
  const [value, setValue] = useState<string | null>(null);
  const editing = value !== null;
  return (
    <li className="flex flex-wrap items-center gap-2 rounded-lg border border-mh-slate-700 bg-mh-slate-900 px-3 py-2 text-sm text-mh-slate-200">
      <span className="font-semibold text-white">Season {season}</span>
      {editing ? (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (value) moveSeasonEnd.mutate({ season, end: fromField(value) }, { onSuccess: () => setValue(null) });
          }}
        >
          <input type="datetime-local" aria-label={`Season ${season} ends (UTC)`} value={value} onChange={(e) => setValue(e.target.value)} className={cn(INPUT, '!w-auto [color-scheme:dark]')} />
          <button type="submit" disabled={!value || moveSeasonEnd.isPending} className={BUTTON}>Move the end</button>
          <button type="button" onClick={() => setValue(null)} className="px-2 text-xs font-semibold text-mh-slate-400 hover:text-white">Cancel</button>
          <span className="basis-full text-xs text-mh-slate-400">Also moves Monster Challenge, how long boards stay, and the next season’s start.</span>
        </form>
      ) : (
        <>
          <span>ends {shortDate(end)} UTC</span>
          <button type="button" onClick={() => setValue(toField(end))} className={cn(BUTTON, 'ml-auto')}><Pencil size={12} /> Change</button>
        </>
      )}
      {moveSeasonEnd.isError && <span role="alert" className="basis-full text-xs text-red-300">{moveSeasonEnd.error.message}</span>}
    </li>
  );
}

export default function RunBoardsManager() {
  const { data: boards = [], isLoading, isError, error } = useAdminRunBoards();
  const { data: monsters = [] } = useBoardMonsters();
  const adventurers = useRunAdventurers();
  const now = useNow(Date.now());
  const [form, setForm] = useState<{ board: AdminBoard | null } | null>(null);

  const problems = boards.length ? boardProblems(boards, adventurers, monsters, now) : [];
  const starts = (b: AdminBoard) => Date.parse(b.starts_at);
  const ends = (b: AdminBoard) => Date.parse(b.ends_at);
  const groups = [
    { title: 'Live now', list: boards.filter((b) => !isHunt(b.mode) && starts(b) <= now && now < ends(b)) },
    { title: 'Always open', list: boards.filter((b) => isHunt(b.mode) && starts(b) <= now && now < ends(b)) },
    { title: 'Coming up', list: boards.filter((b) => starts(b) > now) },
    { title: 'Finished, still on the site', list: boards.filter((b) => ends(b) <= now && Date.parse(b.visible_until) > now).reverse() },
    { title: 'Off the site', list: boards.filter((b) => Date.parse(b.visible_until) <= now).reverse() },
  ].filter((g) => g.list.length);
  const seasons = [...new Set(boards.filter((b) => b.mode === 'apex' && ends(b) > now).map((b) => b.season))].map((season) => ({
    season,
    end: boards.find((b) => b.mode === 'apex' && b.season === season)!.ends_at,
  }));
  // The last board loaded for each mode, so it's clear how far ahead the data goes
  const loaded = MODE_IDS.filter((m) => !isHunt(m)).flatMap((m) => {
    const last = boards.filter((b) => b.mode === m).sort((a, b) => ends(a) - ends(b)).at(-1);
    return last ? `${MODES[m].label} until ${shortDay(last.ends_at)}` : [];
  });

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 p-4 lg:p-8">
      <div className="flex flex-wrap items-center gap-3">
        <Trophy size={22} className="text-mh-gold-400" />
        <h1 className="font-display text-2xl font-bold text-mh-slate-100">Speed run boards</h1>
        <Link to="/speed-runs" className="text-sm font-semibold text-mh-gold-400 hover:underline">Open the page</Link>
        <button type="button" onClick={() => setForm({ board: null })} disabled={isLoading || isError} className="btn-mho-gold ml-auto !px-4 !py-2">
          <Plus size={15} /> Add a board
        </button>
      </div>

      {isError ? (
        <p role="alert" className="text-sm text-red-300">The boards couldn’t be loaded. {(error as Error).message}</p>
      ) : isLoading ? (
        <p className="text-sm text-mh-slate-400">Loading boards…</p>
      ) : (
        <>
          <section className={cn('rounded-xl border p-4', problems.length ? 'border-amber-400/50 bg-amber-400/5' : 'border-mh-slate-700 bg-mh-slate-900')}>
            <h2 className="flex items-center gap-2 text-sm font-bold text-white">
              {problems.length ? <AlertTriangle size={16} className="text-amber-300" /> : <CheckCircle2 size={16} className="text-green-400" />}
              {problems.length ? 'Needs attention' : 'Nothing is missing'}
            </h2>
            {problems.length > 0 && (
              <ul className="mt-2 flex flex-col gap-1.5 text-sm text-mh-slate-200">
                {problems.map((p) => (
                  <li key={p.text} className="flex flex-wrap items-center gap-x-3">
                    {p.text}
                    {p.boardId && (
                      <button type="button" onClick={() => setForm({ board: boards.find((b) => b.id === p.boardId) ?? null })} className="text-xs font-semibold text-mh-gold-400 hover:underline">Edit</button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-xs text-mh-slate-400">
              Loaded: {loaded.join(', ')}.{' '}
              After a game update, run tools\data\build_run_boards.py to get the next boards.
            </p>
          </section>

          {seasons.length > 0 && (
            <section className="flex flex-col gap-2">
              <h2 className="text-sm font-bold text-white">Season dates</h2>
              <ul className="flex flex-col gap-2">{seasons.map((s) => <SeasonEnd key={s.season} {...s} />)}</ul>
            </section>
          )}

          {groups.map((g) => (
            <section key={g.title} className="flex flex-col gap-2">
              <h2 className="text-sm font-bold text-white">
                {g.title} <span className="font-normal text-mh-slate-400">{g.list.length}</span>
              </h2>
              <ul className="flex flex-col divide-y divide-mh-slate-800 rounded-xl border border-mh-slate-700 bg-mh-slate-900">
                {g.list.map((b) => {
                  const count = b.runs[0]?.count ?? 0;
                  return (
                    <li key={b.id} data-board={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5 text-sm">
                      <span className="flex min-w-0 flex-1 basis-56 items-center gap-3">
                        {b.monster?.icon ? <img src={b.monster.icon} alt="" loading="lazy" className="h-9 w-9 shrink-0 object-contain" /> : <span className="h-9 w-9 shrink-0" />}
                        <span className="min-w-0">
                          <span className="block font-semibold text-white">{boardMonsters(b)}</span>
                          <span className="block text-xs text-mh-slate-400">{boardLabel(b)} · {boardPeriod(b)}</span>
                        </span>
                      </span>
                      <span className="flex min-w-24 gap-1">
                        {b.adventurer_ids.map((id) => (
                          <span key={id} title={adventurers.get(id)?.name ?? id}><AdventurerIcon adventurer={adventurers.get(id)} size={28} /></span>
                        ))}
                      </span>
                      <span className="text-xs tabular-nums text-mh-slate-300">{b.mode === 'event' ? `Up to ${b.max_level} · ` : `S ${formatTime(b.s_ms)} · A ${formatTime(b.a_ms)} · B ${formatTime(b.b_ms)} · `}limit {formatTime(b.limit_ms)}</span>
                      <span className="w-14 text-xs text-mh-slate-400">{count} {count === 1 ? 'run' : 'runs'}</span>
                      <span className="w-14 text-xs font-semibold text-mh-gold-400">{b.locked && <span title="Changed by an admin. Imports leave it alone.">Edited</span>}</span>
                      <button type="button" onClick={() => setForm({ board: b })} aria-label={`Edit ${boardLabel(b)}, ${boardPeriod(b)}`} className={BUTTON}><Pencil size={12} /> Edit</button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </>
      )}
      {form && <BoardForm boards={boards} board={form.board} monsters={monsters} adventurers={adventurers} onClose={() => setForm(null)} />}
    </div>
  );
}
