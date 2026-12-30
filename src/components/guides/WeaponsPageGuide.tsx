// ─────────────────────────────────────────────────────────────
// WeaponsPageGuide — plain-text guide, max-rarity damage table
// and dynamic FAQ for /challenges/weapons/ and /weapons/.
// Static and server-renderable so search engines and AI
// assistants read the live weapon rankings and Q&As in HTML.
// ─────────────────────────────────────────────────────────────
import { Link } from '../../i18n/router';
import type { ReactNode } from 'react';
import {
  formatWeaponAffinity,
  labelOf,
  type WeaponsGuideData,
  type WeaponStatSummary,
} from '../../seo/publicData';
import { buildWeaponFaqs } from './weaponGuideFaq';
import { useT } from '../../i18n/useT';

function Panel({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  const tx = useT();
  return (
    <section id={id} className="mho-panel px-4 py-4 sm:px-5 shadow-lg space-y-3">
      <h2 className="font-display text-sm sm:text-base font-bold uppercase tracking-wide text-mh-gold-400">
        {tx(title)}
      </h2>
      {children}
    </section>
  );
}

const p = 'text-sm leading-relaxed text-mh-slate-300';
const fmtNum = (n: number) => n.toLocaleString('en-GB');

function WeaponCell({ w, detail }: { w: WeaponStatSummary | null; detail: string | null }) {
  const tx = useT();
  if (!w) return <span className="text-mh-slate-500">–</span>;
  const displayName = w.maxName && w.maxName !== w.name ? w.maxName : w.name;
  return (
    <div className="space-y-0.5">
      <Link to={`/weapons/${w.slug}/`} className="font-medium text-white underline decoration-white/25 hover:text-mh-gold-400">
        {tx(displayName)}
      </Link>
      {detail && <div className="text-[11px] text-mh-slate-400 tabular-nums">{tx(detail)}</div>}
    </div>
  );
}

export function TopWeaponsTable({ data }: { data: WeaponsGuideData | null }) {
  const tx = useT();
  if (!data || data.types.length === 0) return null;
  const maxR = data.maxRarity || 14;
  return (
    <Panel title={tx('Highest-damage weapons by type (at max rarity, up to R{maxR})', { maxR })} id="top-weapons-by-type">
      <p className="text-xs leading-relaxed text-mh-slate-400">
        {tx('Stats shown are each weapon’s maximum upgrade tier. Apex weapons offer the highest raw and elemental ceiling (with swappable elemental variants); forged weapons are crafted directly from monsters or guild materials. Tap any weapon for its full level-by-level upgrade table, or')}{' '}
        <Link to="/challenges/weapons/" className="text-sky-300 underline hover:text-white">
          {tx('compare two weapons side by side')}
        </Link>
        .
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-xs">
          <caption className="sr-only">{tx('Highest attack, forged, elemental and affinity weapons by weapon type in Monster Hunter Outlanders')}</caption>
          <thead>
            <tr className="border-b border-white/10 text-mh-slate-400">
              <th scope="col" className="px-2 py-2 font-semibold">{tx('Weapon type')}</th>
              <th scope="col" className="px-2 py-2 font-semibold">{tx('Highest attack (overall)')}</th>
              <th scope="col" className="px-2 py-2 font-semibold">{tx('Highest forged (non-Apex)')}</th>
              <th scope="col" className="px-2 py-2 font-semibold">{tx('Top forged elemental')}</th>
              <th scope="col" className="px-2 py-2 font-semibold">{tx('Highest affinity')}</th>
            </tr>
          </thead>
          <tbody>
            {data.types.map((t) => {
              const overallDetail = t.topOverall
                ? `${fmtNum(t.topOverall.attack)} ATK${t.topOverall.isApex ? ' · Apex' : ''}${t.topOverall.maxRarity ? ` · R${t.topOverall.maxRarity}` : ''}`
                : null;
              const forgedDetail = t.topForged
                ? `${fmtNum(t.topForged.attack)} ATK${t.topForged.affinity ? ` · ${formatWeaponAffinity(t.topForged.affinity)}` : ''}${t.topForged.maxRarity ? ` · R${t.topForged.maxRarity}` : ''}`
                : null;
              const elemDetail = t.topForgedElemental
                ? `${fmtNum(t.topForgedElemental.attack)} ATK + ${fmtNum(t.topForgedElemental.elementDamage)} ${labelOf(t.topForgedElemental.elementType)}${t.topForgedElemental.affinity ? ` · ${formatWeaponAffinity(t.topForgedElemental.affinity)}` : ''}`
                : null;
              const affDetail = t.topAffinity
                ? `${formatWeaponAffinity(t.topAffinity.affinity) ?? ''} · ${fmtNum(t.topAffinity.attack)} ATK`
                : null;

              return (
                <tr key={t.id} className="border-b border-white/5 align-top text-mh-slate-200 odd:bg-white/[0.02]">
                  <th scope="row" className="px-2 py-2 font-semibold text-white whitespace-nowrap">
                    <Link
                      to={`/challenges/weapons/?type=${encodeURIComponent(t.id)}`}
                      className="hover:text-mh-gold-400"
                    >
                      {tx(t.name)}
                    </Link>
                    <div className="text-[11px] font-normal text-mh-slate-500">{t.count}{' '}{tx('weapons')}</div>
                  </th>
                  <td className="px-2 py-2">
                    <WeaponCell w={t.topOverall} detail={overallDetail} />
                  </td>
                  <td className="px-2 py-2">
                    <WeaponCell w={t.topForged} detail={forgedDetail} />
                  </td>
                  <td className="px-2 py-2">
                    <WeaponCell w={t.topForgedElemental} detail={elemDetail} />
                  </td>
                  <td className="px-2 py-2">
                    <WeaponCell w={t.topAffinity} detail={affDetail} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

export function WeaponsFaqSection({ data }: { data: WeaponsGuideData | null }) {
  const tx = useT();
  const faqs = buildWeaponFaqs(data);
  return (
    <Panel title={tx('Frequently asked questions')} id="faq">
      <div className="space-y-4">
        {faqs.map((f) => (
          <div key={f.q}>
            <h3 className="text-sm font-bold text-white">{tx(f.q)}</h3>
            <p className={`${p} mt-1`}>{tx(f.a)}</p>
          </div>
        ))}
      </div>
    </Panel>
  );
}

export default function WeaponsPageGuide({ data }: { data: WeaponsGuideData | null }) {
  const tx = useT();
  const maxR = data?.maxRarity ?? 14;
  return (
    <div className="mx-auto max-w-6xl space-y-4 px-3 pb-10 pt-6 sm:px-4 lg:px-6" id="weapons-guide">
      <Panel title={tx('Compare Monster Hunter Outlanders weapons & upgrade damage')} id="weapon-compare-guide">
        <p className={p}>
          {tx('Browse every weapon in Monster Hunter Outlanders')}
          {data ? tx(' – {weaponCount} weapons across {count} weapon types –', { weaponCount: data.weaponCount, count: data.types.length }) : ''}{' '}{tx('with base stats, rarity upgrades up to rarity')}{' '}{maxR}{tx(', elemental or status damage, affinity, sharpness and forge materials. Pick any two weapons to compare their damage side by side at every rarity tier, or open the')}{' '}
          <Link to="/weapons/" className="underline hover:text-mh-gold-400">{tx('full static Weapons reference')}</Link>{' '}{tx('and')}{' '}
          <Link to="/armory/planner/" className="underline hover:text-mh-gold-400">{tx('Build Planner')}</Link>{' '}{tx('to test a complete loadout.')}
        </p>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-mh-slate-300">
          <li>{tx('Toggle between Max Grade and Base stats, then filter by weapon type, element, or grade and sort by Attack, Affinity, or Element.')}</li>
          <li>{tx('Select two weapons to compare Attack, stat gains, Affinity, Element and Sharpness at every rarity level.')}</li>
          <li>{tx('Open any weapon to see its Base vs Max Grade stats, full upgrade path, required Hunter levels and monster materials.')}</li>
          <li>{tx('Send weapons to Hunter’s Challenges to track crafting and upgrade goals alongside your monster hunts.')}</li>
        </ol>
      </Panel>

      <TopWeaponsTable data={data} />
      <WeaponsFaqSection data={data} />
    </div>
  );
}
