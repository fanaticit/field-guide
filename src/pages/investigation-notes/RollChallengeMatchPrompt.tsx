// "Did that close this challenge?" — shown in the Visage Card Checker's header when the
// card being checked (Superior, card + ink, both base effects picked) matches the base
// effects of one of the hunter's open roll challenges. Yes completes it (a set roll
// completes for every card in its group); the link opens the project it's in.
import { useMemo, useState } from 'react';
import { Link } from '../../i18n/router';
import { Check, ExternalLink, Loader2, X } from 'lucide-react';
import type { DBVisage } from '../../data/schemas/visage';
import { useAuthStore } from '../../store/authStore';
import {
  useHunterChallenges,
  useSetChallengeLevel,
  isVisageRollChallenge,
  isChallengeOpen,
  type HunterChallenge,
} from '../../hooks/useHunterChallenges';
import { useChallengeProjects } from '../../hooks/useChallengeProjects';
import { describeRollEffects } from '../../lib/visageRoll';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

const normInk = (ink: string) => (ink === 'fire' ? 'flames' : ink).toLowerCase();

/** Do the card's base effects give what the challenge wants? */
export function rollMatches(wanted: string[] | null | undefined, have: string[]): boolean {
  if (!wanted?.length) return false;
  // One effect wanted: on either slot
  if (wanted.length === 1) return have.includes(wanted[0]);
  return [...wanted].sort().join('|') === [...have].sort().join('|');
}

export default function RollChallengeMatchPrompt({
  card,
  ink,
  quality,
  baseEffects,
  compact = false,
  className,
}: {
  card: DBVisage | null | undefined;
  ink: string;
  quality: string;
  /** The effects picked for the two base slots (blank = not picked) */
  baseEffects: string[];
  /** The minimised (scrolled) header */
  compact?: boolean;
  className?: string;
}) {
  const t = useT();
  const user = useAuthStore((s) => s.user);
  const { data: challenges = [] } = useHunterChallenges(user?.id);
  const { data: projects = [] } = useChallengeProjects(user?.id);
  const setLevel = useSetChallengeLevel();
  const [dismissed, setDismissed] = useState<Set<string>>(() => new Set());
  const [closed, setClosed] = useState<HunterChallenge | null>(null);

  const haveKey = baseEffects.filter(Boolean).join('|');
  const match = useMemo(() => {
    const have = haveKey ? haveKey.split('|') : [];
    if (!card || quality !== 'Superior' || have.length < 2) return null;
    const cardInk = normInk(ink);
    return challenges.find(
      (c) =>
        isVisageRollChallenge(c) &&
        isChallengeOpen(c) &&
        c.roll_visage_id === card.id &&
        normInk(c.ink_type || 'flames') === cardInk &&
        !dismissed.has(c.id) &&
        rollMatches(c.roll_effects, have),
    ) ?? null;
  }, [card, quality, ink, challenges, dismissed, haveKey]);

  const shown = closed ?? match;
  if (!user || !shown) return null;

  // The project holding it: a set roll is in a project through any of its cards
  const ids = new Set(
    shown.roll_group_id
      ? challenges.filter((c) => c.roll_group_id === shown.roll_group_id).map((c) => c.id)
      : [shown.id],
  );
  const project = projects.find((p) => p.items.some((i) => ids.has(i.challenge_id))) ?? null;
  const link = project ? `/challenges?project=${project.id}` : `/challenges?challenge=${shown.id}`;
  const name = `${shown.roll_group_label ?? shown.set_name ?? card?.name ?? 'Visage'} · ${describeRollEffects(shown.roll_effects, true)}`;
  const busy = setLevel.isPending;

  const confirm = () => {
    if (!match) return;
    setLevel.mutate(
      { challenge: match, level: 1 },
      { onSuccess: () => setClosed(match) },
    );
  };
  const dismiss = () => {
    if (!match) return;
    setDismissed((prev) => new Set(prev).add(match.id));
  };

  const linkEl = (
    <Link
      to={link}
      className="inline-flex shrink-0 items-center gap-1 font-semibold text-sky-300 hover:text-white"
      title={project ? t('Open the project “{name}”', { name: project.name }) : t('Open it in Challenges')}
    >
      <ExternalLink size={compact ? 11 : 12} />
      <span className={cn(compact && 'hidden md:inline')}>{project ? t(project.name) : 'Challenges'}</span>
    </Link>
  );

  if (closed) {
    return (
      <div
        className={cn(
          'flex min-w-0 items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
          compact ? 'px-2 py-1 text-[11px]' : 'px-3 py-2 text-xs',
          className,
        )}
      >
        <Check size={compact ? 12 : 14} className="shrink-0 text-emerald-400" />
        <span className="min-w-0 truncate">{t('Challenge closed:')}{' '}{t(name)}</span>
        {linkEl}
        <button type="button" onClick={() => setClosed(null)} className="ml-auto shrink-0 text-emerald-400 hover:text-white" title={t('Hide')}>
          <X size={12} />
        </button>
      </div>
    );
  }

  return (
    <div
      role="status"
      className={cn(
        'flex min-w-0 items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-100',
        compact ? 'px-2 py-1 text-[11px]' : 'px-3 py-2 text-xs',
        className,
      )}
    >
      <img
        src="/img/ui/Challenge%20Icon.png"
        alt=""
        draggable={false}
        className={cn('shrink-0 object-contain', compact ? 'h-4 w-4' : 'h-6 w-6')}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold">{t('Did that close this challenge?')}</p>
        {!compact && <p className="truncate text-[10px] text-amber-200/80" title={t(name)}>{t(name)}</p>}
      </div>
      {linkEl}
      <button
        type="button"
        onClick={confirm}
        disabled={busy}
        className="flex shrink-0 items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-bold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50"
        title={shown.roll_group_id ? t('Mark it found: completes every card in this roll challenge') : t('Mark it found')}
      >
        {busy ? <Loader2 size={11} className="animate-spin" /> : <Check size={11} />}
        {t('Yes')}
      </button>
      <button
        type="button"
        onClick={dismiss}
        disabled={busy}
        className="shrink-0 rounded-md border border-white/10 bg-black/30 px-2 py-0.5 font-bold text-mh-slate-300 hover:text-white disabled:opacity-50"
        title={t('Not yet: keep the challenge open')}
      >
        {t('No')}
      </button>
    </div>
  );
}
