// ─────────────────────────────────────────────────────────────
// VisageTargetPicker — Compact Target Adventurer + Element selector
// for Visage Sets (used in VisageSetBuilder and ShareVisageSetModal).
// ─────────────────────────────────────────────────────────────
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Sparkles, User, UserX, X } from 'lucide-react';
import { usePublicAdventurers } from '../../hooks/useAdminAdventurers';
import { useUserAdventurerCollection } from '../../hooks/useUserAdventurerCollection';
import { useAuthStore } from '../../store/authStore';
import { resolveAdventurerMedia, type DBAdventurer } from '../../data/schemas/adventurer';
import { VISAGE_TARGET_ELEMENTS, normalizeTargetElement } from '../../lib/visageBuild';
import ElementIcon, { ELEMENT_LABELS } from '../ElementIcon';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

const RARITY_SORT: Record<string, number> = { superior: 0, epic: 1, rare: 2 };

interface Props {
  adventurerId: string | null;
  element: string | null;
  onChangeAdventurer: (adventurerId: string | null, suggestedElement?: string | null) => void;
  onChangeElement: (element: string | null) => void;
  disabled?: boolean;
  compact?: boolean;
  /** Horizontal alignment of the dropdown menus relative to their trigger buttons */
  align?: 'left' | 'right';
}

