// ─────────────────────────────────────────────────────────────
// "Add to Challenges" for the example build on the armour page: puts every
// piece of the set in Hunter's Challenges, as a new project, into one of the
// hunter's existing projects, or on its own.
// ─────────────────────────────────────────────────────────────
import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from '../../i18n/router';
import { ArrowRight, CheckCircle2, Loader2, Target, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import {
  useChallengeProjects,
  useCreateProjectFromBuild,
  projectErrorMessage,
  type BuildProjectResult,
} from '../../hooks/useChallengeProjects';
import { LAB_SLOTS, slotLabel, type LabPiece, type LabSlot } from './logic';
import type { LabPage } from './page-kit';
import { CopyChoice } from '../../components/challenges/CopyChoice';
import { useT } from '../../i18n/useT';

type Destination = 'new' | 'existing' | 'none';

export function AddSetToChallenges({ lab, className }: { lab: LabPage; className?: string }) {
  const t = useT();
  const navigate = useNavigate();
  const { data, store, myRarity, tracker } = lab;
  const userId = tracker.userId;
  const { data: projects = [] } = useChallengeProjects(userId);
  const save = useCreateProjectFromBuild();

  const pieces = useMemo(() => {
    if (!data) return [] as { slot: LabSlot; piece: LabPiece }[];
    return LAB_SLOTS.flatMap(({ id }) => {
      const p = store.build[id] ? data.piecesById.get(store.build[id]!.pieceId) : undefined;
      return p ? [{ slot: id, piece: p }] : [];
    });
  }, [data, store.build]);
  const empty = pieces.length === 0;
  const minR = pieces.length ? Math.min(...pieces.map((p) => p.piece.rarity || 1)) : 1;
  const maxR = pieces.length ? Math.max(...pieces.map((p) => p.piece.maxRarity)) : 1;

  const [open, setOpen] = useState(false);
  const [dest, setDest] = useState<Destination>('new');
  const [name, setName] = useState('');
  const [projectId, setProjectId] = useState('');
  const [target, setTarget] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(BuildProjectResult & { label: string }) | null>(null);
  // Pieces already tracked that should get a new copy instead of using the existing one
  const [another, setAnother] = useState<Partial<Record<LabSlot, boolean>>>({});

  const defaultName = () => {
    const sets = [...new Set(pieces.map((p) => p.piece.setName))];
    return sets.length === 1 ? `${sets[0]} set` : 'Armour set';
  };

  const openDialog = () => {
    if (!userId) { tracker.requireLogin(); return; }
    setName(defaultName());
    setTarget(Math.min(maxR, Math.max(minR, myRarity)));
    setDest('new');
    setProjectId(projects.find((p) => p.is_focus)?.id ?? projects[0]?.id ?? '');
    setError(null);
    setResult(null);
    setAnother({});
    setOpen(true);
  };

  const submit = async () => {
    if (!userId || empty) return;
    if (dest === 'existing' && !projectId) { setError('Pick a project.'); return; }
    setError(null);
    try {
      const res = await save.mutateAsync({
        userId,
        name: name.trim() || defaultName(),
        projectId: dest === 'existing' ? projectId : null,
        mode: dest === 'existing' ? 'append' : dest === 'none' ? 'none' : 'sync',
        armour: Object.fromEntries(pieces.map((p) => [p.slot, p.piece.id])),
        visages: [],
        newCopies: another,
        weaponTarget: 1,
        armourTarget: target,
        visageTarget: 1,
      });
      const label = dest === 'none'
        ? 'Your Challenges'
        : dest === 'existing'
          ? `“${projects.find((p) => p.id === projectId)?.name ?? 'your project'}”`
          : `“${name.trim() || defaultName()}”`;
      setResult({ ...res, label });
    } catch (err) {
      setError(projectErrorMessage(err));
    }
  };

  const tracked = (pieceId: string) => tracker.isTracked(pieceId);

  return (
    <>
      <button
        type="button"
        disabled={empty}
        onClick={openDialog}
        title={t('Put every piece of this set in your Hunter\'s Challenges, or in a project')}
        className={cn('border-sky-500/60 bg-sky-500/10 text-sky-200 hover:bg-sky-500/25', className)}
      >
        <Target size={13} />{' '}{t('Add set to Challenges')}
      </button>

      {open && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onMouseDown={(e) => { if (e.target === e.currentTarget && !save.isPending) setOpen(false); }}
        >
          <div className="mho-panel flex max-h-[92vh] w-full max-w-md flex-col gap-3 p-4 text-white shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-base font-bold uppercase tracking-wide">
                <span className="text-xs text-[#FFD700]">❖</span>{' '}{t('Add Set to Challenges')}
              </h2>
              <button type="button" onClick={() => setOpen(false)} className="text-mh-slate-400 hover:text-white" title={t('Close')}>
                <X size={18} />
              </button>
            </div>

            {result ? (
              <div className="space-y-3">
                <div className="flex items-start gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-200">
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-400" />
                  <div>
                    <p className="font-bold">{t('The set is in')}{' '}{t(result.label)}.</p>
                    <p className="mt-1 text-xs text-emerald-300/90">
                      {result.added}{' '}{t('new piece')}{result.added === 1 ? '' : 's'}{' '}{t('added')}
                      {result.alreadyTracked > 0 && t(', {alreadyTracked} already in your challenges', { alreadyTracked: result.alreadyTracked })}
                      {result.alreadyDone > 0 && t(' · {alreadyDone} already at R{target}', { alreadyDone: result.alreadyDone, target })}.
                    </p>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setOpen(false)} className="btn-mho-panel !px-3 !py-1.5 !text-sm">{t('Close')}</button>
                  <button
                    type="button"
                    onClick={() => navigate(result.projectId ? `/challenges?project=${encodeURIComponent(result.projectId)}` : '/challenges?all=1')}
                    className="btn-mho-gold !px-3 !py-1.5 !text-sm"
                  >
                    {result.projectId ? t('Open project') : t('Open Challenges')} <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Where to */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">{t('Add to')}</span>
                  <div className="grid grid-cols-3 gap-1.5" role="radiogroup">
                    {([
                      { id: 'new', label: 'New Project' },
                      { id: 'existing', label: 'A Project', disabled: projects.length === 0 },
                      { id: 'none', label: 'Just Challenges' },
                    ] as { id: Destination; label: string; disabled?: boolean }[]).map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        role="radio"
                        aria-checked={dest === o.id}
                        disabled={o.disabled}
                        onClick={() => setDest(o.id)}
                        title={o.disabled ? t('You have no projects yet') : undefined}
                        className={cn(
                          'rounded-lg border px-2 py-1.5 text-xs font-bold transition-colors disabled:opacity-40',
                          dest === o.id ? 'border-[#FFD700] bg-[#FFD700]/15 text-white' : 'border-white/15 bg-black/30 text-mh-slate-300 hover:text-white',
                        )}
                      >
                        {t(o.label)}
                      </button>
                    ))}
                  </div>
                </div>

                {dest === 'new' && (
                  <label className="block space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">{t('Project name')}</span>
                    <input
                      type="text"
                      value={name}
                      maxLength={60}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-1.5 text-sm text-white focus:border-[#FFD700] focus:outline-none"
                    />
                  </label>
                )}
                {dest === 'existing' && (
                  <label className="block space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">{t('Project')}</span>
                    <select
                      value={projectId}
                      onChange={(e) => setProjectId(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-black/60 px-2 py-1.5 text-sm text-white"
                    >
                      {projects.map((p) => <option key={p.id} value={p.id}>{p.is_focus ? '★ ' : ''}{t(p.name)}</option>)}
                    </select>
                    <span className="block text-[10px] text-mh-slate-500">{t('The pieces are added; everything already in the project stays.')}</span>
                  </label>
                )}

                <label className="block space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">{t('Done at')}</span>
                  <select
                    value={target}
                    onChange={(e) => setTarget(Number(e.target.value))}
                    className="w-full rounded-lg border border-white/15 bg-black/60 px-2 py-1.5 text-sm text-white"
                  >
                    {Array.from({ length: maxR - minR + 1 }, (_, i) => minR + i).map((r) => (
                      <option key={r} value={r}>{t('Rarity')}{' '}{r}{r === myRarity ? t(' (your rarity)') : ''}</option>
                    ))}
                  </select>
                  <span className="block text-[10px] text-mh-slate-500">{t('Pieces that can\'t reach it stop at their highest rarity.')}</span>
                </label>

                <div className="max-h-48 divide-y divide-white/5 overflow-y-auto rounded-lg border border-white/10 bg-black/30">
                  {pieces.some((p) => tracked(p.piece.id)) && (
                    <p className="px-3 py-1.5 text-[10px] text-mh-slate-400">
                      {t('You already track some of these.')}{' '}<b className="text-mh-slate-200">{t('Same one')}</b>{' '}{t('shares their progress;')}
                      {' '}<b className="text-mh-slate-200">{t('Another')}</b>{' '}{t('starts a separate copy.')}
                    </p>
                  )}
                  {pieces.map(({ slot, piece }) => (
                    <div key={slot} className="flex items-center gap-2 px-3 py-1.5 text-xs">
                      {piece.image && <img src={piece.image} alt="" className="h-6 w-6 shrink-0 object-contain" loading="lazy" />}
                      <span className="w-14 shrink-0 text-[10px] font-bold uppercase tracking-wider text-mh-slate-500">{t(slotLabel(slot))}</span>
                      <span className="min-w-0 flex-1 truncate text-mh-slate-200">{t(piece.setName)}</span>
                      {tracked(piece.id) ? (
                        <CopyChoice another={Boolean(another[slot])} onChange={(v) => setAnother((a) => ({ ...a, [slot]: v }))} />
                      ) : (
                        <span className="text-[10px] text-emerald-300">{t('New')}</span>
                      )}
                    </div>
                  ))}
                </div>

                {error && <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">{t(error)}</p>}

                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setOpen(false)} className="btn-mho-panel !px-3 !py-1.5 !text-sm">{t('Cancel')}</button>
                  <button
                    type="button"
                    onClick={submit}
                    disabled={empty || save.isPending}
                    className="btn-mho-gold !px-3 !py-1.5 !text-sm disabled:opacity-50"
                  >
                    {save.isPending ? <Loader2 size={14} className="animate-spin" /> : <Target size={14} />}
                    {dest === 'new' ? t('Create project') : dest === 'existing' ? t('Add to project') : t('Add to Challenges')}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
