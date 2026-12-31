#!/usr/bin/env python3
"""Generate an incremental migration for the visage cards from import/MHO_visages.json.

public.visages holds one row per monster (id = the Fine card's id); the per-quality cards in the export
are folded into that row the same way 20261104000001_import_mho_visages did.

What it writes (only the differences with the database as it is now):
  * new visages are inserted (monster_id / monster_type are looked up by monster name when the migration runs)
  * existing visages: name, points (capacity), ink_types, core_effect and base_effect_pools follow the game;
  * season-limited core effects (core_effect_season_limit in the export, the game's "Season 0 only"):
    core_effect_season / core_effect_season_starts_at / core_effect_season_ends_at follow the game;
    every UPDATE only applies while the column still holds the value read from the database, so an edit
    made in between is kept
  * release status: a visage whose monster's first hunt (import/MHO_season_schedule.csv) starts after
    --today is a spoiler ("Coming <date> UTC"); a visage with no card that can be obtained is not_in_game;
    everything else is in_game
  * set bonuses (public.skills, is_set_bonus): new sets are inserted ("Ink of X" -> ink_of_x, any other
    set -> its name as a key, e.g. lord_of_the_storm). The descriptions of existing sets are hand-edited,
    so they are only replaced when the numbers in a tier change or a tier is added/removed
  * a visage whose monster is not in public.monsters gets a monster row copied from the base monster
    (e.g. "Radiant Vespoid" from "Vespoid"), like Pitcher Atecoli in 20261104000001

Safe for user data:
  * nothing is ever deleted; visages missing from the export are only listed in the header
  * max_levels, name_ja, notes, monster_type, sort_order and is_active of existing visages are left alone

The database is read from a JSON file (--db-json) with this shape, exported read-only with:
  select json_build_object(
    'visages', (select json_agg(v) from (select id,name,monster_id,monster_type,points,ink_types,is_active,
                core_effect,sort_order,max_levels,status,status_reason,is_spoiler,base_effect_pools,
                core_effect_season,core_effect_season_starts_at,core_effect_season_ends_at
                from public.visages) v),
    'monsters', (select json_agg(m) from (select id,name,tier,is_radiant,is_variant,parent_id,icon,status,
                status_reason,is_spoiler from public.monsters) m),
    'set_skills', (select json_agg(s) from (select id,name,category,max_levels,set_thresholds,is_active
                from public.skills where is_set_bonus) s))

Usage:
  python scripts/update_mho_visages.py --db-json db.json --today 2026-12-25 --out supabase/migrations/<ts>_update_mho_visages.sql
"""
import argparse
import collections
import csv
import datetime as dt
import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
IMPORT = ROOT / "import"
PUBLIC = ROOT / "public"
QUALITIES = ["Fine", "Rare", "Epic", "Superior"]
# max_levels by (monster_type, points), as the existing rows have them: [Fine, Rare, Epic, Superior, Superior+]
MAX_LEVELS = {("large", 3): [5, 6, 7, 8, 8], ("large", 4): [1, 2, 3, 4, 4], ("small", 1): [9, 10, 11, 12, 12]}
SET_CATEGORY = {"lord_of_the_storm": "attack", "unyielding_destroyer": "attack"}


def q(v):
    if v is None:
        return "NULL"
    if isinstance(v, bool):
        return "TRUE" if v else "FALSE"
    if isinstance(v, int):
        return str(v)
    if isinstance(v, (list, tuple)):
        return "ARRAY[" + ", ".join(q(x) for x in v) + "]::text[]"
    return "'" + str(v).replace("'", "''") + "'"


def qj(v):
    return "NULL" if v is None else q(json.dumps(v, ensure_ascii=False, separators=(",", ":"))) + "::jsonb"


def slug(name):
    return re.sub(r"[^a-z0-9]+", "_", name.lower().replace("'", "")).strip("_")


def ink_key(set_name):
    """'Ink of Flames' -> 'flames'; "Kushala Daora's Tempest" -> 'kushala_daoras_tempest'"""
    return set_name[7:].lower() if set_name.startswith("Ink of ") else slug(set_name)


def skill_id(set_name):
    return "ink_of_" + set_name[7:].lower() if set_name.startswith("Ink of ") else slug(set_name)


def numbers(text):
    return re.findall(r"\d+(?:\.\d+)?", text or "")


