// ─────────────────────────────────────────────────────────────
// AddBuildToChallengesButton — turn the planner build into a challenge project:
// the weapon, armour, adventurer, buddy and visage cards go into the hunter's
// challenges under one project named after the build. Items they already have
// (earlier challenges or their collections) are added as completed.
// ─────────────────────────────────────────────────────────────
import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from '../../i18n/router';
import { Target, X, Loader2, CheckCircle2, ArrowRight } from 'lucide-react';
import { useBuildPlannerStore, type VisageSlot } from '../../store/buildPlannerStore';
import { useAuthStore } from '../../store/authStore';
import { useHunterChallenges } from '../../hooks/useHunterChallenges';
import {
  useChallengeProjects,
  useCreateProjectFromBuild,
  projectErrorMessage,
  type BuildProjectResult,
  type ProjectSlot,
} from '../../hooks/useChallengeProjects';
import LoginModal from '../auth/LoginModal';
import { useT } from '../../i18n/useT';
import { msg } from '../../i18n/translate';

const ARMOUR_SLOTS = ['helm', 'chest', 'gloves', 'waist', 'greaves'] as const;
// Only the Core is a specific card. Slots 2–5 are any card of an ink and points,
// so they are not added as card challenges (roll them from a Visage Set instead).
const VISAGE_SLOTS: { slot: VisageSlot; key: ProjectSlot }[] = [
  { slot: 'core', key: 'core_visage' },
];
const VISAGE_TARGETS = [
  { value: 1, label: msg('Fine (own the card)') },
  { value: 2, label: msg('Rare') },
  { value: 3, label: msg('Epic') },
  { value: 4, label: msg('Superior') },
];

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