export default function VisageTargetPicker({
  adventurerId,
  element,
  onChangeAdventurer,
  onChangeElement,
  disabled = false,
  compact = false,
  align = 'left',
}: Props) {
  const t = useT();
  const showSpoilers = useAuthStore((s) => Boolean(s.profile?.show_spoilers));
  const gender = useAuthStore((s) => s.profile?.equipment_gender ?? 'male');
  const { data: adventurers = [] } = usePublicAdventurers({ showSpoilers });
  const { isRecruited } = useUserAdventurerCollection();

  const [openMenu, setOpenMenu] = useState<'adventurer' | 'element' | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenu) return;
    const handleDown = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    window.addEventListener('mousedown', handleDown);
    window.addEventListener('touchstart', handleDown);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleDown);
      window.removeEventListener('touchstart', handleDown);
      window.removeEventListener('keydown', handleKey);
    };
  }, [openMenu]);

  const resolvedAdventurers = useMemo(
    () =>
      adventurers
        .filter((a) => a.status !== 'not_in_game')
        .map((a) => resolveAdventurerMedia(a, gender) ?? a),
    [adventurers, gender],
  );

  const groups = useMemo(() => {
    const sortFn = (a: DBAdventurer, b: DBAdventurer) =>
      Number(b.is_default) - Number(a.is_default) ||
      (RARITY_SORT[a.rarity ?? ''] ?? 3) - (RARITY_SORT[b.rarity ?? ''] ?? 3) ||
      a.name.localeCompare(b.name);
    return {
      owned: resolvedAdventurers.filter((a) => isRecruited(a)).sort(sortFn),
      notOwned: resolvedAdventurers.filter((a) => !isRecruited(a)).sort(sortFn),
    };
  }, [resolvedAdventurers, isRecruited]);

  const selectedAdv = useMemo(
    () => resolvedAdventurers.find((a) => a.id === adventurerId) ?? null,
    [resolvedAdventurers, adventurerId],
  );
  const normElem = normalizeTargetElement(element);

  const handlePickAdventurer = (adv: DBAdventurer | null) => {
    if (!adv) {
      onChangeAdventurer(null);
      setOpenMenu(null);
      return;
    }
    const suggested = !adv.is_default ? normalizeTargetElement(adv.element_specialization) : undefined;
    onChangeAdventurer(adv.id, suggested);
    setOpenMenu(null);
  };

  return (
    <div ref={rootRef} className="flex items-center gap-1.5 shrink-0">
      {/* ── Target Adventurer Picker ── */}
      <div className="relative">
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpenMenu((m) => (m === 'adventurer' ? null : 'adventurer'))}
          title={
            selectedAdv
              ? t('Target Adventurer: {name}', { name: selectedAdv.name })
              : t('Optional: pick a target Adventurer for this set')
          }
          className={cn(
            'flex items-center gap-1.5 rounded-lg border transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
            compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs',
            openMenu === 'adventurer'
              ? 'border-amber-400/80 bg-mh-slate-800 text-white'
              : selectedAdv
                ? 'border-amber-500/50 bg-amber-500/10 text-amber-100 hover:border-amber-400'
                : 'border-[var(--border-subtle)] bg-black/30 text-mh-slate-300 hover:border-white/30 hover:text-white',
          )}
        >
          {selectedAdv ? (
            <div className="w-5 h-5 rounded overflow-hidden bg-mh-slate-950 border border-amber-500/40 flex items-center justify-center shrink-0">
              {selectedAdv.image ? (
                <img src={selectedAdv.image} alt={t(selectedAdv.name)} className="w-full h-full object-cover" />
              ) : (
                <User size={11} className="text-amber-300" />
              )}
            </div>
          ) : (
            <User size={13} className="text-mh-slate-400 shrink-0" />
          )}
          <span className="truncate max-w-[90px] font-semibold">
            {selectedAdv ? t(selectedAdv.name) : 'Adventurer'}
          </span>
          <ChevronDown
            size={11}
            className={cn('text-mh-slate-400 transition-transform shrink-0', openMenu === 'adventurer' && 'rotate-180')}
          />
        </button>

        {openMenu === 'adventurer' && (
          <div
            className={cn(
              'absolute top-full mt-1.5 z-[120] w-72 sm:w-80 max-w-[calc(100vw-2rem)] bg-mh-slate-900/95 border border-white/15 rounded-2xl shadow-2xl p-3 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150 space-y-2.5',
              align === 'right' ? 'right-0' : 'left-0',
            )}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-2 text-xs font-bold text-mh-slate-300">
              <span>{t('Target Adventurer')}</span>
              {selectedAdv && (
                <button
                  type="button"
                  onClick={() => handlePickAdventurer(null)}
                  className="text-[10px] text-rose-300 hover:text-rose-200 flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-rose-500/10 cursor-pointer"
                >
                  <X size={10} />
                  <span>{t('Clear')}</span>
                </button>
              )}
            </div>

            <div className="max-h-60 overflow-y-auto space-y-2.5 pr-1">
              <button
                type="button"
                onClick={() => handlePickAdventurer(null)}
                className={cn(
                  'w-full flex items-center gap-2 p-1.5 rounded-xl border transition-all text-left cursor-pointer',
                  !selectedAdv
                    ? 'border-amber-400/70 bg-amber-500/15 text-amber-200'
                    : 'border-white/10 bg-white/5 hover:bg-white/10 text-mh-slate-300',
                )}
              >
                <div className="w-7 h-7 rounded-lg border border-white/15 bg-black/40 flex items-center justify-center shrink-0">
                  <UserX size={14} className="text-mh-slate-400" />
                </div>
                <span className="text-xs font-bold flex-1">{t('Any / None')}</span>
                {!selectedAdv && <Check size={13} className="text-amber-400 shrink-0" />}
              </button>

              {groups.owned.length > 0 && (
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-mh-slate-400 uppercase tracking-wider block px-1">
                    {t('Owned Characters')}
                  </span>
                  <div className="grid grid-cols-5 gap-1.5">
                    {groups.owned.map((adv) => {
                      const active = adventurerId === adv.id;
                      return (
                        <button
                          key={adv.id}
                          type="button"
                          onClick={() => handlePickAdventurer(adv)}
                          title={`${adv.name}${adv.element_specialization ? ` · ${ELEMENT_LABELS[adv.element_specialization.toLowerCase()] ?? adv.element_specialization}` : ''}`}
                          className={cn(
                            'relative p-1 rounded-xl border transition-all flex flex-col items-center cursor-pointer',
                            active
                              ? 'border-amber-400 bg-amber-500/20 ring-2 ring-amber-400/40'
                              : 'border-white/10 bg-black/40 hover:bg-white/10 hover:border-white/25',
                          )}
                        >
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-mh-slate-950 border border-white/10 flex items-center justify-center">
                            {adv.image ? (
                              <img src={adv.image} alt={t(adv.name)} className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-[10px] font-bold text-mh-slate-400">{t(adv.name.slice(0, 3))}</span>
                            )}
                          </div>
                          {active && (
                            <span className="absolute -top-1 -right-1 bg-amber-400 text-black rounded-full p-0.5 shadow">
                              <Check size={8} strokeWidth={3} />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {groups.notOwned.length > 0 && (
                <div className="space-y-1 pt-1 border-t border-white/10">
                  <span className="text-[10px] font-bold text-mh-slate-500 uppercase tracking-wider block px-1">
                    {t('Other Characters')}
                  </span>
                  <div className="grid grid-cols-5 gap-1.5">
                    {groups.notOwned.map((adv) => {
                      const active = adventurerId === adv.id;
                      return (
                        <button
                          key={adv.id}
                          type="button"
                          onClick={() => handlePickAdventurer(adv)}
                          title={`${adv.name}${adv.element_specialization ? ` · ${ELEMENT_LABELS[adv.element_specialization.toLowerCase()] ?? adv.element_specialization}` : ''}`}
                          className={cn(
                            'relative p-1 rounded-xl border transition-all flex flex-col items-center opacity-75 hover:opacity-100 cursor-pointer',
                            active
                              ? 'border-amber-400 bg-amber-500/20 ring-2 ring-amber-400/40 opacity-100'
                              : 'border-white/10 bg-black/40 hover:bg-white/10 hover:border-white/25',
                          )}
                        >
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-mh-slate-950 border border-white/10 flex items-center justify-center">
                            {adv.image ? (
                              <img src={adv.image} alt={t(adv.name)} className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-[10px] font-bold text-mh-slate-400">{t(adv.name.slice(0, 3))}</span>
                            )}
                          </div>
                          {active && (
                            <span className="absolute -top-1 -right-1 bg-amber-400 text-black rounded-full p-0.5 shadow">
                              <Check size={8} strokeWidth={3} />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Target Element Picker ── */}
      <div className="relative">
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpenMenu((m) => (m === 'element' ? null : 'element'))}
          title={
            normElem
              ? t('Target Element: {value}', { value: ELEMENT_LABELS[normElem] ?? normElem })
              : t('Optional: pick a target Element for this set')
          }
          className={cn(
            'flex items-center gap-1.5 rounded-lg border transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
            compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs',
            openMenu === 'element'
              ? 'border-amber-400/80 bg-mh-slate-800 text-white'
              : normElem
                ? 'border-amber-500/50 bg-amber-500/10 text-amber-100 hover:border-amber-400'
                : 'border-[var(--border-subtle)] bg-black/30 text-mh-slate-300 hover:border-white/30 hover:text-white',
          )}
        >
          {normElem ? (
            <ElementIcon element={normElem} size={16} />
          ) : (
            <Sparkles size={13} className="text-mh-slate-400 shrink-0" />
          )}
          <span className="font-semibold whitespace-nowrap">
            {normElem ? (t(ELEMENT_LABELS[normElem] ?? normElem)) : 'Element'}
          </span>
          <ChevronDown
            size={11}
            className={cn('text-mh-slate-400 transition-transform shrink-0', openMenu === 'element' && 'rotate-180')}
          />
        </button>

        {openMenu === 'element' && (
          <div
            className={cn(
              'absolute top-full mt-1.5 z-[120] w-48 max-w-[calc(100vw-2rem)] bg-mh-slate-900/95 border border-white/15 rounded-2xl shadow-2xl p-2 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150 space-y-1',
              align === 'right' ? 'right-0' : 'left-0',
            )}
          >
            <div className="flex items-center justify-between px-1.5 pb-1 border-b border-white/10 text-[11px] font-bold text-mh-slate-300">
              <span>{t('Target Element')}</span>
              {normElem && (
                <button
                  type="button"
                  onClick={() => {
                    onChangeElement(null);
                    setOpenMenu(null);
                  }}
                  className="text-[10px] text-rose-300 hover:text-rose-200 cursor-pointer"
                >
                  {t('Clear')}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                onChangeElement(null);
                setOpenMenu(null);
              }}
              className={cn(
                'w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer',
                !normElem ? 'bg-amber-500/20 text-amber-200' : 'text-mh-slate-300 hover:bg-white/10 hover:text-white',
              )}
            >
              <X size={13} className="text-mh-slate-400" />
              <span className="flex-1 text-left">{t('None')}</span>
              {!normElem && <Check size={12} className="text-amber-400" />}
            </button>

            {VISAGE_TARGET_ELEMENTS.map((el) => {
              const active = normElem === el;
              return (
                <button
                  key={el}
                  type="button"
                  onClick={() => {
                    onChangeElement(el);
                    setOpenMenu(null);
                  }}
                  className={cn(
                    'w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer',
                    active ? 'bg-amber-500/20 text-amber-200' : 'text-mh-slate-200 hover:bg-white/10 hover:text-white',
                  )}
                >
                  <ElementIcon element={el} size={16} />
                  <span className="flex-1 text-left">{t(ELEMENT_LABELS[el])}</span>
                  {active && <Check size={12} className="text-amber-400" />}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
