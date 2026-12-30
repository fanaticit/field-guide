// ─────────────────────────────────────────────────────────────
// CompareLens — "Rate for": who will wear the card (adventurer portraits) and which
// stats you want (element icons: Physical, Fire, Water, Thunder, Ice, Dragon).
// The Compare page scores every copy's resketch slots and power with it.
// Kept in this browser (useCompareLens).
// ─────────────────────────────────────────────────────────────
import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, UserX } from 'lucide-react';
import { useUserAdventurerCollection } from '../../hooks/useUserAdventurerCollection';
import type { CompareLensApi } from '../../hooks/useCompareLens';
import type { DBAdventurer } from '../../data/schemas/adventurer';
import { POWER_ELEMENTS, toPowerElement, type ElementName } from '../../lib/visagePower';
import { elementFromPresetId, elementPresetId } from '../../lib/visageWeights';
import { ELEMENT_ICON_SRC } from '../ElementIcon';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';
import { msg } from '../../i18n/translate';

/** The stat choices, as element icons */
const STAT_OPTIONS: Array<{ presetId: string; label: string; icon: string }> = [
  { presetId: 'physical', label: msg('Physical Attack'), icon: ELEMENT_ICON_SRC.raw },
  ...POWER_ELEMENTS.map((el) => ({ presetId: elementPresetId(el), label: `${el} Attack`, icon: ELEMENT_ICON_SRC[el.toLowerCase()] })),
];

function Portrait({ adv, size = 32 }: { adv: DBAdventurer | null; size?: number }) {
  const t = useT();
  return (
    <span
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/15 bg-mh-slate-950"
      style={{ width: size, height: size }}
    >
      {!adv ? (
        <UserX size={size * 0.5} className="text-mh-slate-400" />
      ) : adv.image ? (
        <img src={adv.image} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className="text-[10px] font-bold text-mh-slate-400">{t(adv.name.slice(0, 3))}</span>
      )}
    </span>
  );
}