def first_hunts():
    """monster name -> earliest first-hunt start (UTC 'YYYY-MM-DD HH:MM')"""
    out = {}
    p = IMPORT / "MHO_season_schedule.csv"
    if p.exists():
        for r in csv.DictReader(p.open(encoding="utf-8-sig")):
            if r.get("Entry") == "Elder dragon" and r.get("Name") and r.get("Start (UTC)"):
                out[r["Name"].strip()] = min(out.get(r["Name"].strip(), "9999"), r["Start (UTC)"].strip())
    return out


def monster_name(visage_monster):
    """'Umbral Ruger Aidal α' -> 'Umbral Ruger Aidal' (the α / β cards belong to one monster)"""
    return re.sub(r"\s+[αβ]$", "", visage_monster).strip()


def tiers_for(s):
    """Set tiers -> set_thresholds; of two tiers with the same piece count the current one (no 'S0 only') wins"""
    by_pieces = collections.OrderedDict()
    for t in s["tiers"]:
        text = t["effect"].replace("(S0 only)", "(Season 0 only)").strip()
        p = int(t["pieces"])
        if p not in by_pieces or ("Season 0 only" in by_pieces[p] and "Season 0 only" not in text):
            by_pieces[p] = text
    return [{"pieces": p, "description": d, "granted_skill_id": None, "granted_skill_level": 1}
            for p, d in sorted(by_pieces.items())]


def season_limit(upper):
    """-> (season, starts_at, ends_at) of the first season-limited core effect, or (None, None, None).
    The export writes 'YYYY-MM-DD HH:MM' (UTC); the end is the last second of that minute."""
    for c in upper:
        sl = c.get("core_effect_season_limit")
        if sl and sl.get("season") is not None:
            a, b = (sl.get("starts_utc") or "").strip(), (sl.get("ends_utc") or "").strip()
            return (int(sl["season"]), f"{a}:00+00" if a else None, f"{b}:59+00" if b else None)
    return (None, None, None)


