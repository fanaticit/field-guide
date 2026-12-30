// ─────────────────────────────────────────────────────────────
// Compact pickers for Check My Card's Card Selection panel:
//   • QualityIconPicker — the card quality as its card-frame icon, a drop-down for Epic / Rare
//   • SelectionModeToggle — Monster → Ink / Ink → Monster as icons
//   • MonsterIconPicker — the chosen monster's icon; tap for a grid of monster icons, or (when
//     there are few enough) a single row of icons shown inline
// ─────────────────────────────────────────────────────────────
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import type { DBVisage, VisageRarity } from '../../data/schemas/visage';
import VisageIcon from '../../components/visage/VisageIcon';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';
import { msg } from '../../i18n/translate';

type Quality = 'Superior' | 'Epic' | 'Rare';

const QUALITY_ICONS: Record<Quality, string> = {
  Superior: '/images/visages/Role_Amulet_Icon_Quality_04.png',
  Epic: '/images/visages/Role_Amulet_Icon_Quality_03.png',
  Rare: '/images/visages/Role_Amulet_Icon_Quality_02.png',
};

const MONSTER_ICON = '/img/ui/monster.png';
const INK_ICON = '/img/ui/AggPageIcon_HandRub.png';

/** Close a pop-up on an outside click or Escape. */
function useDismiss(open: boolean, close: () => void, ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('mousedown', down);
    window.addEventListener('touchstart', down);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('mousedown', down);
      window.removeEventListener('touchstart', down);
      window.removeEventListener('keydown', key);
    };
  }, [open, close, ref]);
}