export default function CompareLens({ api, className }: { api: CompareLensApi; className?: string }) {
  const t = useT();
  const { lens, setLens, adventurers, wearer } = api;
  const { isRecruited } = useUserAdventurerCollection();
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  const owned = adventurers
    .filter((a) => a.is_default || isRecruited(a.id))
    .sort((a, b) => Number(b.is_default) - Number(a.is_default) || a.name.localeCompare(b.name));
  const others = adventurers.filter((a) => !a.is_default && !isRecruited(a.id)).sort((a, b) => a.name.localeCompare(b.name));

  // Close the adventurer picker on an outside click or Escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const pickWearer = (id: string) => {
    const adv = adventurers.find((a) => a.id === id);
    const el = adv && !adv.is_default ? toPowerElement(adv.element_specialization) : null;
    // An adventurer with an element: score their element's Attack (as on Check my Card)
    setLens((l) => ({ ...l, wearerId: id, presetId: el ? elementPresetId(el) : l.presetId }));
    setOpen(false);
  };

  const presetElement = elementFromPresetId(lens.presetId);
  const activeStat = STAT_OPTIONS.find((o) => o.presetId === lens.presetId)?.presetId ?? (presetElement ? elementPresetId(presetElement) : 'physical');
  const wearerTitle = !wearer ? 'No adventurer (base power)' : wearer.is_default ? 'Your Hunter (Fated Adventurer)' : wearer.name;

  const iconBtn = (active: boolean) =>
    cn(
      'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors',
      active ? 'border-amber-400/80 bg-amber-500/20 ring-1 ring-amber-400/40' : 'border-white/10 bg-white/5 opacity-60 hover:opacity-100',
    );

  const grid = (list: DBAdventurer[]) => (
    <div className="grid grid-cols-6 gap-1.5">
      {list.map((adv) => {
        const el = toPowerElement(adv.element_specialization);
        const selected = lens.wearerId === adv.id;
        return (
          <button
            key={adv.id}
            type="button"
            onClick={() => pickWearer(adv.id)}
            title={adv.is_default ? t('Your Hunter (Fated Adventurer)') : `${adv.name}${el ? ` · ${el}` : ''}`}
            aria-label={adv.is_default ? t('Your Hunter') : t(adv.name)}
            aria-pressed={selected}
            className={cn(
              'relative rounded-lg border p-0.5 transition-colors',
              selected ? 'border-amber-400 bg-amber-500/20' : 'border-white/10 bg-black/40 hover:border-white/30',
            )}
          >
            <Portrait adv={adv} size={36} />
            {el && (
              <img src={ELEMENT_ICON_SRC[el.toLowerCase()]} alt="" className="absolute -bottom-1 -right-1 h-4 w-4 drop-shadow" />
            )}
            {adv.is_default && (
              <span className="absolute -top-1 -right-1 rounded-full bg-amber-500 px-1 text-[8px] font-extrabold text-black">{t('YOU')}</span>
            )}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className={cn('flex flex-wrap items-center gap-x-5 gap-y-2', className)} data-compare-lens="">
      {/* Who wears it */}
      <div ref={boxRef} className="relative flex items-center gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-mh-slate-400">{t('Worn by')}</span>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          title={t(wearerTitle)}
          aria-label={t('Adventurer who wears the card: {wearerTitle}', { wearerTitle })}
          aria-expanded={open}
          className={cn(
            'flex items-center gap-1 rounded-xl border p-1 pr-1.5 transition-colors',
            open ? 'border-amber-400/70 bg-amber-500/10' : 'border-white/10 bg-white/5 hover:bg-white/10',
          )}
        >
          <Portrait adv={wearer} />
          <ChevronDown size={14} className={cn('text-mh-slate-400 transition-transform', open && 'rotate-180')} />
        </button>

        {open && (
          <div className="absolute left-0 top-full z-40 mt-1.5 w-[300px] max-w-[calc(100vw-2rem)] space-y-2 rounded-2xl border border-white/15 bg-mh-slate-900/98 p-2.5 shadow-2xl backdrop-blur-md">
            <button
              type="button"
              onClick={() => pickWearer('')}
              className={cn(
                'flex w-full items-center gap-2 rounded-xl border p-1.5 text-left text-xs font-bold',
                !lens.wearerId ? 'border-amber-400/70 bg-amber-500/15 text-amber-200' : 'border-white/10 bg-white/5 text-mh-slate-300 hover:text-white',
              )}
            >
              <Portrait adv={null} size={28} />
              <span className="flex-1">{t('No adventurer (base power)')}</span>
              {!lens.wearerId && <Check size={14} className="text-amber-400" />}
            </button>
            {owned.length > 0 && (
              <div className="space-y-1">
                <p className="px-0.5 text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">{t('Your adventurers')}</p>
                {grid(owned)}
              </div>
            )}
            {others.length > 0 && (
              <div className="space-y-1">
                <p className="px-0.5 text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">{owned.length > 0 ? 'Others' : 'Adventurers'}</p>
                <div className="max-h-48 overflow-y-auto pr-0.5">{grid(others)}</div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* The Hunter's weapon element (their power depends on it) */}
      {wearer?.is_default && (
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-mh-slate-400">{t('Weapon')}</span>
          {(['None', ...POWER_ELEMENTS] as Array<ElementName | 'None'>).map((el) => (
            <button
              key={el}
              type="button"
              onClick={() => setLens((l) => ({ ...l, hunterElement: el }))}
              title={el === 'None' ? t('Non-elemental weapon') : t('{el} weapon', { el })}
              aria-label={el === 'None' ? t('Non-elemental weapon') : t('{el} weapon', { el })}
              aria-pressed={lens.hunterElement === el}
              className={iconBtn(lens.hunterElement === el)}
            >
              <img src={el === 'None' ? ELEMENT_ICON_SRC.none : ELEMENT_ICON_SRC[el.toLowerCase()]} alt="" className="h-5 w-5 object-contain" />
            </button>
          ))}
        </div>
      )}

      {/* Which stats count */}
      <div className="flex items-center gap-1.5">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-mh-slate-400">{t('Stats')}</span>
        {STAT_OPTIONS.map((o) => (
          <button
            key={o.presetId}
            type="button"
            onClick={() => setLens((l) => ({ ...l, presetId: o.presetId }))}
            title={t(o.label)}
            aria-label={t(o.label)}
            aria-pressed={activeStat === o.presetId}
            className={iconBtn(activeStat === o.presetId)}
          >
            <img src={o.icon} alt="" className="h-5 w-5 object-contain" />
          </button>
        ))}
      </div>
    </div>
  );
}
