#!/usr/bin/env python3
"""
Generate the meals migration from import/MHO_meals.csv.

  public.meals — one row per meal (id = game ID)
    skill_line      damage | damage_taken | healing | part_break | special | none
    skill_value     the % of the meal skill (5, 10 … ; damage_taken stored positive, e.g. 9 for -9%)
    skill_name      "Damage +5%" or the special skill's name ("Felyne Moxie")
    unlock_type     start | scroll | consume
    unlock_sources  ["Quest: An Aromatic Adventure (DR01_SQ036)", …]
    unlock_count    how many of unlock_item to eat (consume unlocks)
    cost_type       research_points | ingredients
    cost_items      [{"name": "Hot Pepper", "count": 2, "icon": "/images/comsume/ItemIcon_Pepper.png"}]

Icons are matched by file name in public/images/meals/ and public/images/comsume/.
youtube_url, notes and is_active are never overwritten, so they can be edited in Supabase.
The migration upserts and is safe to re-run after the CSV changes.

Usage:
  python3 scripts/import_mho_meals.py [--out supabase/migrations/<ts>_import_mho_meals.sql]
"""
import argparse
import csv
import datetime as dt
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSV_PATH = ROOT / "import" / "MHO_meals.csv"
PUBLIC = ROOT / "public"
ICON_DIRS = [PUBLIC / "images" / "meals", PUBLIC / "images" / "comsume"]
MIGRATIONS = ROOT / "supabase" / "migrations"

SKILL_LINES = [
    (r"^Damage Taken ([+-]?\d+(?:\.\d+)?)%$", "damage_taken"),
    (r"^Damage ([+-]?\d+(?:\.\d+)?)%$", "damage"),
    (r"^Healing ([+-]?\d+(?:\.\d+)?)%$", "healing"),
    (r"^Part Break Efficiency ([+-]?\d+(?:\.\d+)?)%$", "part_break"),
]


def build_icon_index():
    index = {}
    for d in ICON_DIRS:
        if d.exists():
            for f in d.rglob("*"):
                if f.is_file():
                    index.setdefault(f.name, "/" + f.relative_to(PUBLIC).as_posix())
    return index


def q(v):
    if v is None or v == "":
        return "NULL"
    return "'" + str(v).replace("'", "''") + "'"


def q_json(v):
    return q(json.dumps(v, ensure_ascii=False, separators=(",", ":"))) + "::JSONB"


def q_num(v):
    return "NULL" if v is None else str(v)


def inner(text, opener):
    """Text between `opener` and the last ')' — keeps nested '(…)' such as quest codes."""
    i = text.find(opener)
    if i < 0:
        return None
    rest = text[i + len(opener):]
    return rest[: rest.rfind(")")] if ")" in rest else rest


QUEST_CODE = re.compile(r"\s*\([A-Z0-9]+_[A-Z0-9]+\)")


def strip_codes(text):
    """Drop internal quest codes such as "(FR01_SQ085)"."""
    return QUEST_CODE.sub("", text).strip() if text else text


