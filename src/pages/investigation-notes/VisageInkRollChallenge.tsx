// Ink set roll challenge — hunt a better roll on one base effect for every card of an
// ink set, or only its 4 / 3 / 2 / 1 point cards (e.g. 2× Affinity on all 3-point
// Ink of Combat cards). Each card gets its own visage roll challenge; cards that are
// already being rolled in that ink get the new effects. The challenges can go
// straight into a project.
import { useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, Dices, FolderKanban, Loader2, Plus, X } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useAdminVisages } from '../../hooks/useAdminVisages';
import { useVisageBaseEffects } from '../../hooks/useVisageCalculatorData';
import {
  useHunterChallenges,
  useAddVisageRollChallenges,
  getVisageRollChallenge,
} from '../../hooks/useHunterChallenges';
import {
  useChallengeProjects,
  useCreateProject,
  useAddChallengesToProject,
  projectErrorMessage,
} from '../../hooks/useChallengeProjects';
import { getInkConfig, type DBVisage } from '../../data/schemas/visage';
import {
  rollEffectOptions,
  superiorPoolId,
  inkRollGoals,
  inkRollChance,
  describeRollEffects,
  formatChance,
  type RollEffectOption,
} from '../../lib/visageRoll';
import VisageIcon from '../../components/visage/VisageIcon';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

type Scope = 'all' | number;

const normInk = (ink: string) => (ink === 'fire' ? 'flames' : ink).toLowerCase();
const NEW_PROJECT = '__new__';

export function VisageInkRollButton({
  ink,
  points = null,
  onRequireLogin,
  label,
  title,
  className,
  iconOnly = false,
  variant = 'amber',
}: {
  ink: string;
  /** Start with only the cards worth this many points (null = the whole set) */
  points?: number | null;
  onRequireLogin: () => void;
  label?: ReactNode;
  title?: string;
  className?: string;
  iconOnly?: boolean;
  /** 'standard': the same look as the "+ Hunt a better roll" / Send to Challenges button */
  variant?: 'amber' | 'standard';
}) {
  const t = useT();
  const user = useAuthStore((s) => s.user);
  const [open, setOpen] = useState(false);
  const inkCfg = getInkConfig(ink);
  const text = label ?? (points ? `Roll ${points}-pt cards` : `Roll ${inkCfg.shortName} set`);

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (!user) { onRequireLogin(); return; }
          setOpen(true);
        }}
        title={t(title ?? `Hunt a better base effect roll on ${points ? `every ${points}-point card` : 'every card'} in ${inkCfg.name}`)}
        aria-label={typeof text === 'string' ? t(text) : undefined}
        className={cn(
          'flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[10px] shadow-sm transition-colors',
          variant === 'standard'
            ? 'border-mh-slate-750 bg-mh-slate-800 font-semibold text-mh-slate-300 hover:border-mh-gold-500/50 hover:bg-mh-slate-750 hover:text-mh-gold-300'
            : 'border-amber-500/40 bg-amber-500/10 font-bold text-amber-300 hover:bg-amber-500/20 hover:text-amber-200',
          className,
        )}
      >
        {variant === 'standard' ? <Plus size={11} className="text-mh-gold-400" /> : <Dices size={12} />}
        {!iconOnly && <span>{text}</span>}
      </button>
      {open && user && (
        <InkRollDialog ink={normInk(ink)} initialScope={points ?? 'all'} userId={user.id} onClose={() => setOpen(false)} />
      )}
    </>
  );
}

