// ─────────────────────────────────────────────────────────────
// ArmourPageGuide — plain-text guide, FAQ and full armour set list shown
// under the Armour page. Static and server-renderable, so it is in the
// pre-rendered HTML for search engines and AI assistants to read.
// ─────────────────────────────────────────────────────────────
import { Link } from '../../i18n/router';
import type { ReactNode } from 'react';
import type { ArmourGuideData } from '../../seo/publicData';
import { fillArmourFaq } from './armourGuideFaq';
import { useT } from '../../i18n/useT';

function Panel({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  const t = useT();
  return (
    <section id={id} className="mho-panel px-4 py-4 sm:px-5 shadow-lg space-y-3">
      <h2 className="font-display text-base font-bold uppercase tracking-wide text-mh-gold-400">{t(title)}</h2>
      {children}
    </section>
  );
}

const p = 'text-sm leading-relaxed text-mh-slate-300';
const chip = 'inline-block rounded-full border border-white/15 px-3 py-1 text-xs text-mh-slate-200 hover:border-mh-gold-400 hover:text-mh-gold-400';

export default function ArmourPageGuide({ data }: { data: ArmourGuideData | null }) {
  const t = useT();
  const setCount = data?.sets.length ?? 0;
  const faq = fillArmourFaq(setCount, data?.pieceCount ?? 0);

  // Group sets by their starting rarity for the full list.
  const byRarity = new Map<string, ArmourGuideData['sets']>();
  for (const s of data?.sets ?? []) {
    const key = s.rarity != null ? `Rarity ${s.rarity}` : 'Other';
    byRarity.set(key, [...(byRarity.get(key) ?? []), s]);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-4 px-3 pb-10 pt-6 sm:px-4 lg:px-6" id="armour-guide">
      <Panel title={t('Monster Hunter Outlanders armour & skill builder')}>
        <p className={p}>
          {t('This page lists every armour piece in Monster Hunter Outlanders')}
          {data ? t(' – {setCount} sets and {pieceCount} pieces –', { setCount, pieceCount: data.pieceCount }) : ''}{' '}{t('with its skills, the rarity each skill level unlocks at, and its set bonus. Pick the skills you want, see which pieces give them, and build an example set at your rarity to check how the skills add up before you spend materials. When you’re ready to plan a full loadout, take it into the')}{' '}
          <Link to="/armory/planner/" className="underline hover:text-mh-gold-400">{t('Build Planner')}</Link>.
        </p>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-mh-slate-300">
          <li>{t('Set the rarity your armour is at.')}</li>
          <li>{t('Add the skills you want – matching pieces are highlighted.')}</li>
          <li>{t('Add pieces to the example build to see total skill levels, capped skills and set bonuses.')}</li>
          <li>{t('Tap a piece to see every skill level and what the next upgrade unlocks.')}</li>
        </ol>
      </Panel>

      {data && data.weaponTypes.length > 0 && (
        <Panel title={t('Builds by weapon')} id="builds-by-weapon">
          <p className={p}>
            {t('Looking for a build for your weapon? Community Builds are shared by other hunters – open one in the Build Planner to copy and change it.')}
          </p>
          <ul className="flex flex-wrap gap-2">
            {data.weaponTypes.map((w) => (
              <li key={w.id}>
                <Link to={`/armory/?weapon=${w.id}`} className={chip}>
                  {t(w.name)}{' '}{t('builds')}
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel title={t('Frequently asked questions')} id="faq">
        <div className="space-y-4">
          {faq.map((f) => (
            <div key={f.q}>
              <h3 className="text-sm font-bold text-white">{t(f.q)}</h3>
              <p className={`${p} mt-1`}>{t(f.a)}</p>
            </div>
          ))}
        </div>
      </Panel>

      {data && data.sets.length > 0 && (
        <Panel title={t('All armour sets ({setCount})', { setCount })} id="all-armour-sets">
          <p className="text-xs text-mh-slate-400">
            {t('Every set by the rarity it starts at. Monster names link to that monster’s weaknesses, hitzones and other gear.')}
          </p>
          {[...byRarity.entries()].map(([rarity, sets]) => (
            <div key={rarity}>
              <h3 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-mh-slate-400">{t(rarity)}</h3>
              <ul className="grid grid-cols-1 gap-x-6 gap-y-1 text-sm text-mh-slate-300 sm:grid-cols-2 lg:grid-cols-3">
                {sets.map((s) => (
                  <li key={`${s.name}-${s.variant ?? ''}`}>
                    <span className="text-white">{t(s.name)}</span>
                    {s.variant ? ` (${s.variant})` : ''}
                    {s.monster && (
                      <>
                        {' – '}
                        <Link to={`/monsters/${s.monster.slug}/`} className="underline hover:text-mh-gold-400">
                          {t(s.monster.name)}
                        </Link>
                      </>
                    )}
                    <span className="text-mh-slate-500"> · {s.pieces}{' '}{t('piece')}{s.pieces === 1 ? '' : 's'}{s.maxRarity ? t(', up to rarity {maxRarity}', { maxRarity: s.maxRarity }) : ''}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </Panel>
      )}
    </div>
  );
}
