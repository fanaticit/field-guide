// ─────────────────────────────────────────────────────────────
// RunForm — add or change a speed run. A video link and a time are enough for
// Arena; the other modes also need each adventurer the hunter played, and ask for
// a shared build or five armour pieces without requiring them. The board comes from the page. Changing
// the challenge changes the questions, and offers the squads from the hunter's
// last run on that mode. Radiant Hunt and events also ask for the difficulty. Free Hunts have many boards, so their monster has to be
// picked unless its board was on screen.
// ─────────────────────────────────────────────────────────────
import { useEffect, useId, useState, type FormEvent } from 'react';
import { Loader2, X } from 'lucide-react';
import { useBuildOptions, useRunActions, useRunAdventurers, type RunInput } from '../../hooks/useRuns';
import {
  boardMonsters, boardOfType, compareResults, CONTROLS, firstBoard, formatTime, gradeOf, hasCoOp, hasSupports, isHunt, MAX_DIFFICULTY, MODE_IDS, MODES,
  parseTime, PERIOD_LABEL, periodsOf, ranksByLevel, runSquads, typesOf, usesPoints, type Run, type RunBoard, type RunControls, type RunMode,
} from '../../lib/runs';
import { parseVideo, VIDEO_SITE_NAMES } from '../../lib/video';
import { cn } from '../../lib/utils';
import { AdventurerIcon, Choice, PeriodSelect, resultText } from './parts';
import { Field, INPUT, SquadFields, squadFrom, squadIds, squadValues, type Squad } from './SquadFields';
import { useT } from '../../i18n/useT';
import { msg } from '../../i18n/translate';

const MIN_MS = 20_000;
const MAX_TIPS = 600;
const DIFFICULTIES = Array.from({ length: MAX_DIFFICULTY }, (_, i) => MAX_DIFFICULTY - i);

interface RunFormProps {
  userId: string;
  boards: RunBoard[];
  /** The board on screen, or only its mode when all of a mode's boards are */
  mode: RunMode;
  boardId?: string;
  coOp: boolean;
  /** The hunter's own runs, newest details are offered again */
  myRuns: Run[];
  /** A shared build to start with, from the invite after saving one */
  buildId?: string;
  /** Set when changing a run */
  run?: Run;
  onClose: () => void;
  onSaved: (boardId: string, runId: string, coOp: boolean) => void;
}

