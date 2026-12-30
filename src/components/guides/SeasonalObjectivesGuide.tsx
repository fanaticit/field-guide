// ─────────────────────────────────────────────────────────────
// SeasonalObjectivesGuide — plain-text guide, Epic Chest drop
// rates, rules and FAQ shown under Seasonal › Objectives.
// Static and server-renderable, so it is baked into the
// pre-rendered HTML for search engines and AI assistants to read.
// ─────────────────────────────────────────────────────────────
import { Link } from '../../i18n/router';
import type { ReactNode } from 'react';
import { EPIC_CHEST_DROPS, SEASONAL_OBJECTIVES_FAQ } from './seasonalObjectivesFaq';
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

export default function SeasonalObjectivesGuide() {
  const t = useT();
  return (
    <div className="mx-auto max-w-6xl space-y-4 px-2 pb-8 pt-4 sm:px-4" id="anonymous-requests-guide">
      <Panel title={t('How the Anonymous Requests tracker works')} id="how-it-works">
        <p className={p}>
          {t('Add the Anonymous Requests you currently hold (up to 10) and the tracker groups them into the fewest hunts—matching the same monster, same species, or any Radiant monster in the same region and with a compatible weapon type. It also spots duplicate letters and tracks today’s guaranteed S1 Epic Chest rewards.')}
        </p>
        <p className={p}>
          {t('Need weaknesses, hitzones, or Radiant monster unlock steps? Open the')}{' '}
          <Link to="/monsters/" className="underline hover:text-mh-gold-400">
            {t('Monster list')}
          </Link>{' '}
          {t('or the')}{' '}
          <Link to="/investigation-journey/" className="underline hover:text-mh-gold-400">
            {t('Investigation Journey guide')}
          </Link>
          .
        </p>
      </Panel>

      <Panel title={t('Anonymous Requests rules & Epic Chest drop rates')} id="rules">
        <p className="text-xs text-mh-slate-500">{t('From the game’s own text and tables. The drop rates are Season 0’s; Season 1’s chest table isn’t in the game files yet.')}</p>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-mh-slate-300">
          <li>
            {t('You can hold')}{' '}<strong className="text-white">{t('at most 10')}</strong>{' '}{t('Anonymous quests at once. That’s the game’s limit, and it’s why you’ll see 10.')}
          </li>
          <li>
            {t('Each letter gives one quest straight away when you buy it. For a field quest, the game needs a suitable monster on your current map. Otherwise it says to wait for tomorrow’s refresh.')}
          </li>
          <li>
            {t('Every quest pays one')}{' '}<strong className="text-white">{t('S1 Epic Chest')}</strong>{t('. It’s Chest I in the first half of the season and Chest II in the second half, and each chest gives one reward set:')}
          </li>
        </ul>

        <div className="overflow-x-auto">
          <table className="w-full max-w-xl border-separate border-spacing-y-1 text-xs">
            <caption className="sr-only">{t('Epic Chest reward sets and drop rates')}</caption>
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-wider text-mh-slate-500">
                <th scope="col" className="px-2 font-semibold">{t('Reward set')}</th>
                <th scope="col" className="px-2 text-right font-semibold">{t('Chance')}</th>
              </tr>
            </thead>
            <tbody>
              {EPIC_CHEST_DROPS.map((row) => (
                <tr
                  key={row.reward}
                  className={
                    row.tone === 'superior'
                      ? 'bg-[var(--bg-superior)]'
                      : row.tone === 'epic'
                        ? 'bg-[var(--bg-epic)]'
                        : 'bg-white/5'
                  }
                >
                  <td
                    className={`rounded-l-lg px-2 py-1.5 ${
                      row.tone === 'superior'
                        ? 'text-[var(--rarity-superior)]'
                        : row.tone === 'epic'
                          ? 'text-[var(--rarity-epic)]'
                          : 'text-mh-slate-200'
                    }`}
                  >
                    {t(row.reward)}
                  </td>
                  <td className="rounded-r-lg px-2 py-1.5 text-right font-mono font-bold text-white">{t(row.chance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-mh-slate-300">
          <li>
            <strong className="text-white">{t('Guaranteed drops (“pity”):')}</strong>{' '}{t('an appearance part is guaranteed by your 20th chest without one, and Radiant Crystals by your 10th.')}
          </li>
          <li>
            {t('The guarantee can trigger at most')}{' '}<strong className="text-white">{t('2 times a day for appearance parts')}</strong>{' '}{t('and')}{' '}
            <strong className="text-white">{t('4 times for crystals')}</strong>{t(', resetting at')}{' '}<strong className="text-white">05:00</strong>.
          </li>
          <li>{t('Appearance parts you don’t own yet drop first.')}</li>
          <li>
            <strong className="text-white">{t('Tip:')}</strong>{' '}{t('Radiant monsters cannot be captured, but a capture does count as a hunt.')}
          </li>
        </ul>
      </Panel>

      <Panel title={t('Frequently asked questions')} id="faq">
        <div className="space-y-4">
          {SEASONAL_OBJECTIVES_FAQ.map((f) => (
            <div key={f.q}>
              <h3 className="text-sm font-bold text-white">{t(f.q)}</h3>
              <p className={`${p} mt-1`}>{t(f.a)}</p>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
