// ─────────────────────────────────────────────────────────────
// SquadFields — one squad in the speed run form: who the hunter played, a prompt
// to link their gear (a shared build, or five armour pieces), and up to three
// supports. Only the adventurer is required.
// ─────────────────────────────────────────────────────────────
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from '../../i18n/router';
import { Check } from 'lucide-react';
import type { BuildOption, RunAdventurer } from '../../hooks/useRuns';
import { cn } from '../../lib/utils';
import { decodeBuild, encodeBuild, LAB_SLOTS } from '../../features/armour-lab/logic';
import { useArmourLabStore } from '../../features/armour-lab/store';
import type { RunSquad } from '../../lib/runs';
import ArmourSummary from './ArmourSummary';
import { Choice, GearIcon } from './parts';
import { useT } from '../../i18n/useT';

export const INPUT =
  'w-full rounded-lg border border-mh-slate-600 bg-mh-slate-800 px-3 py-2.5 text-base text-white placeholder:text-mh-slate-500 focus:border-[var(--theme-accent)] focus:outline-none sm:text-sm';

export interface Slot {
  adventurer: string;
  build: string;
}
const EMPTY: Slot = { adventurer: '', build: '' };

export function Field({ id, label, optional, help, bad, children }: { id?: string; label: string; optional?: boolean; help?: ReactNode; bad?: boolean; children: ReactNode }) {
  const t = useT();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-mh-slate-100">
        {t(label)}
        {optional && <span className="ml-1.5 text-xs font-normal text-mh-slate-400">{t('optional')}</span>}
      </label>
      {children}
      {help && (
        <p id={id && `${id}-help`} className={cn('text-xs', bad ? 'text-red-300' : 'text-mh-slate-400')}>
          {help}
        </p>
      )}
    </div>
  );
}

function BuildSelect({ label, slot, builds, userId, onChange }: { label: string; slot: Slot; builds: BuildOption[]; userId: string; onChange: (build: string) => void }) {
  const t = useT();
  const fits = builds.filter((b) => b.adventurer_id === slot.adventurer);
  const mine = fits.filter((b) => b.author_id === userId);
  const others = fits.filter((b) => b.author_id !== userId);
  return (
    <select aria-label={t(label)} value={slot.build} onChange={(e) => onChange(e.target.value)} disabled={!fits.length} className={cn(INPUT, 'disabled:opacity-60')}>
      <option value="">{!slot.adventurer ? 'Build' : fits.length ? t('Choose a build') : t('No shared builds yet')}</option>
      {mine.length > 0 && (
        <optgroup label={t('Your builds')}>
          {mine.map((b) => (
            <option key={b.id} value={b.id}>{t(b.title)}</option>
          ))}
        </optgroup>
      )}
      {others.length > 0 && (
        <optgroup label={t('Community builds')}>
          {others.map((b) => (
            <option key={b.id} value={b.id}>{t(b.title)}{b.author ? ` (${b.author.username})` : ''}</option>
          ))}
        </optgroup>
      )}
    </select>
  );
}

function AdventurerSelect({ label, value, adventurers, taken, empty, onChange }: { label: string; value: string; adventurers: RunAdventurer[]; taken: string[]; empty: string; onChange: (id: string) => void }) {
  const t = useT();
  return (
    <select aria-label={t(label)} value={value} onChange={(e) => onChange(e.target.value)} className={INPUT}>
      <option value="">{t(empty)}</option>
      {adventurers
        .filter((a) => a.id === value || (!a.is_spoiler && !taken.includes(a.id)))
        .map((a) => (
          <option key={a.id} value={a.id}>{t(a.name)}</option>
        ))}
    </select>
  );
}

/** An Armour page link (or only its query) as the text a run stores. Null unless it has all five pieces. */
function armourFromLink(text: string): string | null {
  const query = text.includes('?') ? text.slice(text.indexOf('?') + 1) : text;
  const decoded = decodeBuild(new URLSearchParams(query.trim().split('#')[0]));
  if (!decoded || !LAB_SLOTS.every((s) => decoded.build[s.id])) return null;
  return encodeBuild(decoded.build, decoded.rarity);
}

