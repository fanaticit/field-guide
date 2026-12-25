// ─────────────────────────────────────────────────────────────
// RunForm — add or change a speed run. A video link and a time are enough for
// Arena; Apex Challenge also needs a shared build or five armour pieces.
// The board comes from the page, and the squad and builds come from the
// hunter's last run on the same mode.
// ─────────────────────────────────────────────────────────────
import { useEffect, useId, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Loader2, X } from 'lucide-react';
import { useBuildOptions, useRunActions, useRunAdventurers, type BuildOption, type RunAdventurer } from '../../hooks/useRuns';
import { boardLabel, boardPeriod, CONTROLS, formatTime, gradeOf, parseTime, type Run, type RunBoard, type RunControls } from '../../lib/runs';
import { parseVideo, VIDEO_SITE_NAMES } from '../../lib/video';
import { cn } from '../../lib/utils';
import { decodeBuild, encodeBuild, LAB_SLOTS } from '../../features/armour-lab/logic';
import { useArmourLabStore } from '../../features/armour-lab/store';
import ArmourSummary from './ArmourSummary';
import { AdventurerIcon, Choice } from './parts';

const MIN_MS = 20_000;
const MAX_TIPS = 600;
const INPUT =
  'w-full rounded-lg border border-mh-slate-600 bg-mh-slate-800 px-3 py-2.5 text-base text-white placeholder:text-mh-slate-500 focus:border-[var(--theme-accent)] focus:outline-none sm:text-sm';

interface Slot {
  adventurer: string;
  build: string;
}
const EMPTY: Slot = { adventurer: '', build: '' };

function Field({ id, label, optional, help, bad, children }: { id?: string; label: string; optional?: boolean; help?: ReactNode; bad?: boolean; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-mh-slate-100">
        {label}
        {optional && <span className="ml-1.5 text-xs font-normal text-mh-slate-400">optional</span>}
      </label>
      {children}
      {help && (
        <p id={id && `${id}-help`} className={cn('text-xs', bad ? 'text-red-300' : 'text-mh-slate-400')}>
          {help}
        </p>
      )}
    </div>
  );
}

function BuildSelect({ label, slot, builds, userId, onChange }: { label: string; slot: Slot; builds: BuildOption[]; userId: string; onChange: (build: string) => void }) {
  const fits = builds.filter((b) => b.adventurer_id === slot.adventurer);
  const mine = fits.filter((b) => b.author_id === userId);
  const others = fits.filter((b) => b.author_id !== userId);
  return (
    <select aria-label={label} value={slot.build} onChange={(e) => onChange(e.target.value)} disabled={!fits.length} className={cn(INPUT, 'disabled:opacity-60')}>
      <option value="">{!slot.adventurer ? 'Build' : fits.length ? 'Choose a build' : 'No shared builds yet'}</option>
      {mine.length > 0 && (
        <optgroup label="Your builds">
          {mine.map((b) => (
            <option key={b.id} value={b.id}>{b.title}</option>
          ))}
        </optgroup>
      )}
      {others.length > 0 && (
        <optgroup label="Community builds">
          {others.map((b) => (
            <option key={b.id} value={b.id}>{b.title}{b.author ? ` (${b.author.username})` : ''}</option>
          ))}
        </optgroup>
      )}
    </select>
  );
}

function AdventurerSelect({ label, value, adventurers, taken, empty, onChange }: { label: string; value: string; adventurers: RunAdventurer[]; taken: string[]; empty: string; onChange: (id: string) => void }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={INPUT}>
      <option value="">{empty}</option>
      {adventurers
        .filter((a) => a.id === value || (!a.is_spoiler && !taken.includes(a.id)))
        .map((a) => (
          <option key={a.id} value={a.id}>{a.name}</option>
        ))}
    </select>
  );
}

/** An Armour page link (or only its query) as the text a run stores. Null unless it has all five pieces. */
function armourFromLink(text: string): string | null {
  const query = text.includes('?') ? text.slice(text.indexOf('?') + 1) : text;
  const decoded = decodeBuild(new URLSearchParams(query.trim().split('#')[0]));
  if (!decoded || !LAB_SLOTS.every((s) => decoded.build[s.id])) return null;
  return encodeBuild(decoded.build, decoded.rarity);
}

