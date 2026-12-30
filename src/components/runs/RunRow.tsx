// ─────────────────────────────────────────────────────────────
// RunRow — one hunter on a speed run board. Opens to show the video, the squad
// with their builds, and tips.
// ─────────────────────────────────────────────────────────────
import { useEffect, useRef, useState } from 'react';
import { Link } from '../../i18n/router';
import { ChevronDown, ExternalLink, EyeOff, Flag, Link2, Pencil, Play, Trash2 } from 'lucide-react';
import { useAuthStore, selectIsAdmin } from '../../store/authStore';
import { submitFeedback } from '../../hooks/useAdminFeedback';
import { useRunActions, type RunAdventurer } from '../../hooks/useRuns';
import { boardLabel, CONTROLS, formatTime, linkedGear, MODES, runPath, runSquads, type Run, type RunBoard } from '../../lib/runs';
import { parseVideo } from '../../lib/video';
import { cn } from '../../lib/utils';
import AuthorLink from '../profile/AuthorLink';
import ArmourSummary from './ArmourSummary';
import { AdventurerIcon, GearIcon, GearLinks, HunterIcon, Place, ResultBadge, resultText } from './parts';
import { useT } from '../../i18n/useT';

const ACTION =
  'inline-flex items-center gap-1.5 rounded-lg border border-mh-slate-600 px-3 py-2 text-xs font-semibold text-mh-slate-200 transition-colors hover:border-mh-slate-400 hover:text-white disabled:opacity-60';

function ReportForm({ run, board, onDone }: { run: Run; board: RunBoard; onDone: () => void }) {
  const t = useT();
  const user = useAuthStore((s) => s.user);
  const [text, setText] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  const send = async () => {
    setState('sending');
    try {
      await submitFeedback({
        user_id: user?.id,
        feedback_type: 'data',
        title: `Speed run report: ${boardLabel(board)}, ${resultText(run)}`,
        description: `${text.trim()}\n\nRun by ${run.author?.username ?? run.author_id}: ${run.video_url}`,
        page_url: runPath(run),
      });
      setState('sent');
    } catch {
      setState('failed');
    }
  };
  if (state === 'sent') return <p role="status" className="text-sm text-mh-slate-300">{t('Thanks. An admin will look at this run.')}</p>;
  return (
    <div className="flex max-w-lg flex-col gap-2">
      <label className="flex flex-col gap-1.5 text-sm font-semibold text-mh-slate-100">
        {t('What’s wrong with this run?')}
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={500} autoFocus placeholder={t('The video shows a different time')} className="rounded-lg border border-mh-slate-600 bg-mh-slate-800 px-3 py-2 text-base font-normal text-white placeholder:text-mh-slate-500 focus:border-[var(--theme-accent)] focus:outline-none sm:text-sm" />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={ACTION} disabled={!text.trim() || state === 'sending'} onClick={send}>{t('Send report')}</button>
        <button type="button" className="px-2 py-2 text-xs font-semibold text-mh-slate-400 hover:text-white" onClick={onDone}>{t('Cancel')}</button>
        {state === 'failed' && <span role="alert" className="text-xs text-red-300">{t('The report couldn’t be sent. Try again.')}</span>}
      </div>
    </div>
  );
}

