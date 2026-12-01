#!/usr/bin/env python3
"""
Generate the adventurer Insights migration from import/MHO_insights.json and move the insight
images from "import/image add/Insights" into public/images/insights/.

  adventurer_insight_types  the five insight types (Offensive, Survival, Support, Technique, Squad)
  adventurer_insight_sets   one row per adventurer (weapon_type 0), or per weapon for the Fated
                            Adventurer: insight item, points needed per Insight level, recommended loadouts
  adventurer_insights       the insights in each set: kind (Unique/Common), type, point cost, description

Image layout (flat, short URLs):
  MasteriesIcon/**   -> /images/insights/icons/      insight icons
  MasteryNodeIcon    -> /images/insights/nodes/      Insight level nodes (01-07 locked, 11-17 reached)
  RoleTalent         -> /images/insights/types/      insight type icons
  ItemIcon, Currency -> /images/insights/items/      insight items
  TextureBig/...     -> /images/insights/backgrounds/

Only adventurers that exist in public.adventurers are inserted. The Fated Adventurer is
public.adventurers id 'default_adventurer'; weapon type 17 (no weapon, no insight item) is skipped.
Safe to re-run: each imported set's insights are replaced.

Usage:
  python3 scripts/import_mho_insights.py [--out supabase/migrations/<ts>_import_mho_insights.sql]
"""
import argparse
import datetime as dt
import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
JSON_PATH = ROOT / "import" / "MHO_insights.json"
IMG_SRC = ROOT / "import" / "image add" / "Insights"
IMG_DST = ROOT / "public" / "images" / "insights"
MIGRATIONS = ROOT / "supabase" / "migrations"
FATED_ID = "default_adventurer"
FOLDERS = [  # (path fragment in the game export, folder under /images/insights/)
    ("/Dynamic/MasteriesIcon/", "icons"),
    ("/Dynamic/MasteryNodeIcon/", "nodes"),
    ("/Dynamic/RoleTalent/", "types"),
    ("/Dynamic/ItemIcon/", "items"),
    ("/Dynamic/CurrencyIcon/", "items"),
    ("/TextureBig/RoleTalent/", "backgrounds"),
]


def q(v):
    if v is None or v == "":
        return "NULL"
    return "'" + str(v).replace("'", "''") + "'"


def folder_for(path):
    p = "/" + path.replace("\\", "/")
    for frag, folder in FOLDERS:
        if frag in p:
            return folder
    return None


def url(path):
    """Game export path -> public URL, e.g. MHMobile/.../MasteriesIcon/Two/x.png -> /images/insights/icons/x.png"""
    if not path:
        return None
    folder = folder_for(path)
    if not folder:
        raise ValueError(f"No image folder for {path}")
    return f"/images/insights/{folder}/{path.split('/')[-1]}"


def next_stamp():
    today = dt.datetime.now().strftime("%Y%m%d")
    seqs = [int(p.name[8:14]) for p in MIGRATIONS.glob(f"{today}*_*.sql") if p.name[8:14].isdigit()]
    return f"{today}{(max(seqs) + 1 if seqs else 1):06d}"


def move_images():
    """Move every image from import/image add/Insights into public/images/insights/<folder>/."""
    moved = 0
    if not IMG_SRC.exists():
        return 0
    for f in sorted(IMG_SRC.rglob("*.png")):
        folder = folder_for(str(f.relative_to(IMG_SRC)))
        if not folder:
            print(f"  skipped (no folder): {f.relative_to(IMG_SRC)}")
            continue
        dst = IMG_DST / folder / f.name
        dst.parent.mkdir(parents=True, exist_ok=True)
        if dst.exists():
            dst.unlink()
        shutil.move(str(f), str(dst))
        moved += 1
    return moved


# Lighter WebP copies of the images the profile shows at small sizes: (folder, file, max width, max height)
WEBP = [("nodes", f"MasteryNodeIcon_{n:02d}.png", 160, 160) for n in list(range(1, 8)) + list(range(11, 18))] + [
    ("backgrounds", "Role_Talent_Image1.png", 264, 384),      # parchment insight card
    ("backgrounds", "Role_Talent_PreviewBg.png", 1400, 984),  # panel background
]