function ArmourPicker({ value, onChange }: { value: string | null; onChange: (armour: string | null) => void }) {
  const t = useT();
  const build = useArmourLabStore((s) => s.build);
  const rarity = useArmourLabStore((s) => s.myRarity);
  const [link, setLink] = useState('');
  const pieces = LAB_SLOTS.filter((s) => build[s.id]).length;

  // Armour chosen on the Armour page in another tab shows here on the way back
  useEffect(() => {
    const refresh = () => void useArmourLabStore.persist.rehydrate();
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, []);

  if (value) {
    return (
      <div className="flex flex-col gap-2">
        <ArmourSummary armour={value} />
        <button type="button" onClick={() => onChange(null)} className="self-start text-xs font-semibold text-[var(--theme-accent)] hover:underline">
          {t('Use different armour')}
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      {pieces === LAB_SLOTS.length ? (
        <button type="button" onClick={() => onChange(encodeBuild(build, rarity))} className="rounded-lg border border-[var(--theme-accent)] px-3 py-2.5 text-sm font-semibold text-white hover:bg-white/10">
          {t('Use the set on my Armour page')}
        </button>
      ) : (
        <p className="text-xs text-mh-slate-300">
          {t('Pick your five pieces on the')}{' '}
          <Link to="/armory/armour" target="_blank" className="font-semibold text-[var(--theme-accent)] hover:underline">
            {t('Armour page')}
          </Link>
          {t(', then come back here.')}{pieces > 0 && t(' It has {pieces} of 5 so far.', { pieces })}
        </p>
      )}
      <input
        aria-label={t('Armour link')}
        value={link}
        onChange={(e) => {
          setLink(e.target.value);
          const armour = armourFromLink(e.target.value);
          if (armour) onChange(armour);
        }}
        aria-invalid={link.trim().length > 12}
        placeholder={t('Or paste a link from its Share link button')}
        className={INPUT}
      />
      {link.trim().length > 12 && <p className="text-xs text-red-300">{t('That link doesn’t hold five armour pieces.')}</p>}
    </div>
  );
}

export interface Squad {
  main: Slot;
  gear: 'build' | 'armour';
  armour: string | null;
  supports: Slot[];
}

/** The form's version of a squad from an earlier run (or an empty one) */
export function squadFrom(squad: RunSquad | undefined): Squad {
  const slot = (i: number): Slot => {
    const m = squad?.members.filter((x) => x.played === (i === 0))[Math.max(i - 1, 0)];
    return m ? { adventurer: m.adventurerId, build: m.build?.id ?? '' } : EMPTY;
  };
  const main = slot(0);
  return { main, gear: squad?.armour && !main.build ? 'armour' : 'build', armour: squad?.armour ?? null, supports: [slot(1), slot(2), slot(3)] };
}

export const squadIds = (s: Squad) => [s.main, ...s.supports].map((x) => x.adventurer).filter(Boolean);

/** A squad as the values the runs table holds, in the order main, support 1-3 */
export function squadValues(s: Squad | null, withSupports: boolean) {
  const slot = (x: Slot | undefined) => ({ id: x?.adventurer || null, build: (x?.adventurer && x.build) || null });
  return {
    adventurer: s?.main.adventurer || null,
    build: (s?.gear === 'build' && s.main.build) || null,
    armour: s?.gear === 'armour' ? s.armour : null,
    supports: [0, 1, 2].map((i) => slot(withSupports ? s?.supports[i] : undefined)),
  };
}

interface SquadFieldsProps {
  /** "First fight, Radiant Barroth", when there are two squads */
  title?: string;
  squad: Squad;
  onChange: (squad: Squad) => void;
  /** Adventurers in the other squad, who can't be used twice */
  usedElsewhere: string[];
  withSupports: boolean;
  /** Show what is missing */
  tried: boolean;
  adventurers: RunAdventurer[];
  builds: BuildOption[];
  userId: string;
}

export function SquadFields({ title, squad, onChange, usedElsewhere, withSupports, tried, adventurers, builds, userId }: SquadFieldsProps) {
  const t = useT();
  const { main, gear, armour, supports } = squad;
  const set = (next: Partial<Squad>) => onChange({ ...squad, ...next });
  const taken = [...usedElsewhere, ...(withSupports ? squadIds(squad) : [])];
  const adventurerBad = tried && !main.adventurer;
  const linked = Boolean(gear === 'build' ? main.build : armour);

  return (
    <fieldset className={cn('flex min-w-0 flex-col gap-5', title && 'rounded-xl border border-mh-slate-700 p-3 sm:p-4')}>
      {title && <legend className="px-1.5 font-display text-sm font-bold text-white">{t(title)}</legend>}
      <Field label={t('Adventurer you played')} bad={adventurerBad} help={adventurerBad ? 'Pick who you played.' : undefined}>
        <AdventurerSelect label={t('Adventurer you played')} empty="Choose" value={main.adventurer} adventurers={adventurers} taken={taken} onChange={(adventurer) => set({ main: { adventurer, build: '' } })} />
      </Field>
      <div data-gear-linked={linked} className={cn('flex flex-col gap-3 rounded-xl border p-3 sm:p-4', linked ? 'border-mh-slate-700' : 'border-[var(--theme-accent)] bg-white/5')}>
        <div className="flex items-center gap-3">
          <span className="flex shrink-0 gap-1">
            <GearIcon kind="build" className="h-8 w-8" />
            <GearIcon kind="armour" className="h-8 w-8" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white">
              {t('Link your build or armour')}<span className="ml-1.5 text-xs font-normal text-mh-slate-400">{t('optional')}</span>
            </p>
            <p className="text-xs text-mh-slate-300">
              {linked ? (
                <span className="inline-flex items-center gap-1 text-[var(--theme-accent)]"><Check size={13} />{' '}{t('Linked. Your run will show its icon.')}</span>
              ) : (
                t('Your run gets an icon that lets other hunters see what you used.')
              )}
            </p>
          </div>
        </div>
        <div>
          <Choice label={t('Your gear')} options={[{ id: 'build', label: 'Shared build' }, { id: 'armour', label: 'Armour only' }]} value={gear} onChange={(g) => set({ gear: g })} />
        </div>
        {gear === 'build' ? (
          <>
            <BuildSelect label={t('Your build')} slot={main} builds={builds} userId={userId} onChange={(build) => set({ main: { ...main, build } })} />
            <p className="text-xs text-mh-slate-400">
              {t('Not here?')}{' '}
              <Link to="/armory/planner" target="_blank" className="font-semibold text-[var(--theme-accent)] hover:underline">
                {t('Share it from the Build Planner')}
              </Link>{' '}
              {t('or use armour only.')}
            </p>
          </>
        ) : (
          <ArmourPicker value={armour} onChange={(a) => set({ armour: a })} />
        )}
      </div>
      {withSupports && (
        <Field label={t('Support adventurers')} optional>
          <div className="flex flex-col gap-2">
            {supports.map((s, i) => {
              const setSupport = (next: Slot) => set({ supports: supports.map((x, j) => (j === i ? next : x)) });
              return (
                <div key={i} className="grid grid-cols-2 gap-2">
                  <AdventurerSelect label={t('Support {value}', { value: i + 1 })} empty={`Support ${i + 1}`} value={s.adventurer} adventurers={adventurers} taken={taken} onChange={(adventurer) => setSupport({ adventurer, build: '' })} />
                  <BuildSelect label={t('Build for support {value}', { value: i + 1 })} slot={s} builds={builds} userId={userId} onChange={(build) => setSupport({ ...s, build })} />
                </div>
              );
            })}
          </div>
        </Field>
      )}
    </fieldset>
  );
}
