import { useT } from '../../i18n/useT';
// The Anonymous Request rules, from the game's own text and tables.
export default function RulesPanel() {
  const t = useT();
  return (
    <section className="mho-panel flex flex-col gap-3 px-4 py-4 text-[12px] leading-relaxed text-mh-slate-300">
      <h2 className="font-display text-sm font-bold uppercase tracking-wide text-white">
        <span className="text-[var(--theme-accent)]">❖</span>{' '}{t('The rules')}
      </h2>
      <p className="text-[11px] text-mh-slate-500">{t('From the game’s own text and tables. The drop rates are Season 0’s; Season 1’s chest table isn’t in the game files yet.')}</p>
      <ul className="list-disc space-y-1.5 pl-5">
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
        <table className="w-full max-w-xl border-separate border-spacing-y-1 text-[11px]">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-wider text-mh-slate-500">
              <th className="px-2 font-semibold">{t('Reward set')}</th>
              <th className="px-2 text-right font-semibold">{t('Chance')}</th>
            </tr>
          </thead>
          <tbody>
            <tr className="bg-[var(--bg-superior)]">
              <td className="rounded-l-lg px-2 py-1.5 text-[var(--rarity-superior)]">{t('Season appearance part + Radiant Coin ×100 + 200,000 zenny')}</td>
              <td className="rounded-r-lg px-2 py-1.5 text-right font-mono font-bold text-white">7.7%</td>
            </tr>
            <tr className="bg-[var(--bg-epic)]">
              <td className="rounded-l-lg px-2 py-1.5 text-[var(--rarity-epic)]">{t('Radiant Crystal ×2 + Radiant Coin ×20 + 30,000 zenny')}</td>
              <td className="rounded-r-lg px-2 py-1.5 text-right font-mono font-bold text-white">16.7%</td>
            </tr>
            <tr className="bg-white/5">
              <td className="rounded-l-lg px-2 py-1.5">{t('Surprise Gift Box + 2,000 zenny')}</td>
              <td className="rounded-r-lg px-2 py-1.5 text-right font-mono font-bold text-white">75.6%</td>
            </tr>
          </tbody>
        </table>
      </div>
      <ul className="list-disc space-y-1.5 pl-5">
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
    </section>
  );
}