function ArmourPicker({ value, bad, onChange }: { value: string | null; bad: boolean; onChange: (armour: string | null) => void }) {
  const build = useArmourLabStore((s) => s.build);
  const rarity = useArmourLabStore((s) => s.myRarity);
  const [link, setLink] = useState('');
  const pieces = LAB_SLOTS.filter((s) => build[s.id]).length;

  // Armour chosen on the Armour page in another tab shows here on the way back
  useEffect(() => {
    const refresh = () => void useArmourLabStore.persist.rehydrate();
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, []);

  if (value) {
    return (
      <div className="flex flex-col gap-2">
        <ArmourSummary armour={value} />
        <button type="button" onClick={() => onChange(null)} className="self-start text-xs font-semibold text-[var(--theme-accent)] hover:underline">
          Use different armour
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      {pieces === LAB_SLOTS.length ? (
        <button type="button" onClick={() => onChange(encodeBuild(build, rarity))} className="rounded-lg border border-[var(--theme-accent)] px-3 py-2.5 text-sm font-semibold text-white hover:bg-white/10">
          Use the set on my Armour page
        </button>
      ) : (
        <p className="text-xs text-mh-slate-300">
          Pick your five pieces on the{' '}
          <Link to="/armory/armour" target="_blank" className="font-semibold text-[var(--theme-accent)] hover:underline">
            Armour page
          </Link>
          , then come back here.{pieces > 0 && ` It has ${pieces} of 5 so far.`}
        </p>
      )}
      <input
        aria-label="Armour link"
        value={link}
        onChange={(e) => {
          setLink(e.target.value);
          const armour = armourFromLink(e.target.value);
          if (armour) onChange(armour);
        }}
        aria-invalid={bad || link.trim().length > 12}
        placeholder="Or paste a link from its Share link button"
        className={INPUT}
      />
      {link.trim().length > 12 && <p className="text-xs text-red-300">That link doesn’t hold five armour pieces.</p>}
    </div>
  );
}

interface RunFormProps {
  userId: string;
  boards: RunBoard[];
  /** The board on screen */
  boardId: string;
  coOp: boolean;
  /** The hunter's own runs, newest details are offered again */
  myRuns: Run[];
  /** Set when changing a run */
  run?: Run;
  onClose: () => void;
  onSaved: (boardId: string, runId: string, coOp: boolean) => void;
}

export default function RunForm({ userId, boards, boardId: startBoard, coOp: startCoOp, myRuns, run, onClose, onSaved }: RunFormProps) {
  const uid = useId();
  const { save } = useRunActions();
  const adventurerMap = useRunAdventurers();
  const { data: builds = [] } = useBuildOptions(true);

  const newest = [...myRuns].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const lastApex = newest.find((r) => r.board_id.startsWith('apex'));
  const from = run ?? lastApex;
  const slotOf = (id?: string | null, build?: { id: string } | null): Slot => ({ adventurer: id ?? '', build: build?.id ?? '' });

  const [boardId, setBoardId] = useState(run?.board_id ?? startBoard);
  const [coOp, setCoOp] = useState(run?.co_op ?? startCoOp);
  const [video, setVideo] = useState(run?.video_url ?? '');
  const [time, setTime] = useState(run ? formatTime(run.time_ms) : '');
  const [arenaPick, setArenaPick] = useState(run?.adventurer_id ?? '');
  const [main, setMain] = useState<Slot>(slotOf(from?.adventurer_id, from?.build));
  // Apex Challenge runs show their gear: a shared build, or at least the armour
  const [gear, setGear] = useState<'build' | 'armour'>(from?.armour && !from.build ? 'armour' : 'build');
  const [armour, setArmour] = useState<string | null>(from?.armour ?? null);
  const [supports, setSupports] = useState<Slot[]>([
    slotOf(from?.support_1_id, from?.support_1_build),
    slotOf(from?.support_2_id, from?.support_2_build),
    slotOf(from?.support_3_id, from?.support_3_build),
  ]);
  const [power, setPower] = useState(run ? String(run.hunting_power ?? '') : '');
  const [controls, setControls] = useState<RunControls | null>((run ?? newest[0])?.controls ?? null);
  const [tips, setTips] = useState(run?.tips ?? '');
  const [tried, setTried] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const board = boards.find((b) => b.id === boardId) ?? boards[0];
  const isApex = board.mode === 'apex';
  const isSoloArena = board.mode === 'arena' && board.variant === 'solo';
  const adventurers = [...adventurerMap.values()];
  const adventurerId = isApex ? main.adventurer : isSoloArena && board.adventurer_ids.includes(arenaPick) ? arenaPick : '';

  const parsedVideo = parseVideo(video);
  const videoBad = !parsedVideo && (tried || video.trim().length > 12);
  const ms = parseTime(time);
  const timeOk = ms !== null && ms >= MIN_MS && ms <= board.limit_ms;
  const timeBad = !timeOk && (tried || time.trim().length > 4);
  const needsAdventurer = isApex || isSoloArena;
  const hasGear = !isApex || Boolean(gear === 'build' ? main.build : armour);
  const gearBad = tried && !hasGear;

  // One run per hunter, board and adventurer: a new time goes over the old one
  const current = myRuns.find(
    (r) => r.board_id === board.id && r.co_op === (isApex && coOp) && (r.adventurer_id ?? '') === adventurerId && r.id !== run?.id
  );
  const replaces = !run && current ? current : null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!parsedVideo || ms === null || !timeOk || (needsAdventurer && !adventurerId) || !hasGear) return;
    const squad = isApex && !coOp ? supports : [EMPTY, EMPTY, EMPTY];
    const [s1, s2, s3] = squad.map((s) => ({ id: s.adventurer || null, build: (s.adventurer && s.build) || null }));
    const input = {
      board_id: board.id,
      time_ms: ms,
      video_url: parsedVideo.url,
      adventurer_id: adventurerId || null,
      build_id: (isApex && gear === 'build' && main.build) || null,
      armour: isApex && gear === 'armour' ? armour : null,
      support_1_id: s1.id,
      support_1_build_id: s1.build,
      support_2_id: s2.id,
      support_2_build_id: s2.build,
      support_3_id: s3.id,
      support_3_build_id: s3.build,
      co_op: isApex && coOp,
      controls,
      hunting_power: (isApex && Number(power)) || null,
      // A quicker time without new tips keeps the ones already there
      tips: tips.trim() || replaces?.tips || null,
    };
    save.mutate({ id: run?.id ?? replaces?.id, input }, { onSuccess: (id) => onSaved(board.id, id, input.co_op) });
  };

  const boardGroups = [...new Set(boards.map((b) => (b.mode === 'arena' ? 'Arena' : `Apex Challenge, Season ${b.season}`)))];
  const groupOf = (b: RunBoard) => (b.mode === 'arena' ? 'Arena' : `Apex Challenge, Season ${b.season}`);
  const party = [main.adventurer, ...supports.map((s) => s.adventurer)].filter(Boolean);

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
            {run ? 'Edit your run' : 'Add your run'}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-mh-slate-400 hover:bg-mh-slate-800 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <div className="flex flex-col gap-5 overflow-y-auto px-5 py-5">
          <Field
            id={`${uid}-video`}
            label="Video link"
            bad={videoBad}
            help={videoBad ? `Paste a link from ${VIDEO_SITE_NAMES.slice(0, -1).join(', ')} or ${VIDEO_SITE_NAMES.at(-1)}.` : parsedVideo ? `${parsedVideo.site} link found.` : 'YouTube, TikTok, Twitch or another video site.'}
          >
            <input id={`${uid}-video`} autoFocus type="url" inputMode="url" value={video} onChange={(e) => setVideo(e.target.value)} aria-invalid={videoBad} aria-describedby={`${uid}-video-help`} placeholder="Paste the link" className={INPUT} />
          </Field>

          <Field
            id={`${uid}-time`}
            label="Clear time"
            bad={timeBad}
            help={
              timeOk
                ? `${formatTime(ms)}, ${gradeOf(board, ms)} rank.`
                : timeBad
                  ? `Enter a time between 0:20 and ${formatTime(board.limit_ms)}, such as 3:21.45.`
                  : 'Such as 3:21.45. Numbers alone work too: 32145.'
            }
          >
            <input id={`${uid}-time`} value={time} onChange={(e) => setTime(e.target.value)} inputMode="decimal" autoComplete="off" aria-invalid={timeBad} aria-describedby={`${uid}-time-help`} placeholder="3:21.45" className={cn(INPUT, 'tabular-nums')} />
          </Field>

          <Field id={`${uid}-board`} label="Challenge">
            <select id={`${uid}-board`} value={board.id} onChange={(e) => setBoardId(e.target.value)} className={INPUT}>
              {boardGroups.map((g) => (
                <optgroup key={g} label={g}>
                  {boards.filter((b) => groupOf(b) === g).map((b) => (
                    <option key={b.id} value={b.id}>
                      {boardLabel(b)}, {b.monster?.name ?? 'Unknown monster'}, {boardPeriod(b)}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>

          {isSoloArena && (
            <Field label="Adventurer you played" bad={tried && !adventurerId} help={tried && !adventurerId ? 'Pick who you played.' : undefined}>
              <div role="group" aria-label="Adventurer you played" className="grid grid-cols-3 gap-2">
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
                    {adventurerMap.get(id)?.name}
                  </button>
                ))}
              </div>
            </Field>
          )}

          {isApex && (
            <>
              <Field label="Hunters">
                <div>
                  <Choice label="Hunters" options={[{ id: 'solo', label: 'Solo' }, { id: 'coop', label: 'Co-op' }]} value={coOp ? 'coop' : 'solo'} onChange={(v) => setCoOp(v === 'coop')} />
                </div>
              </Field>
              <Field label="Adventurer you played" bad={tried && !adventurerId} help={tried && !adventurerId ? 'Pick who you played.' : undefined}>
                <AdventurerSelect label="Adventurer you played" empty="Choose" value={main.adventurer} adventurers={adventurers} taken={coOp ? [] : party} onChange={(adventurer) => setMain({ adventurer, build: '' })} />
              </Field>
              <Field label="Your gear" bad={gearBad} help={gearBad ? (gear === 'build' ? 'Pick a shared build, or switch to armour only.' : 'Add your five armour pieces, or switch to a shared build.') : undefined}>
                <div>
                  <Choice label="Your gear" options={[{ id: 'build', label: 'Shared build' }, { id: 'armour', label: 'Armour only' }]} value={gear} onChange={setGear} />
                </div>
                {gear === 'build' ? (
                  <>
                    <BuildSelect label="Your build" slot={main} builds={builds} userId={userId} onChange={(build) => setMain({ ...main, build })} />
                    <p className="text-xs text-mh-slate-400">
                      Not here?{' '}
                      <Link to="/armory/planner" target="_blank" className="font-semibold text-[var(--theme-accent)] hover:underline">
                        Share it from the Build Planner
                      </Link>{' '}
                      or use armour only.
                    </p>
                  </>
                ) : (
                  <ArmourPicker value={armour} bad={gearBad} onChange={setArmour} />
                )}
              </Field>
              {!coOp && (
                <Field label="Support adventurers" optional>
                  <div className="flex flex-col gap-2">
                    {supports.map((s, i) => {
                      const set = (next: Slot) => setSupports(supports.map((x, j) => (j === i ? next : x)));
                      return (
                        <div key={i} className="grid grid-cols-2 gap-2">
                          <AdventurerSelect label={`Support ${i + 1}`} empty={`Support ${i + 1}`} value={s.adventurer} adventurers={adventurers} taken={party} onChange={(adventurer) => set({ adventurer, build: '' })} />
                          <BuildSelect label={`Build for support ${i + 1}`} slot={s} builds={builds} userId={userId} onChange={(build) => set({ ...s, build })} />
                        </div>
                      );
                    })}
                  </div>
                </Field>
              )}
              <Field id={`${uid}-power`} label="Hunting Power" optional>
                <input id={`${uid}-power`} value={power} onChange={(e) => setPower(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" placeholder="11200" className={cn(INPUT, 'max-w-40 tabular-nums')} />
              </Field>
            </>
          )}

          <Field label="Controls" optional>
            <div>
              <Choice label="Controls" options={CONTROLS} value={controls} onChange={(c) => setControls(c === controls ? null : c)} />
            </div>
          </Field>

          <Field id={`${uid}-tips`} label="Tips for other hunters" optional help={tips.length > MAX_TIPS - 100 ? `${tips.length} of ${MAX_TIPS} characters` : undefined}>
            <textarea id={`${uid}-tips`} value={tips} onChange={(e) => setTips(e.target.value)} maxLength={MAX_TIPS} rows={3} placeholder="Opener, when you broke parts, where you saved time" className={INPUT} />
          </Field>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-mh-slate-700 px-5 py-3.5">
          <div className="min-w-0 flex-1 basis-48 text-sm" role="status">
            {save.isError ? (
              <span className="text-red-300">{save.error.message}</span>
            ) : replaces ? (
              <span className={ms !== null && ms > replaces.time_ms ? 'text-amber-300' : 'text-mh-slate-300'}>
                {ms !== null && ms > replaces.time_ms
                  ? `This is slower than your ${formatTime(replaces.time_ms)}, and will replace it.`
                  : `This will replace your ${formatTime(replaces.time_ms)}.`}
              </span>
            ) : null}
          </div>
          <button type="submit" disabled={save.isPending} className="btn-mho-gold ml-auto !px-5 !py-2.5">
            {save.isPending && <Loader2 size={15} className="animate-spin" />}
            {run ? 'Save changes' : 'Add run'}
          </button>
        </div>
      </form>
    </div>
  );
}
