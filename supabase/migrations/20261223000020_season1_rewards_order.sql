-- Season 1 appearance rewards: list Red Maple (drops from S1 Epic Chest I) before Azure Fir (Bounty Exchange).
-- Guarded: only changes a row whose sort_order is still the value from 20261223000019.
BEGIN;
UPDATE public.seasonal_appearance_rewards SET sort_order = 36, updated_at = now() WHERE id = '2051014' AND sort_order = 41;
UPDATE public.seasonal_appearance_rewards SET sort_order = 37, updated_at = now() WHERE id = '2051015' AND sort_order = 42;
UPDATE public.seasonal_appearance_rewards SET sort_order = 38, updated_at = now() WHERE id = '2051016' AND sort_order = 43;
UPDATE public.seasonal_appearance_rewards SET sort_order = 39, updated_at = now() WHERE id = '2051017' AND sort_order = 44;
UPDATE public.seasonal_appearance_rewards SET sort_order = 40, updated_at = now() WHERE id = '2051018' AND sort_order = 45;
UPDATE public.seasonal_appearance_rewards SET sort_order = 41, updated_at = now() WHERE id = '2051019' AND sort_order = 36;
UPDATE public.seasonal_appearance_rewards SET sort_order = 42, updated_at = now() WHERE id = '2051020' AND sort_order = 37;
UPDATE public.seasonal_appearance_rewards SET sort_order = 43, updated_at = now() WHERE id = '2051021' AND sort_order = 38;
UPDATE public.seasonal_appearance_rewards SET sort_order = 44, updated_at = now() WHERE id = '2051022' AND sort_order = 39;
UPDATE public.seasonal_appearance_rewards SET sort_order = 45, updated_at = now() WHERE id = '2051023' AND sort_order = 40;
COMMIT;