def same_time(old, new):
    """Compare a timestamptz from the database ('2026-12-24T19:59:59+00:00') with '2026-12-24 19:59:59+00'."""
    def norm(v):
        if not v:
            return None
        v = str(v).replace("T", " ").replace("Z", "+00")
        v = re.sub(r"\.\d+", "", v)
        return re.sub(r"\+00(:00)?$", "", v)
    return norm(old) == norm(new)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--out", required=True, help="new migration file (never an existing one)")
    ap.add_argument("--db-json", required=True, help="current database rows (see the docstring)")
    ap.add_argument("--today", default=os.environ.get("MHO_TODAY") or dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d"))
    args = ap.parse_args()
    out = Path(args.out)
    if not out.is_absolute():
        out = Path.cwd() / out
    if out.exists():
        sys.exit(f"{out} already exists - pick a new migration name so applied migrations are never rewritten")
    cutoff = args.today + " 23:59"

    exp = json.loads((IMPORT / "MHO_visages.json").read_text(encoding="utf-8"))
    state = json.loads(Path(args.db_json).read_text(encoding="utf-8"))
    db = {v["id"]: v for v in state["visages"]}
    mons_by_name = collections.defaultdict(list)
    for m in state["monsters"]:
        mons_by_name[m["name"].lower()].append(m)
    set_skills = {s["id"]: s for s in state["set_skills"]}
    hunts = first_hunts()

    cards = collections.OrderedDict()
    for c in exp["visages"]:
        if str(c.get("debug") or "").strip():
            continue
        cards.setdefault(c["monster"], []).append(c)

    # ── fold the cards into one row per monster ──
    model = collections.OrderedDict()
    for mon, cs in cards.items():
        cs = sorted(cs, key=lambda c: QUALITIES.index(c["quality"]) if c["quality"] in QUALITIES else 9)
        fine = next((c for c in cs if c["quality"] == "Fine"), cs[0])
        upper = [c for c in cs if c["quality"] != "Fine"]
        core = next((re.sub(r"\s+", " ", c["core_effect"]).strip() for c in upper if (c.get("core_effect") or "").strip()), None)
        pools = {c["quality"].lower(): c["base_effect_pools"][0] for c in upper if c.get("base_effect_pools")}
        sets = [s["name"] for s in fine.get("sets") or []]
        base = monster_name(mon)
        start = hunts.get(base)
        if start and start > cutoff:
            status = ("not_in_game", f"Coming {start} UTC", True)
        elif not any(c.get("game_status") == "In game" for c in cs):
            status = ("not_in_game", cs[0].get("game_status") or "Not released", False)
        else:
            status = ("in_game", None, False)
        model[str(fine["id"])] = {
            "name": mon, "monster": base, "points": int(fine["capacity"]),
            "ink_types": [ink_key(s) for s in sets], "core_effect": core, "base_effect_pools": pools or None,
            "status": status, "icon": fine.get("icon"), "first_hunt": start,
            "season": season_limit(upper),
        }

    L, notes = [], []
    # ── 1. monsters missing for new visages ──
    new_monsters = []
    for vid, m in model.items():
        if vid in db or mons_by_name.get(m["monster"].lower()):
            continue
        if not m["monster"].lower().startswith("radiant "):
            notes.append(f"--   {vid} {m['name']}: no monster '{m['monster']}' - monster_id stays empty")
            continue
        parent = sorted(mons_by_name.get(m["monster"][8:].lower(), []), key=lambda x: x["id"])
        if not parent:
            notes.append(f"--   {vid} {m['name']}: no base monster to copy - monster_id stays empty")
            continue
        p = parent[0]
        new_id = p["id"][:-2] + "10"
        icon_file = (m["icon"] or "").rsplit("/", 1)[-1]
        icon = f"/images/monsters/{icon_file}" if icon_file and (PUBLIC / "images" / "monsters" / icon_file).is_file() else None
        new_monsters.append((new_id, m["monster"], p["id"], icon))

    # ── 2. set bonuses ──
    set_sql = []
    for s in exp.get("sets") or []:
        if s["name"] == "Test Loadout" or not any(s["name"] in (x.get("name") for x in c.get("sets") or [])
                                                    for cs in cards.values() for c in cs):
            continue
        sid, th = skill_id(s["name"]), tiers_for(s)
        cur = set_skills.get(sid)
        if cur is None:
            set_sql.append(
                "INSERT INTO public.skills (id, name, category, max_levels, level, is_set_bonus, set_thresholds, is_active, game_status)\n"
                f"VALUES ({q(sid)}, {q(s['name'])}, {q(SET_CATEGORY.get(sid, 'attack'))}, {len(th)}, 1, TRUE, {qj(th)}, TRUE, 'In game')\n"
                "ON CONFLICT (id) DO NOTHING;")
            continue
        old = cur.get("set_thresholds") or []
        same = (len(old) == len(th) and all(isinstance(o, dict) and o.get("pieces") == t["pieces"]
                                            and numbers(o.get("description")) == numbers(t["description"])
                                            for o, t in zip(old, th)))
        if not same:
            set_sql.append(f"UPDATE public.skills SET set_thresholds = {qj(th)}, max_levels = {len(th)}, updated_at = now()\n"
                           f"WHERE id = {q(sid)} AND set_thresholds = {qj(old)};  -- {s['name']}: tiers changed")

    # ── 3. visages ──
    inserts, updates, counts = [], [], collections.Counter()
    sort_next = max((v.get("sort_order") or 0) for v in db.values()) + 1 if db else 1
    for vid, m in model.items():
        d = db.get(vid)
        st = m["status"]
        if d is None:
            mtype_guess = "small" if m["points"] == 1 else "large"
            ml = MAX_LEVELS.get((mtype_guess, m["points"]), [])
            inserts.append(
                f"  ({q(vid)}, {q(m['name'])}, {q(m['monster'])}, {m['points']}, ARRAY{ml}::int[], {q(m['ink_types'])}, "
                f"{q(m['core_effect'])}, {qj(m['base_effect_pools'])}, {sort_next}, {q(st[0])}, {q(st[1])}, {q(st[2])})")
            sort_next += 1
            counts["new"] += 1
            se, sa, sb = m["season"]
            if se is not None:
                updates.append(f"UPDATE public.visages SET core_effect_season = {q(se)}, core_effect_season_starts_at = {q(sa)}, "
                               f"core_effect_season_ends_at = {q(sb)} WHERE id = {q(vid)};  -- {m['name']} (new): Season {se} only")
            continue
        for col, new in (("name", m["name"]), ("points", m["points"]), ("ink_types", m["ink_types"]),
                         ("core_effect", m["core_effect"]), ("base_effect_pools", m["base_effect_pools"])):
            old = d.get(col)
            if (old or None) == (new or None):
                continue
            qq = qj if col == "base_effect_pools" else q
            updates.append(f"UPDATE public.visages SET {col} = {qq(new)}, updated_at = now() "
                           f"WHERE id = {q(vid)} AND {col} IS NOT DISTINCT FROM {qq(old)};  -- {d['name']}")
            counts[col] += 1
        se, sa, sb = m["season"]
        if (d.get("core_effect_season") != se or not same_time(d.get("core_effect_season_starts_at"), sa)
                or not same_time(d.get("core_effect_season_ends_at"), sb)):
            updates.append(f"UPDATE public.visages SET core_effect_season = {q(se)}, core_effect_season_starts_at = {q(sa)}, "
                           f"core_effect_season_ends_at = {q(sb)}, updated_at = now() WHERE id = {q(vid)};  -- {d['name']}: "
                           + (f"core effect works in Season {se} only" if se is not None else "core effect no longer season-limited"))
            counts["core_effect_season"] += 1
        if (d.get("status"), d.get("status_reason"), bool(d.get("is_spoiler"))) != st:
            updates.append(f"UPDATE public.visages SET status = {q(st[0])}, status_reason = {q(st[1])}, is_spoiler = {q(st[2])}, "
                           f"updated_at = now() WHERE id = {q(vid)};  -- {d['name']}")
            counts["status"] += 1
    missing = [f"--   {k} {v['name']}" for k, v in db.items() if k not in model]

    stamp = out.stem.split("_", 1)[0]
    L += [
        "-- ============================================================",
        f"-- Migration: {stamp} — Visage update (incremental)",
        "-- Source: import/MHO_visages.json (+ import/MHO_season_schedule.csv for release dates)",
        "-- Generated by scripts/update_mho_visages.py",
        f"--   release cut-off: {args.today} (UTC); later first hunts stay spoilers",
        f"--   new visages: {counts['new']} | changed: " + ", ".join(f"{k} {v}" for k, v in counts.items() if k != "new"),
        f"--   new monster rows: {len(new_monsters)} | set bonus statements: {len(set_sql)}",
        "-- Nothing is deleted; existing rows keep max_levels, name_ja, notes, monster_type and sort_order.",
        "-- ============================================================",
    ]
    if missing:
        L += ["-- In the database but not in the export (left as they are):"] + missing
    if notes:
        L += ["-- Notes:"] + notes
    L += ["", "BEGIN;", ""]
    if new_monsters:
        L.append("-- ── Monsters for new visages (copied from the base monster) ──")
        for new_id, name, parent_id, icon in new_monsters:
            L.append(
                "INSERT INTO public.monsters (id, name, name_ja, species, tier, elements, weaknesses, is_variant, parent_id,\n"
                "  is_radiant, is_active, icon, sketch, notes, sort_order, status, status_reason, is_spoiler)\n"
                f"SELECT {q(new_id)}, {q(name)}, NULL, species, tier, elements, weaknesses, TRUE, id, TRUE, is_active,\n"
                f"  COALESCE({q(icon)}, icon), NULL, notes, sort_order, status, status_reason, is_spoiler\n"
                f"FROM public.monsters WHERE id = {q(parent_id)}\n"
                "ON CONFLICT (id) DO NOTHING;")
        L.append("")
    if set_sql:
        L += ["-- ── Set bonuses ──"] + set_sql + [""]
    if inserts:
        L += [
            "-- ── New visages ──",
            "CREATE TEMP TABLE _visage_new (id TEXT, name TEXT, monster_name TEXT, points INTEGER, max_levels INTEGER[],",
            "  ink_types TEXT[], core_effect TEXT, base_effect_pools JSONB, sort_order INTEGER, status TEXT,",
            "  status_reason TEXT, is_spoiler BOOLEAN) ON COMMIT DROP;",
            "INSERT INTO _visage_new VALUES",
            ",\n".join(inserts) + ";",
            "",
            "INSERT INTO public.visages (id, name, monster_id, monster_type, points, max_levels, ink_types, core_effect,",
            "  base_effect_pools, is_active, notes, sort_order, status, status_reason, is_spoiler)",
            "SELECT n.id, n.name, m.id, CASE WHEN m.tier = 'small' THEN 'small' ELSE 'large' END, n.points, n.max_levels,",
            "  n.ink_types, n.core_effect, n.base_effect_pools, TRUE, '[]', n.sort_order, n.status, n.status_reason, n.is_spoiler",
            "FROM _visage_new n",
            "LEFT JOIN LATERAL (SELECT id, tier FROM public.monsters WHERE lower(name) = lower(n.monster_name)",
            "                   ORDER BY is_radiant, id LIMIT 1) m ON TRUE",
            "ON CONFLICT (id) DO NOTHING;",
            "",
        ]
    if updates:
        L += ["-- ── Changed visages ──"] + updates + [""]
    L += ["COMMIT;", ""]
    out.write_text("\n".join(L), encoding="utf-8")
    print(json.dumps({"out": str(out), "new_visages": counts["new"], "changes": dict(counts),
                      "new_monsters": [n[:2] for n in new_monsters], "set_statements": len(set_sql),
                      "missing_from_export": len(missing), "notes": notes}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