function InkRollDialog({ ink, initialScope, userId, onClose }: { ink: string; initialScope: Scope; userId: string; onClose: () => void }) {
  const t = useT();
  const profile = useAuthStore((s) => s.profile);
  const { data: visages = [], isLoading: loadingCards } = useAdminVisages({ isActive: true, showSpoilers: Boolean(profile?.show_spoilers) });
  const { data: rows = [], isLoading: loadingEffects } = useVisageBaseEffects();
  const { data: challenges = [] } = useHunterChallenges(userId);
  const { data: projects = [] } = useChallengeProjects(userId);
  const addRolls = useAddVisageRollChallenges();
  const createProject = useCreateProject();
  const addToProject = useAddChallengesToProject();

  const inkCfg = getInkConfig(ink);
  const [scope, setScope] = useState<Scope>(initialScope);
  const [goalKey, setGoalKey] = useState<string | null>(null);
  const [projectId, setProjectId] = useState('');
  const [newProjectName, setNewProjectName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [doneHref, setDoneHref] = useState<string>('/challenges?all=1');

  // Every in-game card of this ink, with what its Superior copy can roll
  const inkCards = useMemo(() => {
    return visages
      .filter((v) => v.status !== 'not_in_game' && v.ink_types.some((i) => normInk(i) === ink))
      .map((card) => ({ card, options: rollEffectOptions(superiorPoolId(card), rows) }))
      .sort((a, b) => b.card.points - a.card.points || a.card.name.localeCompare(b.card.name));
  }, [visages, rows, ink]);

  const pointsList = useMemo(() => [...new Set(inkCards.map((c) => c.card.points))].sort((a, b) => b - a), [inkCards]);
  const scopeCards = useMemo(
    () => inkCards.filter((c) => scope === 'all' || c.card.points === scope),
    [inkCards, scope],
  );

  const goals = useMemo(() => inkRollGoals(scopeCards.flatMap((c) => c.options.map((o) => o.effect))), [scopeCards]);
  const key = (g: { effects: string[] }) => g.effects.join('|');
  const goal = goals.find((g) => key(g) === goalKey) ?? goals[0] ?? null;

  const { included, skipped } = useMemo(() => {
    const inc: Array<{ card: DBVisage; option: RollEffectOption }> = [];
    const skip: DBVisage[] = [];
    for (const c of scopeCards) {
      const option = goal ? c.options.find((o) => o.effect === goal.effect) : undefined;
      if (option) inc.push({ card: c.card, option });
      else skip.push(c.card);
    }
    return { included: inc, skipped: skip };
  }, [scopeCards, goal]);

  const alreadyRolling = included.filter((c) => getVisageRollChallenge(challenges, c.card.id, ink)).length;
  const loading = loadingCards || loadingEffects;
  const scopeName = scope === 'all' ? `all ${inkCfg.name} cards` : `${scope}-point ${inkCfg.name} cards`;

  const confirm = async () => {
    if (!goal || included.length === 0 || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await addRolls.mutateAsync({
        userId,
        inkType: ink,
        effects: goal.effects,
        groupLabel: scope === 'all' ? `${inkCfg.name} · whole set` : `${inkCfg.name} · ${scope}-point cards`,
        cards: included.map(({ card }) => ({
          visageId: card.id,
          visageName: card.name,
          monsterId: card.monster_id ?? null,
          pieceImage: card.monster_icon ?? null,
        })),
      });
      let projectNote = '';
      let targetProjectId: string | null = null;
      if (projectId && res.challenges.length) {
        const project = projectId === NEW_PROJECT
          ? await createProject.mutateAsync({ userId, name: newProjectName.trim() || `${inkCfg.shortName} ${describeRollEffects(goal.effects, true)}`, sortOrder: projects.length })
          : projects.find((p) => p.id === projectId);
        if (project) {
          // The group is one item: its first card stands for it in the project
          await addToProject.mutateAsync({ project, challenges: res.challenges.slice(0, 1) });
          targetProjectId = project.id;
          projectNote = ` and put in “${project.name}”`;
        }
      }
      const params = new URLSearchParams();
      if (targetProjectId) params.set('project', targetProjectId);
      if (res.challenges[0]?.id) params.set('challenge', res.challenges[0].id);
      const qs = params.toString();
      setDoneHref(qs ? `/challenges?${qs}` : '/challenges?all=1');
      const total = res.added + res.updated;
      setDone(total
        ? `Added one challenge covering ${total} card${total === 1 ? '' : 's'}${res.updated ? ` (${res.updated} already being rolled moved into it)` : ''}${projectNote}. Finding the roll on any of them completes it.`
        : 'Nothing changed.');
    } catch (err) {
      setError(projectErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const chip = (on: boolean) => cn(
    'rounded-md border px-2 py-1 text-[11px] font-bold transition-colors disabled:opacity-50',
    on ? 'border-mh-gold-400 bg-mh-gold-500/20 text-white' : 'border-white/10 bg-black/30 text-sky-300 hover:border-white/30 hover:text-white',
  );

  return createPortal(
    <div className="fixed inset-0 z-[140] flex items-center justify-center p-4" onClick={(e) => e.stopPropagation()}>
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm" onClick={() => !busy && onClose()} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('Roll challenge for {name}', { name: inkCfg.name })}
        className="mho-panel-deep relative w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-4 p-5 text-white shadow-2xl"
      >
        <div className="flex items-start gap-3">
          <Dices size={22} className="mt-0.5 shrink-0 text-amber-300" />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-bold">{t('Ink set roll challenge ·')}{' '}{t(inkCfg.name)}</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {t('Hunt a new Superior copy of each card with the base effect you want. It shows as one challenge and is done when any of the cards rolls it.')}
            </p>
          </div>
          <button type="button" onClick={onClose} disabled={busy} className="text-[var(--text-secondary)] hover:text-white" title={t('Close')}>
            <X size={16} />
          </button>
        </div>

        {loading ? (
          <p className="flex items-center gap-2 text-xs text-sky-400"><Loader2 size={14} className="animate-spin" />{' '}{t('Loading cards…')}</p>
        ) : done ? (
          <div className="space-y-3">
            <p className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
              <Check size={14} className="mt-0.5 shrink-0" /> {t(done)}
            </p>
            <div className="flex gap-2">
              <a href={doneHref} className="btn-mho-panel flex-1 !py-2 !text-xs font-bold text-center">{t('Open Challenges')}</a>
              <button type="button" onClick={onClose} className="btn-mho-gold flex-1 !py-2 !text-xs font-bold">{t('Done')}</button>
            </div>
          </div>
        ) : (
          <>
            {/* Which cards */}
            <div className="space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-sky-400">{t('Cards')}</p>
              <div className="flex flex-wrap gap-1">
                <button type="button" className={chip(scope === 'all')} onClick={() => setScope('all')}>
                  {t('Whole set (')}{inkCards.length})
                </button>
                {pointsList.map((p) => (
                  <button key={p} type="button" className={chip(scope === p)} onClick={() => setScope(p)}>
                    {p}{t('-point (')}{inkCards.filter((c) => c.card.points === p).length})
                  </button>
                ))}
              </div>
            </div>

            {/* Which effect */}
            <div className="space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-sky-400">{t('Base effect wanted')}</p>
              {goals.length === 0 ? (
                <p className="text-xs text-sky-500">{t('These cards have no base effects to roll.')}</p>
              ) : (
                <div className="flex flex-wrap gap-1">
                  {goals.map((g) => (
                    <button key={key(g)} type="button" className={chip(goal ? key(goal) === key(g) : false)} onClick={() => setGoalKey(key(g))}>
                      {t(g.label)}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* The cards it will add */}
            {goal && (
              <div className="space-y-1.5 rounded-lg border border-white/10 bg-black/30 p-2.5">
                <p className="text-[11px] text-mh-slate-200">
                  <strong className="text-amber-300">{included.length}</strong>{' '}{t('of')}{' '}{t(scopeName)}: {t(describeRollEffects(goal.effects))}
                  {alreadyRolling > 0 && <span className="text-sky-400"> · {alreadyRolling}{' '}{t('already being rolled will move into this')}</span>}
                  <span className="block text-[10px] text-sky-400">{t('Shown as one challenge: it\'s done when you roll it on any of these cards.')}</span>
                </p>
                <ul className="max-h-48 space-y-0.5 overflow-y-auto">
                  {included.map(({ card, option }) => (
                    <li key={card.id} className="flex items-center gap-2 text-[11px]">
                      <VisageIcon visage={card} rarity="superior" className="h-6 w-6 shrink-0" />
                      <span className="truncate font-semibold text-mh-slate-200">{t(card.name)}</span>
                      <span className="text-[10px] text-mh-slate-500">{card.points}{' '}{t('pt')}</span>
                      <span className="ml-auto shrink-0 font-mono text-[10px] text-amber-300" title={t('Chance a new Superior copy rolls this')}>
                        {t(formatChance(inkRollChance(option.chance, goal.both)))}
                      </span>
                    </li>
                  ))}
                </ul>
                {skipped.length > 0 && (
                  <p className="text-[10px] text-mh-slate-500">
                    {t('Left out (can’t roll')}{' '}{t(goal.effect)}): {t(skipped.map((c) => c.name).join(', '))}
                  </p>
                )}
              </div>
            )}

            {/* Project */}
            <div className="space-y-1.5">
              <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-sky-400">
                <FolderKanban size={11} />{' '}{t('Project (optional)')}
              </p>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/40 px-2 py-1.5 text-xs text-white outline-none focus:border-[#FFD700]/70"
              >
                <option value="">{t('Just add to Challenges')}</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{t(p.name)}</option>)}
                <option value={NEW_PROJECT}>{t('+ New project…')}</option>
              </select>
              {projectId === NEW_PROJECT && (
                <input
                  type="text"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder={goal ? `${inkCfg.shortName} ${describeRollEffects(goal.effects, true)}` : t('New project name')}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/40 px-2 py-1.5 text-xs text-white placeholder-[var(--text-secondary)] outline-none focus:border-[#FFD700]/70"
                />
              )}
            </div>

            {error && <p className="rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1 text-[11px] text-red-200">{t(error)}</p>}

            <div className="flex gap-2">
              <button type="button" onClick={onClose} disabled={busy} className="btn-mho-panel flex-1 !py-2 !text-xs font-bold">{t('Cancel')}</button>
              <button
                type="button"
                onClick={confirm}
                disabled={!goal || included.length === 0 || busy}
                className="btn-mho-gold flex flex-1 items-center justify-center gap-1.5 !py-2 !text-xs font-bold disabled:opacity-50"
              >
                {busy && <Loader2 size={13} className="animate-spin" />}
                {t('Add')}{' '}{included.length}{' '}{t('roll challenge')}{included.length === 1 ? '' : 's'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