export default function RunForm({ userId, boards, mode: startMode, boardId: startBoard, coOp: startCoOp, myRuns, buildId, run, onClose, onSaved }: RunFormProps) {
  const t = useT();
  const uid = useId();
  const { save } = useRunActions();
  const adventurerMap = useRunAdventurers();
  const { data: builds = [] } = useBuildOptions(true);

  const newest = [...myRuns].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const [boardId, setBoardId] = useState(run?.board_id ?? startBoard);
  const [emptyMode, setEmptyMode] = useState(startMode);
  const picked = boards.find((b) => b.id === boardId);
  // Before a monster is picked, any board of the mode has the right questions and times
  const board = picked ?? boards.find((b) => b.mode === emptyMode) ?? boards[0];
  const changeMode = (to: RunMode) => {
    setEmptyMode(to);
    setBoardId(isHunt(to) ? undefined : firstBoard(boards, to)?.id);
  };
  const mode = MODES[board.mode];
  const types = typesOf(boards, board);

  // Offer the squads from the last run on this mode, or else the last run that had one
  const modeOf = (r: Run) => boards.find((b) => b.id === r.board_id)?.mode;
  const last = newest.find((r) => modeOf(r) === board.mode) ?? newest.find((r) => modeOf(r) !== 'arena' && r.adventurer_id);
  const lastRadiant = newest.find((r) => modeOf(r) === 'radiant');
  const [edited, setSquads] = useState<[Squad, Squad] | null>(null);
  const from = run ?? last;
  const [first, second] = from ? runSquads(from) : [];
  const linked = builds.find((b) => b.id === buildId);
  const withLinked = linked?.adventurer_id
    ? squadFrom({ armour: null, members: [{ adventurerId: linked.adventurer_id, build: { id: linked.id, title: linked.title }, played: true }] })
    : null;
  const squads: [Squad, Squad] = edited ?? [withLinked ?? squadFrom(first), squadFrom(second)];

  const [coOp, setCoOp] = useState(run?.co_op ?? startCoOp);
  const [video, setVideo] = useState(run?.video_url ?? '');
  const [time, setTime] = useState(run ? formatTime(run.time_ms) : '');
  const [arenaPick, setArenaPick] = useState(run?.adventurer_id ?? '');
  const radiantRun = run && modeOf(run) === 'radiant' ? run : lastRadiant;
  const [difficulty, setDifficulty] = useState(radiantRun?.difficulty || MAX_DIFFICULTY);
  const [modifiers, setModifiers] = useState(radiantRun?.modifiers ?? 0);
  const [level, setLevel] = useState(run && modeOf(run) === 'event' ? String(run.difficulty) : '');
  const [power, setPower] = useState(run ? String(run.hunting_power ?? '') : '');
  const [controls, setControls] = useState<RunControls | null>((run ?? newest[0])?.controls ?? null);
  const [tips, setTips] = useState(run?.tips ?? '');
  const [tried, setTried] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const isRadiant = board.mode === 'radiant';
  const isEvent = board.mode === 'event';
  const levelName = usesPoints(board) ? 'Points' : 'Challenge Level';
  const maxLevel = board.max_level ?? 1000;
  const levelOk = !isEvent || (Number(level) >= 1 && Number(level) <= maxLevel);
  const levelBad = !levelOk && (tried || Number(level) > maxLevel);
  const isCoOp = hasCoOp(board) && coOp;
  const supports = hasSupports(board, isCoOp);
  const isSoloArena = board.mode === 'arena' && board.variant === 'solo';
  const adventurers = [...adventurerMap.values()];
  const adventurerId = mode.squads ? squads[0].main.adventurer : isSoloArena && board.adventurer_ids.includes(arenaPick) ? arenaPick : '';
  const twice = mode.squads === 2 ? squadIds(squads[0]).filter((id) => squadIds(squads[1]).includes(id)) : [];

  const parsedVideo = parseVideo(video);
  const videoBad = !parsedVideo && (tried || video.trim().length > 12);
  const ms = parseTime(time);
  const timeOk = ms !== null && ms >= MIN_MS && ms <= board.limit_ms;
  const timeBad = !timeOk && (tried || time.trim().length > 4);
  const squadsOk = squads.slice(0, mode.squads).every((s) => s.main.adventurer) && !twice.length && (!isSoloArena || Boolean(adventurerId));

  const result = { time_ms: ms ?? 0, difficulty: isRadiant ? difficulty : isEvent ? Number(level) : 0, modifiers: isRadiant && difficulty === MAX_DIFFICULTY ? modifiers : 0 };
  // One run per hunter, board and adventurer: a new result goes over the old one
  const current = myRuns.find(
    (r) => picked && r.board_id === board.id && r.co_op === isCoOp && (r.adventurer_id ?? '') === adventurerId && r.id !== run?.id
  );
  const replaces = !run && current ? current : null;
  const isWorse = Boolean(replaces && timeOk && levelOk && compareResults(result, replaces) > 0);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!picked || !parsedVideo || ms === null || !timeOk || !levelOk || !squadsOk) return;
    const one = squadValues(mode.squads ? squads[0] : null, supports);
    const two = squadValues(mode.squads === 2 ? squads[1] : null, true);
    const input: RunInput = {
      board_id: board.id,
      ...result,
      video_url: parsedVideo.url,
      adventurer_id: adventurerId || null,
      build_id: one.build,
      armour: one.armour,
      support_1_id: one.supports[0].id,
      support_1_build_id: one.supports[0].build,
      support_2_id: one.supports[1].id,
      support_2_build_id: one.supports[1].build,
      support_3_id: one.supports[2].id,
      support_3_build_id: one.supports[2].build,
      s2_adventurer_id: two.adventurer,
      s2_build_id: two.build,
      s2_armour: two.armour,
      s2_support_1_id: two.supports[0].id,
      s2_support_1_build_id: two.supports[0].build,
      s2_support_2_id: two.supports[1].id,
      s2_support_2_build_id: two.supports[1].build,
      s2_support_3_id: two.supports[2].id,
      s2_support_3_build_id: two.supports[2].build,
      co_op: isCoOp,
      controls,
      hunting_power: (mode.squads > 0 && Number(power)) || null,
      // A better result without new tips keeps the ones already there
      tips: tips.trim() || replaces?.tips || null,
    };
    save.mutate({ id: run?.id ?? replaces?.id, input }, { onSuccess: (id) => onSaved(board.id, id, input.co_op) });
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4">
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-title`}
        noValidate
        onSubmit={submit}
        className="flex max-h-dvh w-full max-w-lg flex-col rounded-t-2xl border border-mh-slate-700 bg-mh-slate-900 shadow-2xl sm:max-h-[92dvh] sm:rounded-2xl"
      >
        <div className="flex items-center gap-3 border-b border-mh-slate-700 px-5 py-3.5">
          <h2 id={`${uid}-title`} className="flex-1 font-display text-lg font-bold text-white">
            {run ? t('Edit your run') : t('Add your run')}
          </h2>
          <button type="button" onClick={onClose} aria-label={t('Close')} className="rounded-lg p-2 text-mh-slate-400 hover:bg-mh-slate-800 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <div className="flex flex-col gap-5 overflow-y-auto px-5 py-5">
          <div className="flex flex-col gap-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field id={`${uid}-mode`} label={t('Challenge')}>
                <select id={`${uid}-mode`} value={board.mode} onChange={(e) => changeMode(e.target.value as RunMode)} className={INPUT}>
                  {MODE_IDS.filter((m) => boards.some((b) => b.mode === m)).map((m) => (
                    <option key={m} value={m}>{t(MODES[m].label)}</option>
                  ))}
                </select>
              </Field>
              <Field id={`${uid}-period`} label={PERIOD_LABEL[mode.period]} bad={tried && !picked} help={tried && !picked ? 'Pick the monster you hunted.' : undefined}>
                <PeriodSelect
                  id={`${uid}-period`}
                  mode={board.mode}
                  periods={periodsOf(boards, board.mode)}
                  board={picked ?? null}
                  emptyLabel={picked ? undefined : 'Choose'}
                  invalid={tried && !picked}
                  onChange={(to) => setBoardId(to ? boardOfType(boards, to, board.variant).id : undefined)}
                  className={INPUT}
                />
              </Field>
            </div>
            {types.length > 1 && (
              <Field label={mode.typeLabel}>
                <div>
                  <Choice label={mode.typeLabel} options={types} value={board.variant} onChange={(v) => setBoardId(boardOfType(boards, board, v).id)} />
                </div>
              </Field>
            )}
            <p aria-live="polite" className="text-sm text-mh-slate-300">
              {picked && <><span className="font-semibold text-white">{t(boardMonsters(board))}</span>. </>}{ranksByLevel(board.mode) ? t('Limit') : t('S rank {value}, limit', { value: formatTime(board.s_ms) })} {t(formatTime(board.limit_ms))}.
            </p>
          </div>

          <Field
            id={`${uid}-video`}
            label={t('Video link')}
            bad={videoBad}
            help={videoBad ? `Paste a link from ${VIDEO_SITE_NAMES.slice(0, -1).join(', ')} or ${VIDEO_SITE_NAMES.at(-1)}.` : parsedVideo ? `${parsedVideo.site} link found.` : 'YouTube, TikTok, Twitch or another video site.'}
          >
            <input id={`${uid}-video`} autoFocus type="url" inputMode="url" value={video} onChange={(e) => setVideo(e.target.value)} aria-invalid={videoBad} aria-describedby={`${uid}-video-help`} placeholder={t('Paste the link')} className={INPUT} />
          </Field>

          <Field
            id={`${uid}-time`}
            label={t('Clear time')}
            bad={timeBad}
            help={
              timeOk
                ? ranksByLevel(board.mode) ? `${formatTime(ms)}.` : `${formatTime(ms)}, ${gradeOf(board, ms)} rank.`
                : timeBad
                  ? `Enter a time between 0:20 and ${formatTime(board.limit_ms)}, such as 3:21.45.`
                  : `${mode.squads === 2 ? 'Both fights together, such' : 'Such'} as 3:21.45. Numbers alone work too: 32145.`
            }
          >
            <input id={`${uid}-time`} value={time} onChange={(e) => setTime(e.target.value)} inputMode="decimal" autoComplete="off" aria-invalid={timeBad} aria-describedby={`${uid}-time-help`} placeholder="3:21.45" className={cn(INPUT, 'tabular-nums')} />
          </Field>

          {isSoloArena && (
            <Field label={t('Adventurer you played')} bad={tried && !adventurerId} help={tried && !adventurerId ? 'Pick who you played.' : undefined}>
              <div role="group" aria-label={t('Adventurer you played')} className="grid grid-cols-3 gap-2">
                {board.adventurer_ids.map((id) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={adventurerId === id}
                    onClick={() => setArenaPick(id)}
                    className={cn(
                      'flex flex-col items-center gap-1.5 rounded-lg border p-2 text-center text-xs font-semibold',
                      adventurerId === id ? 'border-[var(--theme-accent)] bg-white/10 text-white' : 'border-mh-slate-600 text-mh-slate-300 hover:border-mh-slate-400'
                    )}
                  >
                    <AdventurerIcon adventurer={adventurerMap.get(id)} size={48} />
                    {t(adventurerMap.get(id)?.name)}
                  </button>
                ))}
              </div>
            </Field>
          )}

          {isRadiant && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field id={`${uid}-difficulty`} label={t('Difficulty')} help="Higher difficulties rank above lower ones.">
                <select id={`${uid}-difficulty`} aria-describedby={`${uid}-difficulty-help`} value={difficulty} onChange={(e) => setDifficulty(Number(e.target.value))} className={INPUT}>
                  {DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>{t('Difficulty')}{' '}{d}</option>
                  ))}
                </select>
              </Field>
              {difficulty === MAX_DIFFICULTY && (
                <Field label={t('Advanced Challenges')}>
                  <div>
                    <Choice label={t('Advanced Challenges')} options={['0', '1', '2', '3'].map((n) => ({ id: n, label: n }))} value={String(modifiers)} onChange={(n) => setModifiers(Number(n))} />
                  </div>
                </Field>
              )}
            </div>
          )}

          {isEvent && (
            <Field
              id={`${uid}-level`}
              label={t(levelName)}
              bad={levelBad}
              help={levelBad
                ? t(usesPoints(board) ? 'Enter the points between 1 and {max}.' : 'Enter a level between 1 and {max}.', { max: maxLevel })
                : t(usesPoints(board) ? 'Your difficulty and Omens together, up to {max}. More points rank above a faster time.' : 'Your difficulty and Omens together, up to {max}. A higher level ranks above a faster time.', { max: maxLevel })}
            >
              <input id={`${uid}-level`} value={level} onChange={(e) => setLevel(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" autoComplete="off" aria-invalid={levelBad} aria-describedby={`${uid}-level-help`} placeholder={String(maxLevel / 2)} className={cn(INPUT, 'max-w-40 tabular-nums')} />
            </Field>
          )}

          {hasCoOp(board) && (
            <Field label={t('Hunters')}>
              <div>
                <Choice label={t('Hunters')} options={[{ id: 'solo', label: msg('Solo') }, { id: 'coop', label: 'Co-op' }]} value={coOp ? 'coop' : 'solo'} onChange={(v) => setCoOp(v === 'coop')} />
              </div>
            </Field>
          )}

          {mode.squads > 0 &&
            squads.slice(0, mode.squads).map((squad, i) => (
              <SquadFields
                key={i}
                title={mode.squads === 2 ? t('{value} fight: {value2}', { value: i ? 'Second' : 'First', value2: (i ? board.monster_2 : board.monster)?.name ?? '' }) : undefined}
                squad={squad}
                onChange={(next) => setSquads(i ? [squads[0], next] : [next, squads[1]])}
                usedElsewhere={mode.squads === 2 ? squadIds(squads[1 - i]) : []}
                withSupports={supports}
                tried={tried}
                adventurers={adventurers}
                builds={builds}
                userId={userId}
              />
            ))}
          {twice.length > 0 && (
            <p role="alert" className="text-sm text-red-300">
              {t(twice.map((id) => adventurerMap.get(id)?.name).join(' and '))}{' '}{t('can’t be in both squads.')}
            </p>
          )}

          {mode.squads > 0 && (
            <Field id={`${uid}-power`} label={t('Hunting Power')} optional>
              <input id={`${uid}-power`} value={power} onChange={(e) => setPower(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" placeholder="11200" className={cn(INPUT, 'max-w-40 tabular-nums')} />
            </Field>
          )}

          <Field label={t('Controls')} optional>
            <div>
              <Choice label={t('Controls')} options={CONTROLS} value={controls} onChange={(c) => setControls(c === controls ? null : c)} />
            </div>
          </Field>

          <Field id={`${uid}-tips`} label={t('Tips for other hunters')} optional help={tips.length > MAX_TIPS - 100 ? `${tips.length} of ${MAX_TIPS} characters` : undefined}>
            <textarea id={`${uid}-tips`} value={tips} onChange={(e) => setTips(e.target.value)} maxLength={MAX_TIPS} rows={3} placeholder={t('Opener, when you broke parts, where you saved time')} className={INPUT} />
          </Field>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-mh-slate-700 px-5 py-3.5">
          <div className="min-w-0 flex-1 basis-48 text-sm" role="status">
            {save.isError ? (
              <span className="text-red-300">{t(save.error.message)}</span>
            ) : replaces ? (
              <span className={isWorse ? 'text-amber-300' : 'text-mh-slate-300'}>
                {isWorse ? t('Your {value} ranks higher, and this will replace it.', { value: resultText(replaces, board) }) : t('This will replace your {value}.', { value: resultText(replaces, board) })}
              </span>
            ) : null}
          </div>
          <button type="submit" disabled={save.isPending} className="btn-mho-gold ml-auto !px-5 !py-2.5">
            {save.isPending && <Loader2 size={15} className="animate-spin" />}
            {run ? t('Save changes') : t('Add run')}
          </button>
        </div>
      </form>
    </div>
  );
}