export function QualityIconPicker({ value, onChange }: { value: Quality; onChange: (q: Quality) => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(open, () => setOpen(false), ref);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        title={t('Card quality: {value} (change)', { value })}
        aria-label={t('Card quality: {value}', { value })}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="-my-1 flex items-center gap-0.5 rounded-md px-0.5 hover:bg-white/5 transition-colors"
      >
        <img src={QUALITY_ICONS[value]} alt="" className="h-6 w-6 object-contain" />
        <ChevronDown size={11} className={cn('text-mh-slate-400 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div
          role="listbox"
          aria-label={t('Card quality')}
          className="absolute right-0 top-full z-40 mt-1 flex gap-1 rounded-xl border border-white/15 bg-mh-slate-900 p-1.5 shadow-2xl normal-case tracking-normal"
        >
          {([msg('Superior'), msg('Epic'), msg('Rare')] as Quality[]).map((q) => (
            <button
              key={q}
              type="button"
              role="option"
              aria-selected={q === value}
              title={t(q)}
              onClick={() => {
                onChange(q);
                setOpen(false);
              }}
              className={cn(
                'flex flex-col items-center rounded-lg border p-1 transition-colors',
                q === value ? 'border-mh-gold-400 bg-mh-gold-500/15' : 'border-transparent hover:border-white/20 hover:bg-white/5',
              )}
            >
              <img src={QUALITY_ICONS[q]} alt="" className="h-9 w-9 object-contain" />
              <span className="text-[9px] font-bold text-mh-slate-300">{t(q)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function SelectionModeToggle({
  value,
  onChange,
  showText,
}: {
  value: 'monster' | 'ink';
  onChange: (m: 'monster' | 'ink') => void;
  /** Show details: the words "Monster → Ink"; hidden details: the icons */
  showText: boolean;
}) {
  const t = useT();
  const modes = [
    { id: 'monster' as const, first: MONSTER_ICON, second: INK_ICON, label: msg('Monster → Ink') },
    { id: 'ink' as const, first: INK_ICON, second: MONSTER_ICON, label: msg('Ink → Monster') },
  ];
  return (
    <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-black/30 border border-white/10">
      {modes.map((m) => (
        <button
          key={m.id}
          type="button"
          onClick={() => onChange(m.id)}
          title={t('Pick by {label}', { label: m.label })}
          aria-label={t(m.label)}
          aria-pressed={value === m.id}
          className={cn(
            'flex items-center justify-center gap-1 rounded-lg border transition-all',
            showText ? 'py-1.5 text-xs font-bold' : 'py-1',
            value === m.id
              ? 'bg-mh-gold-500/20 border-mh-gold-500/40 text-mh-gold-300'
              : showText
                ? 'border-transparent text-mh-slate-400 hover:text-white'
                : 'border-transparent opacity-50 hover:opacity-90',
          )}
        >
          {showText ? (
            t(m.label)
          ) : (
            <>
              <img src={m.first} alt="" className="h-6 w-6 object-contain" />
              <ArrowRight size={12} className={value === m.id ? 'text-mh-gold-300' : 'text-mh-slate-400'} />
              <img src={m.second} alt="" className="h-6 w-6 object-contain" />
            </>
          )}
        </button>
      ))}
    </div>
  );
}

const ICON = 40; // px, monster icons
const GAP = 6;

export function MonsterIconPicker({
  options,
  selectedId,
  onSelect,
  rarity,
  showName,
  preferRow = false,
}: {
  options: DBVisage[];
  selectedId: string;
  onSelect: (id: string) => void;
  rarity: VisageRarity;
  /** Show the chosen monster's name next to its icon */
  showName: boolean;
  /** Show the monsters as one row of icons when they all fit (Ink → Monster) */
  preferRow?: boolean;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useDismiss(open, () => setOpen(false), ref);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const perRow = Math.max(1, Math.floor((width + GAP) / (ICON + GAP)));
  const asRow = preferRow && width > 0 && options.length <= perRow;
  const selected = options.find((v) => v.id === selectedId) ?? null;

  const iconButton = (v: DBVisage, afterPick?: () => void) => {
    const on = v.id === selectedId;
    const name = v.name.replace(/^Visage:\s*/, '');
    return (
      <button
        key={v.id}
        type="button"
        onClick={() => {
          onSelect(v.id);
          afterPick?.();
        }}
        title={`${name} (${v.monster_type === 'large' ? 'Large' : 'Small'})`}
        aria-label={t(name)}
        aria-pressed={on}
        style={{ width: ICON, height: ICON }}
        className={cn(
          'shrink-0 rounded-lg border-2 transition-all',
          on ? 'border-mh-gold-400 shadow-[0_0_10px_rgba(255,215,0,0.35)]' : 'border-transparent opacity-70 hover:opacity-100 hover:border-white/30',
        )}
      >
        <VisageIcon visage={v} rarity={rarity} className="h-full w-full" />
      </button>
    );
  };

  return (
    <div ref={ref} className="relative">
      {asRow ? (
        <div className="flex flex-wrap" style={{ gap: GAP }} role="group" aria-label={t('Monster')}>
          {options.map((v) => iconButton(v))}
        </div>
      ) : (
        <>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-haspopup="listbox"
            aria-expanded={open}
            title={selected ? t('{name} (change monster)', { name: selected.name }) : t('Choose a monster')}
            className={cn(
              'flex items-center gap-2 rounded-xl border border-white/15 bg-mh-slate-900 p-1 pr-2 hover:border-mh-gold-400 transition-colors',
              showName && 'w-full',
            )}
          >
            {selected ? (
              <span style={{ width: ICON, height: ICON }} className="shrink-0">
                <VisageIcon visage={selected} rarity={rarity} className="h-full w-full" />
              </span>
            ) : (
              <img src={MONSTER_ICON} alt="" style={{ width: ICON, height: ICON }} className="object-contain p-1" />
            )}
            {showName && (
              <span className="min-w-0 flex-1 truncate text-left text-xs font-semibold text-white">
                {selected ? t(selected.name.replace(/^Visage:\s*/, '')) : t('Choose a monster')}
              </span>
            )}
            <ChevronDown size={14} className={cn('shrink-0 text-mh-slate-400 transition-transform', open && 'rotate-180')} />
          </button>
          {open && (
            <div
              role="listbox"
              aria-label={t('Monsters')}
              className="absolute left-0 top-full z-40 mt-1 max-h-80 w-[min(22rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-white/15 bg-mh-slate-900 p-2 shadow-2xl"
            >
              <div className="flex flex-wrap" style={{ gap: GAP }}>
                {options.map((v) => iconButton(v, () => setOpen(false)))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
