// Options: folded into the title bar (OptionsButton), opens like the rewards panel.
import { ChevronDown, ChevronUp, SlidersHorizontal } from 'lucide-react';
import { cn } from '../../lib/utils';
import type { ObjectivesOptions, OptionKey } from './objectivesOptions';
import { useT } from '../../i18n/useT';
import { msg } from '../../i18n/translate';

const ROWS: { key: OptionKey; title: string; icon: string; text: string }[] = [
  {
    key: 'trackVisage',
    title: msg('Track Visage Collection'),
    icon: '/img/ui/visage_collection.png',
    text: 'Show which Visage Cards you already have, and at what rarity, so you can pick the monster to hunt for your guaranteed visage drop.',
  },
  {
    key: 'trackChallenges',
    title: msg('Track Challenges'),
    icon: '/img/ui/Challenge%20Icon.png',
    text: 'Show the Challenges icon on monsters you have challenges for. Tap through to see your other tasks on that monster, like a capture or a photo.',
  },
  {
    key: 'trackJourney',
    title: msg('Track Investigation Path'),
    icon: '/img/ui/monster.png',
    text: 'Highlight the next monster you still need to finish studying to unlock the next hidden monster on the Investigation Journey.',
  },
];

export function OptionsButton({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      title={t('Options')}
      className={cn(
        'flex items-center gap-1 rounded-lg border px-1.5 py-1 text-[11px] font-semibold transition-colors',
        open ? 'border-[var(--theme-accent)] text-white' : 'border-mh-slate-600 text-mh-slate-300 hover:border-[var(--theme-accent)] hover:text-white',
      )}
    >
      <SlidersHorizontal size={14} />
      <span className="hidden sm:inline">{t('Options')}</span>
      {open ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
    </button>
  );
}

export default function OptionsPanel({ options, signedIn, onChange, onClose }: {
  options: ObjectivesOptions;
  signedIn: boolean;
  onChange: (key: OptionKey, value: boolean) => void;
  onClose: () => void;
}) {
  const t = useT();
  return (
    <section className="mho-panel mho-card-rarity flex flex-col gap-2 px-3 py-2.5">
      <div className="flex items-center gap-2">
        <h2 className="flex-1 font-display text-sm font-bold uppercase tracking-wide text-white">{t('Options')}</h2>
        <span className="text-[10px] text-mh-slate-500">{signedIn ? t('Saved to your account') : t('Saved in this browser')}</span>
        <button type="button" onClick={onClose} aria-label={t('Hide options')} className="rounded-lg p-1 text-mh-slate-400 hover:text-white">
          <ChevronUp size={16} />
        </button>
      </div>
      <div className="grid grid-cols-1 gap-1.5 md:grid-cols-3">
        {ROWS.map((r) => {
          const on = Boolean(options[r.key]);
          return (
            <button
              key={r.key}
              type="button"
              role="switch"
              aria-checked={on}
              onClick={() => onChange(r.key, !on)}
              className={cn(
                'flex items-start gap-2 rounded-xl border p-2 text-left transition-colors',
                on ? 'border-[var(--theme-accent)]/70 bg-[var(--bg-superior)]' : 'border-white/10 bg-black/20 hover:border-white/25',
              )}
            >
              <img src={r.icon} alt="" className={cn('h-8 w-8 shrink-0 object-contain', !on && 'opacity-50 grayscale')} draggable={false} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className={cn('text-[13px] font-bold', on ? 'text-white' : 'text-mh-slate-300')}>{t(r.title)}</span>
                  <span
                    className={cn(
                      'ml-auto flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors',
                      on ? 'justify-end bg-[var(--theme-accent)]' : 'justify-start bg-mh-slate-700',
                    )}
                  >
                    <span className="h-4 w-4 rounded-full bg-white shadow" />
                  </span>
                </span>
                <span className="mt-0.5 block text-[11px] leading-snug text-mh-slate-400">{t(r.text)}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