function RunDetails({ run, board, adventurers, onEdit }: { run: Run; board: RunBoard; adventurers: Map<string, RunAdventurer>; onEdit: () => void }) {
  const t = useT();
  const isMine = useAuthStore((s) => s.user?.id === run.author_id);
  const isAdmin = useAuthStore(selectIsAdmin);
  const { remove, setHidden } = useRunActions();
  const [asking, setAsking] = useState<'delete' | 'report' | null>(null);
  const [copied, setCopied] = useState(false);
  const video = parseVideo(run.video_url);
  const squads = runSquads(run);
  // Gear is optional, so a hunter who left it out is asked again on their own run
  const gearMissing = isMine && !run.hidden && MODES[board.mode].squads > linkedGear(run).length;
  const facts = [
    run.difficulty ? `Difficulty ${run.difficulty}${run.modifiers ? ` with ${run.modifiers} Advanced ${run.modifiers === 1 ? 'Challenge' : 'Challenges'}` : ''}` : null,
    run.hunting_power ? `Hunting Power ${run.hunting_power.toLocaleString('en-GB')}` : null,
    CONTROLS.find((c) => c.id === run.controls)?.label ?? null,
    `Added ${new Date(run.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`,
  ].filter(Boolean);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(new URL(runPath(run), window.location.origin).href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the address bar has the same link */
    }
  };

  return (
    <div className="flex flex-col gap-4 border-t border-white/10 p-3 sm:p-4">
      <div className={cn('flex flex-col gap-4', video?.portrait ? 'sm:flex-row' : 'lg:flex-row')}>
        {video?.embedUrl && (
          <div className={cn('w-full shrink-0 self-start overflow-hidden rounded-lg bg-black', video.portrait ? 'mx-auto aspect-[9/16] max-w-[260px] sm:mx-0' : 'aspect-video lg:w-[55%]')}>
            <iframe src={video.embedUrl} title={t('{value}’s run on {site}', { value: run.author?.username ?? 'Hunter', site: video.site })} className="h-full w-full" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen loading="lazy" />
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          {video && (
            <a href={video.url} target="_blank" rel="noopener noreferrer nofollow" className={cn(ACTION, 'self-start', !video.embedUrl && 'border-[var(--theme-accent)]')}>
              {video.embedUrl ? <ExternalLink size={13} /> : <Play size={13} />}{' '}{t('Watch on')}{' '}{t(video.site)}
            </a>
          )}
          {run.tips && <p className="whitespace-pre-line break-words text-sm leading-relaxed text-mh-slate-100">{t(run.tips)}</p>}
          {gearMissing && (
            <button type="button" onClick={onEdit} className="flex items-center gap-3 rounded-lg border border-[var(--theme-accent)] bg-white/5 p-3 text-left hover:bg-white/10">
              <span className="flex shrink-0 gap-1">
                <GearIcon kind="build" className="h-7 w-7" />
                <GearIcon kind="armour" className="h-7 w-7" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-white">{t('Link your build or armour')}</span>
                <span className="block text-xs text-mh-slate-300">{t('Other hunters can then open it from your run.')}</span>
              </span>
            </button>
          )}
          {MODES[board.mode].squads > 0 &&
            squads.map((squad, n) => (
              <section key={n} className="flex flex-col gap-1.5">
                {squads.length > 1 && (
                  <h3 className="text-xs font-semibold text-mh-slate-300">
                    {n ? 'Second' : 'First'}{' '}{t('fight:')}{' '}{t((n ? board.monster_2 : board.monster)?.name)}
                  </h3>
                )}
                <ul className="flex flex-col gap-1.5">
                  {squad.members.map((m, i) => (
                    <li key={i} className="flex items-center gap-2.5 rounded-lg bg-black/25 px-2 py-1.5 text-sm">
                      <AdventurerIcon adventurer={adventurers.get(m.adventurerId)} size={34} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-mh-slate-100">
                          {t(adventurers.get(m.adventurerId)?.name)}
                          {m.played && squad.members.length > 1 && <span className="ml-1.5 text-xs font-normal text-mh-slate-400">{t('played')}</span>}
                        </span>
                        {m.build && (
                          <Link to={`/armory/planner/${m.build.id}`} className="inline-flex max-w-full items-center gap-1 text-xs font-semibold text-[var(--theme-accent)] hover:underline">
                            <GearIcon kind="build" className="h-4 w-4 shrink-0" /> <span className="truncate">{t(m.build.title)}</span>
                          </Link>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
                {squad.armour && <ArmourSummary armour={squad.armour} link />}
              </section>
            ))}
          <p className="text-xs text-mh-slate-400">{t(facts.join(' · '))}</p>
        </div>
      </div>

      {asking === 'report' ? (
        <ReportForm run={run} board={board} onDone={() => setAsking(null)} />
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={copy} className={ACTION}><Link2 size={13} /> {copied ? t('Link copied') : t('Copy link')}</button>
          {isMine && !run.hidden && <button type="button" onClick={onEdit} className={ACTION}><Pencil size={13} />{' '}{t('Edit')}</button>}
          {(isMine && !run.hidden) || isAdmin ? (
            asking === 'delete' ? (
              <>
                <button type="button" disabled={remove.isPending} onClick={() => remove.mutate(run.id)} className={cn(ACTION, '!border-red-400/60 !text-red-300')}><Trash2 size={13} />{' '}{t('Delete this run for good')}</button>
                <button type="button" onClick={() => setAsking(null)} className="px-2 py-2 text-xs font-semibold text-mh-slate-400 hover:text-white">{t('Keep it')}</button>
              </>
            ) : (
              <button type="button" onClick={() => setAsking('delete')} className={ACTION}><Trash2 size={13} />{' '}{t('Delete')}</button>
            )
          ) : null}
          {isAdmin && (
            <button type="button" disabled={setHidden.isPending} onClick={() => setHidden.mutate({ id: run.id, hidden: !run.hidden })} className={ACTION}>
              <EyeOff size={13} /> {run.hidden ? t('Show on the board') : t('Hide from the board')}
            </button>
          )}
          {!isMine && !isAdmin && <button type="button" onClick={() => setAsking('report')} className={ACTION}><Flag size={13} />{' '}{t('Report')}</button>}
          {(remove.isError || setHidden.isError) && <span role="alert" className="text-xs text-red-300">{t('That didn’t work. Try again.')}</span>}
        </div>
      )}
    </div>
  );
}

interface RunRowProps {
  run: Run;
  board: RunBoard;
  place?: number;
  /** First place on the board, to show the gap */
  best?: Run;
  adventurers: Map<string, RunAdventurer>;
  open: boolean;
  /** Scroll here on arrival (opened from a link) */
  arrive?: boolean;
  onToggle: () => void;
  onEdit: () => void;
}

export default function RunRow({ run, board, place, best, adventurers, open, arrive, onToggle, onEdit }: RunRowProps) {
  const t = useT();
  const isMine = useAuthStore((s) => s.user?.id === run.author_id);
  const ref = useRef<HTMLLIElement>(null);
  const arriveOnce = useRef(arrive);
  useEffect(() => {
    if (arriveOnce.current) ref.current?.scrollIntoView({ block: 'center' });
  }, []);
  const name = run.author?.username ?? 'Hunter';
  const squads = runSquads(run);
  // One squad: everyone in it. Two squads: who the hunter played in each.
  const shown = squads.length > 1 ? squads.map((s) => s.members[0]) : (squads[0]?.members ?? []);
  // Behind first place, when both did the same difficulty
  const sameFight = best && best.difficulty === run.difficulty && best.modifiers === run.modifiers;
  const gap = sameFight ? Math.max(run.time_ms - best.time_ms, 0) : 0;

  return (
    <li ref={ref} data-run={run.id} className={cn('mho-panel overflow-hidden', isMine && '!border-[var(--theme-accent)]')}>
      <div className="flex cursor-pointer items-center gap-2 p-2.5 hover:bg-white/5 sm:gap-3.5 sm:px-4" onClick={onToggle}>
        {place ? <Place place={place} /> : <EyeOff size={18} className="mx-1.5 shrink-0 text-mh-slate-400" />}
        <HunterIcon userId={run.author_id} savedAt={run.author?.profile_image_at} className="max-[359px]:hidden" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-white sm:text-base">
            <AuthorLink userId={run.author_id} name={name} />
            {isMine && <span className="ml-1.5 text-xs font-normal text-mh-slate-400">{t('you')}</span>}
          </p>
          <div className="mt-0.5 flex items-center gap-1">
            {shown.map((m, i) => (
              <span key={i} title={t(adventurers.get(m.adventurerId)?.name)}>
                <AdventurerIcon adventurer={adventurers.get(m.adventurerId)} size={m.played ? 22 : 18} />
              </span>
            ))}
            {(shown.length === 1 || squads.length > 1) && (
              <span className="truncate pl-0.5 text-xs text-mh-slate-400">{t(shown.map((m) => adventurers.get(m.adventurerId)?.name).join(', '))}</span>
            )}
            <span className="flex shrink-0 gap-1 pl-1">
              <GearLinks run={run} name={name} />
            </span>
          </div>
        </div>
        <div className="flex flex-col items-end">
          <p className="font-display text-lg font-bold leading-tight tabular-nums text-white sm:text-xl">{t(formatTime(run.time_ms))}</p>
          {gap > 0 && <p className="text-xs tabular-nums text-mh-slate-400">+{t(formatTime(gap))}</p>}
        </div>
        <ResultBadge board={board} run={run} />
        <button
          type="button"
          aria-expanded={open}
          aria-label={t('{value} {name}’s run, {value2}', { value: open ? 'Close' : 'Watch', name, value2: formatTime(run.time_ms) })}
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
          className="-mr-1 shrink-0 rounded-lg p-1.5 text-mh-slate-300 hover:text-white"
        >
          <ChevronDown size={18} className={cn('transition-transform', open && 'rotate-180')} />
        </button>
      </div>
      {open && <RunDetails run={run} board={board} adventurers={adventurers} onEdit={onEdit} />}
    </li>
  );
}