def num(s):
    f = float(s)
    return int(f) if f.is_integer() else f


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out")
    args = ap.parse_args()

    icons = build_icon_index()
    warnings = []

    def icon(path, what):
        name = (path or "").strip().split("/")[-1]
        if not name:
            return None
        if name not in icons:
            warnings.append(f"Missing icon {name} ({what})")
            return None
        return icons[name]

    meals = []
    rows = list(csv.DictReader(open(CSV_PATH, encoding="utf-8-sig", newline="")))
    for order, r in enumerate(rows, start=1):
        mid, name = r["ID"].strip(), r["Meal"].strip()

        # effects
        eff = {k.lower(): int(v) for k, v in re.findall(r"(Health|Stamina|Satiety) \+(\d+)", r["Effects"])}

        # meal skill
        skill = (r["Meal skill"] or "").strip()
        line, value, skill_name, skill_desc = "none", None, None, None
        if skill:
            for pattern, key in SKILL_LINES:
                m = re.match(pattern, skill)
                if m:
                    line, value, skill_name = key, abs(num(m.group(1))), skill
                    break
            else:
                line = "special"
                skill_name, _, skill_desc = skill.partition(":")
                skill_name, skill_desc = skill_name.strip(), skill_desc.strip() or None

        # unlock
        how = r["How to unlock"].strip()
        clean_how = strip_codes(how)
        unlock_item = (r["Unlock item"] or "").strip() or None
        unlock_count, sources = None, []
        if how.lower().startswith("known from the start"):
            utype = "start"
        elif how.startswith("Use the"):
            utype = "scroll"
            src = inner(how, "(from: ")
            sources = [s.strip() for s in src.split("; ")] if src else []
            if not unlock_item:
                m = re.match(r"Use the (.+?) \(from:", how)
                unlock_item = m.group(1) if m else None
        elif how.startswith("Consume"):
            utype = "consume"
            m = re.match(r"Consume (\d+) (.+?) to unlock", how)
            if m:
                unlock_count, unlock_item = int(m.group(1)), unlock_item or m.group(2)
            src = inner(how, "recipe (")
            if src and ": " in src:
                src = src.split(": ", 1)[1]
            sources = [s.strip() for s in src.split("; ")] if src else []
        else:
            utype = "start"
            warnings.append(f"{name}: unrecognised unlock text, stored as text only")

        # cost
        cost_icons = [c.strip() for c in (r["Cost icons"] or "").split(";")]
        items = []
        for i, part in enumerate(p.strip() for p in r["Cost"].split(";") if p.strip()):
            m = re.match(r"(.+?) x(\d+)$", part)
            if not m:
                warnings.append(f"{name}: cannot parse cost '{part}'")
                continue
            items.append({"name": m.group(1), "count": int(m.group(2)),
                          "icon": icon(cost_icons[i], f"{name} cost") if i < len(cost_icons) else None})
        is_rp = len(items) == 1 and items[0]["name"] == "Research Points"

        meals.append({
            "id": mid, "name": name, "category": r["Category"].strip() or None,
            "skill_line": line, "skill_value": value, "skill_name": skill_name, "skill_description": skill_desc,
            "skill_icon": icon(r["Skill icon"], f"{name} skill"),
            "health": eff.get("health"), "stamina": eff.get("stamina"), "satiety": eff.get("satiety"),
            "duration_min": int(r["Duration (min)"]) if r["Duration (min)"].strip() else None,
            "unlock_type": utype, "unlock_text": clean_how, "unlock_item": unlock_item,
            "unlock_item_icon": icon(r["Unlock item icon"], f"{name} unlock item"),
            "unlock_count": unlock_count, "unlock_sources": [strip_codes(x) for x in sources],
            "cost_type": "research_points" if is_rp else "ingredients",
            "research_points": items[0]["count"] if is_rp else None, "cost_items": items,
            "description": r["Description"].strip() or None,
            "icon": icon(r["Icon"], f"{name} icon"), "image": icon(r["Image"], f"{name} image"),
            "sort_order": order,
        })

    if len({m["id"] for m in meals}) != len(meals):
        sys.exit("Duplicate meal IDs in the CSV")

    cols = ["id", "name", "category", "skill_line", "skill_value", "skill_name", "skill_description", "skill_icon",
            "health", "stamina", "satiety", "duration_min", "unlock_type", "unlock_text", "unlock_item",
            "unlock_item_icon", "unlock_count", "unlock_sources", "cost_type", "research_points", "cost_items",
            "description", "icon", "image", "sort_order"]
    json_cols = {"unlock_sources", "cost_items"}
    num_cols = {"skill_value", "health", "stamina", "satiety", "duration_min", "unlock_count", "research_points", "sort_order"}

    def val(m, c):
        if c in json_cols:
            return q_json(m[c])
        if c in num_cols:
            return q_num(m[c])
        return q(m[c])

    values = ",\n".join("  (" + ", ".join(val(m, c) for c in cols) + ")" for m in meals)
    updates = ",\n".join(f"  {c} = EXCLUDED.{c}" for c in cols if c != "id")

    today = dt.datetime.now().strftime("%Y%m%d")
    seqs = [int(p.name[8:14]) for p in MIGRATIONS.glob(f"{today}*_*.sql") if p.name[8:14].isdigit()]
    stamp = f"{today}{(max(seqs) + 1 if seqs else 1):06d}"
    out = Path(args.out).resolve() if args.out else MIGRATIONS / f"{stamp}_import_mho_meals.sql"

    sql = f"""-- ============================================================
-- Migration: {out.stem.split('_')[0]} — Meals (canteen)
-- Source: import/MHO_meals.csv — generated by scripts/import_mho_meals.py
--   * public.meals: effects, meal skill (ladder + value), how to unlock, cost
--   * youtube_url, notes, is_active are never overwritten (edit them in Supabase)
--   * safe to re-run
-- ============================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.meals (
  id                TEXT        PRIMARY KEY,
  name              TEXT        NOT NULL,
  category          TEXT,
  -- damage | damage_taken | healing | part_break | special | none
  skill_line        TEXT        NOT NULL DEFAULT 'none',
  -- % of the meal skill; damage_taken stored as a positive reduction (9 = -9%)
  skill_value       NUMERIC,
  skill_name        TEXT,
  skill_description TEXT,
  skill_icon        TEXT,
  health            INTEGER,
  stamina           INTEGER,
  satiety           INTEGER,
  duration_min      INTEGER,
  -- start | scroll | consume
  unlock_type       TEXT        NOT NULL DEFAULT 'start',
  unlock_text       TEXT,
  unlock_item       TEXT,
  unlock_item_icon  TEXT,
  unlock_count      INTEGER,
  unlock_sources    JSONB       NOT NULL DEFAULT '[]',
  -- research_points | ingredients
  cost_type         TEXT        NOT NULL DEFAULT 'ingredients',
  research_points   INTEGER,
  -- [{{"name": "Hot Pepper", "count": 2, "icon": "/images/comsume/ItemIcon_Pepper.png"}}]
  cost_items        JSONB       NOT NULL DEFAULT '[]',
  description       TEXT,
  icon              TEXT,
  image             TEXT,
  youtube_url       TEXT,
  notes             TEXT,
  is_active         BOOLEAN     NOT NULL DEFAULT TRUE,
  sort_order        INTEGER     NOT NULL DEFAULT 0,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.meals DROP CONSTRAINT IF EXISTS meals_skill_line_check;
ALTER TABLE public.meals ADD CONSTRAINT meals_skill_line_check
  CHECK (skill_line IN ('damage', 'damage_taken', 'healing', 'part_break', 'special', 'none'));
ALTER TABLE public.meals DROP CONSTRAINT IF EXISTS meals_unlock_type_check;
ALTER TABLE public.meals ADD CONSTRAINT meals_unlock_type_check CHECK (unlock_type IN ('start', 'scroll', 'consume'));

CREATE INDEX IF NOT EXISTS idx_meals_skill_line ON public.meals(skill_line, skill_value);

ALTER TABLE public.meals ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "meals_select_all" ON public.meals;
CREATE POLICY "meals_select_all" ON public.meals FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "meals_admin_all" ON public.meals;
CREATE POLICY "meals_admin_all" ON public.meals FOR ALL
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

INSERT INTO public.meals ({", ".join(cols)}) VALUES
{values}
ON CONFLICT (id) DO UPDATE SET
{updates},
  updated_at = now();

COMMIT;
"""
    out.write_text(sql, encoding="utf-8")
    for w in warnings:
        print("warning:", w)
    lines = {}
    for m in meals:
        lines.setdefault(m["skill_line"], []).append(m["skill_value"])
    print(f"{len(meals)} meals -> {out.relative_to(ROOT)}")
    print("ladders:", {k: v for k, v in lines.items()})


if __name__ == "__main__":
    main()
