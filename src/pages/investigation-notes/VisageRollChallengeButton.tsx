// Visage roll "Send to Challenges" — for a card the hunter already owns at Superior.
// Reads the card's Superior base effect pool and offers each combination of the two
// base slots as a goal (e.g. Radiant Odogaron: 2× Affinity, 2× Ult. Charge, or one
// of each), with the chance a new copy rolls it. The standard pop-up then lets the
// hunter add it straight to Challenges or to one of their projects.
import { useMemo } from 'react';
import { Dices } from 'lucide-react';
import type { DBVisage } from '../../data/schemas/visage';
import { useAuthStore } from '../../store/authStore';
import { useVisageBaseEffects } from '../../hooks/useVisageCalculatorData';
import {
  useHunterChallenges,
  useAddVisageRollChallenge,
  useUpdateVisageRollEffects,
  useDeleteChallenge,
  getVisageRollChallenge,
} from '../../hooks/useHunterChallenges';
import {
  SendToChallengesButton,
  type ChallengeGoalOption,
} from '../../components/challenges/SendToChallengesButton';
import {
  rollEffectOptions,
  rollGoals,
  rollGoalIndex,
  superiorPoolId,
  describeRollEffects,
  formatChance,
  type RollEffectOption,
  type RollGoal,
} from '../../lib/visageRoll';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

const inkLabel = (ink: string) => ink.charAt(0).toUpperCase() + ink.slice(1);

/** The base effects a Superior copy of this card can roll, and the goals built from them. */
export function useVisageRollGoals(card: DBVisage | null | undefined) {
  const { data: rows = [], isLoading } = useVisageBaseEffects();
  return useMemo(() => {
    const options: RollEffectOption[] = card ? rollEffectOptions(superiorPoolId(card), rows) : [];
    const goals: RollGoal[] = rollGoals(options);
    return { options, goals, isLoading };
  }, [card, rows, isLoading]);
}

export function VisageRollChallengeButton({
  card,
  ink,
  onRequireLogin,
  className,
  label = 'Hunt a better roll',
}: {
  card: DBVisage;
  ink: string;
  onRequireLogin: () => void;
  className?: string;
  label?: string;
}) {
  const user = useAuthStore((s) => s.user);
  const { data: challenges = [] } = useHunterChallenges(user?.id);
  const add = useAddVisageRollChallenge();
  const updateEffects = useUpdateVisageRollEffects();
  const del = useDeleteChallenge();
  const { goals } = useVisageRollGoals(card);

  const normInk = (ink || 'flames').toLowerCase();
  const challenge = getVisageRollChallenge(challenges, card.id, normInk) ?? null;

  if (goals.length === 0) return null;

  const goalOptions: ChallengeGoalOption[] = goals.map((g, i) => ({
    value: i + 1,
    label: g.shortLabel,
    badge: `${formatChance(g.chance)} a copy`,
  }));
  const effectsFor = (goal?: number) => goals[(goal ?? 1) - 1]?.effects ?? goals[0].effects;

  return (
    <SendToChallengesButton
      userId={user?.id}
      challenge={challenge}
      itemName={`${challenge?.roll_group_label ? `${challenge.roll_group_label} (any card)` : `${card.name} · Superior · ${inkLabel(normInk)}`}${challenge ? ` · ${describeRollEffects(challenge.roll_effects, true)}` : ''}`}
      goals={goalOptions}
      defaultGoal={1}
      autoAdd={false}
      goalHeading="Base effects wanted"
      activeGoal={challenge ? rollGoalIndex(goals, challenge.roll_effects) : undefined}
      onAdd={async (goal) => {
        if (!user) return null;
        const res = await add.mutateAsync({
          userId: user.id,
          game: 'mho',
          visageId: card.id,
          visageName: card.name,
          inkType: normInk,
          effects: effectsFor(goal),
          monsterId: card.monster_id ?? null,
          pieceImage: card.monster_icon ?? null,
        });
        return res.challenge;
      }}
      onChangeGoal={challenge ? (goal) => updateEffects.mutateAsync({ challengeId: challenge.id, groupId: challenge.roll_group_id, effects: effectsFor(goal) }) : undefined}
      onRemove={challenge ? () => del.mutateAsync(challenge.id) : undefined}
      onRequireLogin={onRequireLogin}
      label={label}
      trackedLabel={`Rolling: ${describeRollEffects(challenge?.roll_effects, true)}`}
      className={className}
    />
  );
}

/** The base effects a Superior copy can roll: chance per slot and value range. */
export function VisageRollEffectsInfo({ card, className }: { card: DBVisage; className?: string }) {
  const t = useT();
  const { options, goals, isLoading } = useVisageRollGoals(card);
  if (isLoading || options.length === 0) return null;
  return (
    <div className={cn('rounded-lg border border-amber-500/25 bg-amber-500/5 p-2.5 space-y-1.5', className)}>
      <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
        <Dices size={12} />{' '}{t('Superior base effects (2 slots)')}
      </p>
      <ul className="space-y-0.5">
        {options.map((o) => (
          <li key={o.effect} className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-mh-slate-200">{t(o.effect)}</span>
            <span className="text-mh-slate-400">
              {o.minValue && o.maxValue ? `${o.minValue} – ${o.maxValue}` : null}
              <span className="ml-2 font-mono text-amber-300">{t(formatChance(o.chance))}{' '}{t('/ slot')}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="text-[10px] text-mh-slate-500">
        {t('Chance a new copy rolls:')}{' '}{t(goals.map((g) => `${g.shortLabel} ${formatChance(g.chance)}`).join(' · '))}
      </p>
    </div>
  );
}
