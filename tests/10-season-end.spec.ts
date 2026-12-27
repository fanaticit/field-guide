// ─────────────────────────────────────────────────────────────
// Season end — reminds you to run the end-of-season script.
//
// During a season, armour and weapons go up to Rarity 17 with season-only
// armour skills. When the season ends the game drops everything back to
// Rarity 14, and the site needs the same: run that season's script from
// supabase/season-end/ in the Supabase SQL editor. It caps everyone's armour
// at R14 and records the run in the season_end_runs table.
//
// Before a season ends its test is skipped. Once it has ended, the test fails
// until the script has been run, so the first test run after the season
// (for example when updating the site for the next season) says what to do.
//
// Add a line to SEASONS for each new season.
// ─────────────────────────────────────────────────────────────
import { expect, test } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { existsSync } from 'node:fs';

const SEASONS = [
  {
    season: 'S1',
    name: 'Season 1',
    // From the game's season table: Season 1 runs 24 Dec 2026 – 18 Feb 2027, 19:59 UTC.
    endsAt: '2027-02-18T19:59:00Z',
    script: 'supabase/season-end/S1_downgrade_season_rarity.sql',
  },
];

test.describe('Season end', () => {
  for (const s of SEASONS) {
    test(`${s.name}: the end-of-season script has been run once the season is over`, async () => {
      expect(existsSync(s.script), `${s.script} is missing`).toBe(true);

      const ended = Date.now() >= Date.parse(s.endsAt);
      test.skip(!ended, `${s.name} is still running (ends ${s.endsAt}).`);

      const url = process.env.VITE_SUPABASE_URL;
      const key = process.env.VITE_SUPABASE_ANON_KEY;
      expect(url && key, 'VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be set').toBeTruthy();

      const db = createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } });
      const { data, error } = await db.from('season_end_runs').select('season, ran_at').eq('season', s.season);
      expect(error?.message ?? null, 'Reading season_end_runs (is migration 20261227000001_season_end_runs.sql applied?)').toBeNull();
      expect(
        data?.length ?? 0,
        `${s.name} ended on ${s.endsAt}. Run ${s.script} in the Supabase SQL editor ` +
          `to take everyone's armour back to Rarity 14.`,
      ).toBe(1);
    });
  }
});