export function AddBuildToChallengesButton() {
  const tx = useT();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const store = useBuildPlannerStore();
  const { data: challenges = [] } = useHunterChallenges(user?.id);
  const { data: projects = [] } = useChallengeProjects(user?.id);
  const createProject = useCreateProjectFromBuild();

  const [open, setOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [name, setName] = useState('');
  const [weaponTarget, setWeaponTarget] = useState(16);
  const [armourTarget, setArmourTarget] = useState(16);
  const [visageTarget, setVisageTarget] = useState(1);
  const [result, setResult] = useState<BuildProjectResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const existingProject = store.buildId ? projects.find((p) => p.build_id === store.buildId) : undefined;

  // Where the build goes: its own project (kept in step with the build), a new one,
  // into another project (added alongside what's there), or just the challenges list
  type Destination = 'this' | 'new' | 'existing' | 'none';
  const [dest, setDest] = useState<Destination>('new');
  const [otherProjectId, setOtherProjectId] = useState('');
  const otherProjects = projects.filter((p) => p.id !== existingProject?.id);

  const armour = ARMOUR_SLOTS.map((s) => [s, store[s]] as const).filter(([, p]) => p);
  const visages = VISAGE_SLOTS.flatMap(({ slot, key }) => {
    const v = slot === 'core' ? store.coreVisage : null;
    if (!v) return [];
    const ink = store.selectedInkTypes[String(slot)] || v.ink_types?.[0] || null;
    return [{ slot: key, visage: v, ink }];
  });

  const weaponMin = Math.max(1, store.weapon?.rarity ?? 1);
  const weaponMax = Math.max(weaponMin, store.weapon?.max_rarity ?? 16);
  const armourMin = Math.max(1, ...armour.map(([, p]) => p!.rarity ?? 1));
  const armourMax = 16;

  /** What the build holds, and whether each item is already in the hunter's challenges */
  const lines = useMemo(() => {
    const tracked = (pred: (c: (typeof challenges)[number]) => boolean) => challenges.some((c) => pred(c) && c.status !== 'abandoned');
    // Weapon / armour already in this build's own project (kept when updating it)
    const linkedIds = new Set(existingProject?.items.map((i) => i.challenge_id) ?? []);
    const inProject = (pred: (c: (typeof challenges)[number]) => boolean) => challenges.some((c) => pred(c) && linkedIds.has(c.id));
    const out: { label: string; name: string; tracked: boolean; slot?: ProjectSlot; inProject?: boolean }[] = [];
    if (store.weapon) {
      const isW = (c: (typeof challenges)[number]) => c.weapon_id === store.weapon!.id;
      out.push({ label: 'Weapon', name: store.weapon.name, tracked: tracked(isW), slot: 'weapon', inProject: inProject(isW) });
    }
    for (const [slot, p] of armour) {
      const isP = (c: (typeof challenges)[number]) => c.armour_piece_id === p!.id;
      out.push({ label: slot[0].toUpperCase() + slot.slice(1), name: `${p!.set_name ?? p!.monster_name ?? ''} ${p!.set_variant ?? ''} ${slot}`.trim(), tracked: tracked(isP), slot, inProject: inProject(isP) });
    }
    if (store.adventurer && !store.adventurer.is_default) {
      out.push({ label: 'Adventurer', name: store.adventurer.name, tracked: tracked((c) => c.adventurer_id === store.adventurer!.id) });
    }
    if (store.buddy) out.push({ label: 'Buddy', name: store.buddy.name, tracked: tracked((c) => c.buddy_id === store.buddy!.id) });
    for (const v of visages) {
      out.push({
        label: v.slot === 'core_visage' ? 'Core Visage' : 'Visage',
        name: `${v.visage.name}${v.ink ? ` (${v.ink})` : ''}`,
        tracked: tracked((c) => c.visage_id === v.visage.id && (c.ink_type ?? '') === (v.ink ?? '').toLowerCase()),
      });
    }
    return out;
  }, [store, armour, visages, challenges, existingProject]);

  const openDialog = () => {
    if (!user) {
      setLoginOpen(true);
      return;
    }
    setName(existingProject?.name ?? (store.title.trim() || 'My build'));
    setWeaponTarget(Math.min(weaponMax, existingProject?.weapon_target_rarity ?? weaponMax));
    setArmourTarget(Math.min(armourMax, existingProject?.armour_target_rarity ?? armourMax));
    setResult(null);
    setError(null);
    setDest(existingProject ? 'this' : 'new');
    setOtherProjectId(otherProjects.find((p) => p.is_focus)?.id ?? otherProjects[0]?.id ?? '');
    setOpen(true);
  };

  const submit = async () => {
    if (!user) return;
    if (dest === 'existing' && !otherProjectId) { setError('Pick a project.'); return; }
    setError(null);
    try {
      const res = await createProject.mutateAsync({
        userId: user.id,
        name: name.trim() || 'My build',
        // Only the build's own project is linked to the build (and kept in step with it)
        // (a second project made from the same build isn't linked, so "Update" keeps finding the first)
        buildId: dest === 'this' || (dest === 'new' && !existingProject) ? store.buildId : null,
        projectId: dest === 'this' ? existingProject?.id ?? null : dest === 'existing' ? otherProjectId : null,
        mode: dest === 'existing' ? 'append' : dest === 'none' ? 'none' : 'sync',
        weaponId: store.weapon?.id ?? null,
        armour: Object.fromEntries(armour.map(([s, p]) => [s, p!.id])),
        // The default (Fated) adventurer is always available, so it is not a challenge
        adventurerId: store.adventurer && !store.adventurer.is_default ? store.adventurer.id : null,
        buddyId: store.buddy?.id ?? null,
        visages: visages.map((v) => ({ slot: v.slot, visageId: v.visage.id, inkType: v.ink })),
        weaponTarget,
        armourTarget,
        visageTarget,
        // A build always gets its own copy of its weapon and armour (each starts not crafted;
        // a piece the hunter already has can be set to its level on the Challenges page)
        newCopies: Object.fromEntries(
          [store.weapon ? 'weapon' : null, ...armour.map(([slot]) => slot)].filter(Boolean).map((slot) => [slot as ProjectSlot, true]),
        ),
      });
      setResult(res);
    } catch (err) {
      console.error('Add build to challenges failed', err);
      setError(projectErrorMessage(err));
    }
  };

  const empty = lines.length === 0;

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        className="btn-mho-panel whitespace-nowrap !text-xs sm:!text-sm !py-1.5 !px-2.5 sm:!px-3"
        data-tip={existingProject ? `Update the "${existingProject.name}" challenge project` : 'Add the whole build to your challenges as a project'}
        data-tip-label={existingProject ? 'Update Challenges' : 'Add to Challenges'}
        aria-label={existingProject ? tx('Update Challenges') : tx('Add to Challenges')}
      >
        <Target size={14} />
        <span className="fit-label-minor">{existingProject ? tx('Update Challenges') : tx('Add to Challenges')}</span>
      </button>

      {open && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
        >
          <div className="mho-panel w-full max-w-lg max-h-[92vh] flex flex-col gap-3 p-4 shadow-2xl text-white">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold uppercase tracking-wide flex items-center gap-2">
                <span className="text-[#FFD700] text-xs">❖</span>
                {dest === 'this' && !result ? tx('Update Challenge Project') : tx('Add Build to Challenges')}
              </h2>
              <button type="button" onClick={() => setOpen(false)} className="text-mh-slate-400 hover:text-white cursor-pointer" title={tx('Close')}>
                <X size={18} />
              </button>
            </div>

            {result ? (
              <div className="space-y-3">
                <div className="flex items-start gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-200">
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-400" />
                  <div>
                    <p className="font-bold">
                      {dest === 'none'
                        ? tx('The build is in your challenges.')
                        : dest === 'existing'
                          ? tx('The build is in “{value}”.', { value: projects.find((p) => p.id === otherProjectId)?.name ?? 'your project' })
                          : tx('“{value}” is in your challenges.', { value: name.trim() || 'My build' })}
                    </p>
                    <p className="text-xs text-emerald-300/90 mt-1">
                      {result.added}{' '}{tx('new item')}{result.added === 1 ? '' : 's'}{' '}{tx('added')}
                      {result.alreadyTracked > 0 && tx(', {alreadyTracked} already in your challenges', { alreadyTracked: result.alreadyTracked })}
                      {result.alreadyDone > 0 && tx(' · {alreadyDone} already done', { alreadyDone: result.alreadyDone })}.
                    </p>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setOpen(false)} className="btn-mho-panel !text-sm !py-1.5 !px-3">{tx('Close')}</button>
                  <button
                    type="button"
                    onClick={() => navigate(result.projectId ? `/challenges?project=${encodeURIComponent(result.projectId)}` : '/challenges')}
                    className="btn-mho-gold !text-sm !py-1.5 !px-3"
                  >
                    {result.projectId ? tx('Open project') : tx('Open Challenges')} <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            ) : (
              <>
                <p className="text-xs text-mh-slate-400 leading-relaxed">
                  {tx('Everything in this build becomes a challenge. Items you already have — from earlier challenges or your weapon, adventurer, buddy and visage collections — are added as done.')}
                </p>

                {/* Where to */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">{tx('Add to')}</span>
                  <div className={`grid gap-1.5 ${existingProject ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`} role="radiogroup">
                    {([
                      ...(existingProject ? [{ id: 'this' as const, label: 'This Build’s Project', title: `Update “${existingProject.name}” to match the build` }] : []),
                      { id: 'new' as const, label: 'New Project', title: 'Make a new project for this build' },
                      { id: 'existing' as const, label: 'A Project', title: 'Add the build to one of your projects; what’s already in it stays', disabled: otherProjects.length === 0 },
                      { id: 'none' as const, label: 'Just Challenges', title: 'Add the items to your challenges without a project' },
                    ]).map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        role="radio"
                        aria-checked={dest === o.id}
                        disabled={'disabled' in o && o.disabled}
                        onClick={() => setDest(o.id)}
                        title={'disabled' in o && o.disabled ? tx('You have no other projects yet') : tx(o.title)}
                        className={`rounded-lg border px-2 py-1.5 text-xs font-bold transition-colors disabled:opacity-40 ${
                          dest === o.id ? 'border-[#FFD700] bg-[#FFD700]/15 text-white' : 'border-white/15 bg-black/30 text-mh-slate-300 hover:text-white'
                        }`}
                      >
                        {tx(o.label)}
                      </button>
                    ))}
                  </div>
                  {dest === 'existing' && (
                    <>
                      <select
                        value={otherProjectId}
                        onChange={(e) => setOtherProjectId(e.target.value)}
                        className="w-full rounded-lg border border-white/15 bg-black/60 px-2 py-1.5 text-sm text-white"
                      >
                        {otherProjects.map((p) => <option key={p.id} value={p.id}>{p.is_focus ? '★ ' : ''}{tx(p.name)}</option>)}
                      </select>
                      <span className="block text-[10px] text-mh-slate-500">{tx('The build\'s items are added; everything already in the project stays.')}</span>
                    </>
                  )}
                </div>

                <label className={`block space-y-1 ${dest === 'this' || dest === 'new' ? '' : 'hidden'}`}>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">{tx('Project name')}</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-1.5 text-sm text-white focus:border-[#FFD700] focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {store.weapon && (
                    <label className="block space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">{tx('Weapon done at')}</span>
                      <select
                        value={weaponTarget}
                        onChange={(e) => setWeaponTarget(Number(e.target.value))}
                        className="w-full rounded-lg border border-white/15 bg-black/60 px-2 py-1.5 text-sm text-white"
                      >
                        {range(weaponMin, weaponMax).map((r) => <option key={r} value={r}>{tx('Rarity')}{' '}{r}</option>)}
                      </select>
                    </label>
                  )}
                  {armour.length > 0 && (
                    <label className="block space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">{tx('Armour done at')}</span>
                      <select
                        value={armourTarget}
                        onChange={(e) => setArmourTarget(Number(e.target.value))}
                        className="w-full rounded-lg border border-white/15 bg-black/60 px-2 py-1.5 text-sm text-white"
                      >
                        {range(armourMin, armourMax).map((r) => <option key={r} value={r}>{tx('Rarity')}{' '}{r}</option>)}
                      </select>
                    </label>
                  )}
                  {visages.length > 0 && (
                    <label className="block space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">{tx('Visage cards done at')}</span>
                      <select
                        value={visageTarget}
                        onChange={(e) => setVisageTarget(Number(e.target.value))}
                        className="w-full rounded-lg border border-white/15 bg-black/60 px-2 py-1.5 text-sm text-white"
                      >
                        {VISAGE_TARGETS.map((t) => <option key={t.value} value={t.value}>{tx(t.label)}</option>)}
                      </select>
                    </label>
                  )}
                </div>
                <p className="text-[10px] text-mh-slate-500 -mt-1">
                  {tx('Armour pieces that can\'t reach the chosen rarity stop at their highest. You can change each item\'s target later on the Challenges page.')}
                </p>

                <div className="rounded-lg border border-white/10 bg-black/30 max-h-56 overflow-y-auto divide-y divide-white/5">
                  {empty ? (
                    <p className="p-3 text-xs text-mh-slate-400">{tx('This build has nothing to track yet — pick a weapon, armour, buddy or visage cards first.')}</p>
                  ) : lines.map((l, i) => (
                    <div key={i} className="flex items-center gap-2 px-3 py-1.5 text-xs">
                      <span className="w-20 shrink-0 text-[10px] font-bold uppercase tracking-wider text-mh-slate-500">{tx(l.label)}</span>
                      <span className="flex-1 min-w-0 truncate text-mh-slate-200">{tx(l.name)}</span>
                      {l.slot && l.inProject && dest === 'this' ? (
                        <span className="text-sky-300 text-[10px]">{tx('In this project')}</span>
                      ) : l.slot && l.tracked ? (
                        <span className="text-amber-300 text-[10px]" title={tx('You already track one; the build gets its own copy, tracked separately')}>{tx('New copy')}</span>
                      ) : (
                        <span className={l.tracked ? 'text-sky-300 text-[10px]' : 'text-emerald-300 text-[10px]'}>
                          {l.tracked ? tx('Already tracked') : 'New'}
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                {error && <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">{tx(error)}</p>}

                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setOpen(false)} className="btn-mho-panel !text-sm !py-1.5 !px-3">{tx('Cancel')}</button>
                  <button
                    type="button"
                    onClick={submit}
                    disabled={empty || createProject.isPending}
                    className="btn-mho-gold !text-sm !py-1.5 !px-3 disabled:opacity-50"
                  >
                    {createProject.isPending ? <Loader2 size={14} className="animate-spin" /> : <Target size={14} />}
                    {dest === 'this' ? tx('Update project') : dest === 'new' ? tx('Create project') : dest === 'existing' ? tx('Add to project') : tx('Add to Challenges')}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>,
        document.body,
      )}
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </>
  );
}