def make_webp():
    """Write .webp copies next to the PNGs (kept in sync by re-running this script)."""
    try:
        from PIL import Image
    except ImportError:
        print("  Pillow not installed: skipped WebP copies (pip install pillow)")
        return 0
    made = 0
    for folder, name, w, h in WEBP:
        src = IMG_DST / folder / name
        if not src.exists():
            continue
        im = Image.open(src).convert("RGBA")
        im.thumbnail((w, h), Image.LANCZOS)
        im.save(src.with_suffix(".webp"), "WEBP", quality=82, method=6)
        made += 1
    return made


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out")
    args = ap.parse_args()
    data = json.loads(JSON_PATH.read_text(encoding="utf-8"))
    problems = []

    types = [(t["name"], t["description"], url(t["icon"]), n) for n, t in enumerate(data["types"], start=1)]

    sets, insights = [], []
    default_points = None

    def add_set(adv_id, weapon_type, src):
        nonlocal default_points
        levels = sorted({(l["level"], l["insight_points"]) for l in src.get("levels") or []})
        points = [p for _, p in levels]
        if points:
            if len(points) != 7:
                problems.append(f"{adv_id}/{weapon_type}: expected 7 levels, got {len(points)}")
            default_points = default_points or points
        item = src.get("insight_item") or {}
        sets.append({
            "adventurer_id": adv_id, "weapon_type": weapon_type, "weapon": src.get("weapon") or None,
            "game_status": src.get("game_status") or None,
            "item_id": item.get("id"), "item_name": item.get("name"), "item_icon": url(item.get("icon")),
            "item_description": item.get("description"), "points": points,
            "loadouts": src.get("recommended_loadouts") or [],
        })
        seen = set()
        for n, c in enumerate(src["cards"], start=1):
            if c["id"] in seen:
                problems.append(f"{adv_id}/{weapon_type}: duplicate insight {c['id']}")
            seen.add(c["id"])
            if c["kind"] not in ("Unique", "Common"):
                problems.append(f"{adv_id}: unknown kind {c['kind']}")
            insights.append({
                "adventurer_id": adv_id, "weapon_type": weapon_type, "id": str(c["id"]), "name": c["name"],
                "kind": c["kind"], "type": c.get("type") or None, "description": c.get("description"),
                "markup": c.get("description_markup"), "icon": url(c.get("icon")), "buff_id": c.get("buff_id"),
                "cost": int(c["cost"]), "sort_order": n,
                # 'live' = in the game yet; only the Fated Adventurer's insights carry it, others are in game
                "is_live": bool(c.get("live", True)),
            })

    for a in data["adventurers"]:
        add_set(str(a["id"]), 0, a)
    for f in data["fated_adventurer"]:
        if not f.get("weapon") or not (f.get("insight_item") or {}).get("id"):
            continue  # weapon type 17: no weapon / insight item
        add_set(FATED_ID, int(f["weapon_type"]), f)
    for s in sets:  # Fated weapon sets only list levels once; they share the same thresholds
        if not s["points"]:
            s["points"] = default_points
    if problems:
        sys.exit("\n".join(problems))

    stamp = next_stamp()
    out = (Path(args.out) if args.out else MIGRATIONS / f"{stamp}_import_mho_insights.sql").resolve()

    type_rows = ",\n".join(f"  ({q(n)}, {q(d)}, {q(i)}, {o})" for n, d, i, o in types)
    set_rows = ",\n".join(
        f"  ({q(s['adventurer_id'])}, {s['weapon_type']}, {q(s['weapon'])}, {q(s['game_status'])}, "
        f"{q(s['item_id'])}, {q(s['item_name'])}, {q(s['item_icon'])}, {q(s['item_description'])}, "
        f"ARRAY[{', '.join(str(p) for p in s['points'])}]::int[], {q(json.dumps(s['loadouts'], ensure_ascii=False))}::jsonb)"
        for s in sets)
    ins_rows = ",\n".join(
        f"  ({q(i['adventurer_id'])}, {i['weapon_type']}, {q(i['id'])}, {q(i['name'])}, {q(i['kind'])}, {q(i['type'])}, "
        f"{q(i['description'])}, {q(i['markup'])}, {q(i['icon'])}, {q(i['buff_id'])}, {i['cost']}, {i['sort_order']}, "
        f"{'TRUE' if i['is_live'] else 'FALSE'})"
        for i in insights)

    admin = "EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')"
    policies = "\n".join(
        f"""DROP POLICY IF EXISTS "{t}_select_all" ON public.{t};
CREATE POLICY "{t}_select_all" ON public.{t} FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "{t}_admin_all" ON public.{t};
CREATE POLICY "{t}_admin_all" ON public.{t} FOR ALL USING ({admin}) WITH CHECK ({admin});"""
        for t in ("adventurer_insight_types", "adventurer_insight_sets", "adventurer_insights"))

    sql = f"""-- ============================================================
-- Migration: {out.stem.split('_')[0]} — Adventurer Insights
-- Source: import/MHO_insights.json — generated by scripts/import_mho_insights.py
--   * adventurer_insight_types: Offensive / Survival / Support / Technique / Squad
--   * adventurer_insight_sets: per adventurer (weapon_type 0) or per Fated Adventurer weapon:
--       insight item, Insight Points needed for Lv 1-7 (level_points), recommended loadouts
--   * adventurer_insights: each insight's kind, type, point cost, description and is_live (in the game yet)
--   * only adventurers in public.adventurers; safe to re-run (each imported set's insights are replaced)
-- ============================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.adventurer_insight_types (
  name        TEXT    PRIMARY KEY,
  description TEXT,
  icon        TEXT,
  sort_order  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.adventurer_insight_sets (
  adventurer_id        TEXT    NOT NULL REFERENCES public.adventurers(id) ON UPDATE CASCADE ON DELETE CASCADE,
  weapon_type          INTEGER NOT NULL DEFAULT 0,  -- 0 = the adventurer's own set; Fated Adventurer: game weapon type
  weapon               TEXT,
  game_status          TEXT,
  item_id              TEXT,
  item_name            TEXT,
  item_icon            TEXT,
  item_description     TEXT,
  level_points         INTEGER[] NOT NULL,          -- Insight Points needed for Lv 1..7
  recommended_loadouts JSONB   NOT NULL DEFAULT '[]'::jsonb,
  PRIMARY KEY (adventurer_id, weapon_type)
);

CREATE TABLE IF NOT EXISTS public.adventurer_insights (
  adventurer_id      TEXT    NOT NULL,
  weapon_type        INTEGER NOT NULL DEFAULT 0,
  id                 TEXT    NOT NULL,
  name               TEXT    NOT NULL,
  kind               TEXT    NOT NULL CHECK (kind IN ('Unique', 'Common')),
  type               TEXT    REFERENCES public.adventurer_insight_types(name) ON UPDATE CASCADE ON DELETE SET NULL,
  description        TEXT,
  description_markup TEXT,
  icon               TEXT,
  buff_id            TEXT,
  cost               INTEGER NOT NULL DEFAULT 0,    -- Insight Points; Common insights are free from Lv 7
  sort_order         INTEGER NOT NULL DEFAULT 0,
  is_live            BOOLEAN NOT NULL DEFAULT TRUE, -- FALSE = not in the game yet (shown only with spoilers on)
  PRIMARY KEY (adventurer_id, weapon_type, id),
  FOREIGN KEY (adventurer_id, weapon_type)
    REFERENCES public.adventurer_insight_sets(adventurer_id, weapon_type) ON UPDATE CASCADE ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_adventurer_insights_adventurer ON public.adventurer_insights(adventurer_id);
-- Added after the first import: whether the insight is in the game yet
ALTER TABLE public.adventurer_insights ADD COLUMN IF NOT EXISTS is_live BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE public.adventurer_insight_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adventurer_insight_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adventurer_insights ENABLE ROW LEVEL SECURITY;

{policies}

INSERT INTO public.adventurer_insight_types (name, description, icon, sort_order) VALUES
{type_rows}
ON CONFLICT (name) DO UPDATE SET
  description = EXCLUDED.description, icon = EXCLUDED.icon, sort_order = EXCLUDED.sort_order;

CREATE TEMP TABLE _insight_sets (
  adventurer_id TEXT, weapon_type INTEGER, weapon TEXT, game_status TEXT, item_id TEXT, item_name TEXT,
  item_icon TEXT, item_description TEXT, level_points INTEGER[], recommended_loadouts JSONB
) ON COMMIT DROP;
INSERT INTO _insight_sets VALUES
{set_rows};

CREATE TEMP TABLE _insights (
  adventurer_id TEXT, weapon_type INTEGER, id TEXT, name TEXT, kind TEXT, type TEXT, description TEXT,
  description_markup TEXT, icon TEXT, buff_id TEXT, cost INTEGER, sort_order INTEGER, is_live BOOLEAN
) ON COMMIT DROP;
INSERT INTO _insights VALUES
{ins_rows};

INSERT INTO public.adventurer_insight_sets
  (adventurer_id, weapon_type, weapon, game_status, item_id, item_name, item_icon, item_description,
   level_points, recommended_loadouts)
SELECT s.* FROM _insight_sets s
WHERE EXISTS (SELECT 1 FROM public.adventurers a WHERE a.id = s.adventurer_id)
ON CONFLICT (adventurer_id, weapon_type) DO UPDATE SET
  weapon = EXCLUDED.weapon, game_status = EXCLUDED.game_status, item_id = EXCLUDED.item_id,
  item_name = EXCLUDED.item_name, item_icon = EXCLUDED.item_icon, item_description = EXCLUDED.item_description,
  level_points = EXCLUDED.level_points, recommended_loadouts = EXCLUDED.recommended_loadouts;

-- Replace the insights of every imported set
DELETE FROM public.adventurer_insights i
USING _insight_sets s
WHERE i.adventurer_id = s.adventurer_id AND i.weapon_type = s.weapon_type;

INSERT INTO public.adventurer_insights
  (adventurer_id, weapon_type, id, name, kind, type, description, description_markup, icon, buff_id, cost, sort_order, is_live)
SELECT i.* FROM _insights i
WHERE EXISTS (SELECT 1 FROM public.adventurer_insight_sets s
              WHERE s.adventurer_id = i.adventurer_id AND s.weapon_type = i.weapon_type);

COMMIT;
"""
    out.write_text(sql, encoding="utf-8")
    moved = move_images()
    webp = make_webp()
    print(f"{len(types)} types, {len(sets)} sets, {len(insights)} insights, {moved} images moved, "
          f"{webp} WebP copies -> {out.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
