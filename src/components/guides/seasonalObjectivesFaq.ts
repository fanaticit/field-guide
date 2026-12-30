import { msg } from '../../i18n/translate';
// ─────────────────────────────────────────────────────────────
// FAQ & drop-rate data for Seasonal › Objectives (/seasonal/objectives/).
// Shown visibly in SeasonalObjectivesGuide and sent to search engines
// as FAQPage JSON-LD.
// ─────────────────────────────────────────────────────────────

export const EPIC_CHEST_DROPS: { reward: string; chance: string; tone: 'superior' | 'epic' | 'common' }[] = [
  { reward: 'Season appearance part + Radiant Coin ×100 + 200,000 zenny', chance: '7.7%', tone: 'superior' },
  { reward: 'Radiant Crystal ×2 + Radiant Coin ×20 + 30,000 zenny', chance: '16.7%', tone: 'epic' },
  { reward: 'Surprise Gift Box + 2,000 zenny', chance: '75.6%', tone: 'common' },
];

export const SEASONAL_OBJECTIVES_FAQ: { q: string; a: string }[] = [
  {
    q: msg('How many Anonymous Requests can I hold at once in Monster Hunter Outlanders?'),
    a: 'You can hold at most 10 Anonymous Requests at the same time. Each letter gives one quest straight away when you buy it; for a field quest, the game needs a suitable monster on your current map, otherwise it tells you to wait for tomorrow’s refresh.',
  },
  {
    q: msg('Can you complete multiple Anonymous Requests in the same hunt?'),
    a: 'Yes. Anonymous Requests stack when they share a hunt target—such as the same monster, the same species, or any Radiant monster—in the same region and with a matching weapon type. The tracker groups your 10 held quests into the fewest hunts and flags duplicates automatically.',
  },
  {
    q: msg('What are the Epic Chest drop rates for Anonymous Requests in Monster Hunter Outlanders?'),
    a: 'Every completed Anonymous Request awards one Epic Chest for the current season (S1 Epic Chest I in the first half of Season 1, Chest II in the second half). In Season 0 each chest rolled one reward set: 7.7% for a Season appearance part + 100 Radiant Coins + 200,000 zenny; 16.7% for 2 Radiant Crystals + 20 Radiant Coins + 30,000 zenny; or 75.6% for a Surprise Gift Box + 2,000 zenny. Season 1’s chest table isn’t in the game files yet.',
  },
  {
    q: msg('How do the daily guaranteed drops (pity) work for Anonymous Requests?'),
    a: 'A Season appearance part is guaranteed by your 20th chest without one, and Radiant Crystals are guaranteed by your 10th chest without them. The guarantee can trigger up to 2 times per day for appearance parts and 4 times per day for Radiant Crystals, resetting daily at 05:00. Appearance parts you do not own yet drop first.',
  },
  {
    q: msg('Can you capture Radiant monsters for Anonymous Requests?'),
    a: 'No. Radiant monsters cannot be captured in Monster Hunter Outlanders, so Radiant requests must be completed by hunting. For non-Radiant monsters, capturing a monster also counts as a hunt.',
  },
];
