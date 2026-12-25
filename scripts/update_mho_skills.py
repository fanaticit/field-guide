#!/usr/bin/env python3
"""Generate an incremental migration for public.skills from import/MHO_skills.csv.

Compares the export with what is in the database now and writes only the differences:
  * new skill levels are inserted (INSERT ... ON CONFLICT (id) DO NOTHING)
  * changed columns on existing skill levels are updated

Safe for user data and linked tables:
  * never deletes, so skill_effects and weapon_focus_skills (which cascade from skills) are never touched
  * set bonus rows (is_set_bonus = TRUE) are never touched
  * each changed column only updates while it still holds the value the database had when this was
    generated, so an admin edit made in between is kept
  * skill levels in the database but not in the export are only listed in the header

Rows are built exactly like the old import_mho_skills.py: id = Entry ID, max_levels per skill group,
is_active = in game and used by armour, set bonuses or weapon Apex effects, icon = /images/skills/ItemIcon/<file>.
A skill whose icon file is not in public/images/skills/ItemIcon yet is listed and left out.

The current rows are read with the public anon key from .env / .env.local (read only), or from a JSON file
of rows (--db-json).

Usage:
  python scripts/update_mho_skills.py --out supabase/migrations/<ts>_update_mho_skills.sql
"""
import argparse
import csv
import datetime as dt
import json
import os
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSV_PATH = ROOT / "import" / "MHO_skills.csv"
TYPES_CSV_PATH = ROOT / "import" / "MHO_skill_types.csv"
ICON_DIR = ROOT / "public" / "images" / "skills" / "ItemIcon"
ICON_URL_PREFIX = "/images/skills/ItemIcon/"
# Trigger metadata worked out by the data builder. A new export can lose some of it (e.g. when the game moves a
# skill onto a shared placeholder buff), so a filled-in value is never replaced by an empty one.
METADATA = {"skill_description", "active", "trigger", "trigger_note", "conditions", "duration_s"}
COLUMNS = ["name", "category", "level", "max_levels", "is_active", "icon", "description", "skill_type_id",
           "game_status", "is_debug", "skill_description", "active", "trigger", "trigger_note", "conditions", "duration_s"]


def sql_str(value):
    if value is None or value == "":
        return "NULL"
    return "'" + value.replace("'", "''") + "'"


def sql_num(value):
    if value is None or value == "":
        return "NULL"
    return str(value)


def load_rows():
    with open(CSV_PATH, encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))

    types_by_id = {}
    if TYPES_CSV_PATH.exists():
        with open(TYPES_CSV_PATH, encoding="utf-8-sig", newline="") as f:
            for r in csv.DictReader(f):
                tid = r.get("Skill type ID", "").strip()
                if tid:
                    types_by_id[tid] = r

    return rows, types_by_id


def group_skills(rows):
    """Rows of one skill are not always adjacent in the CSV, so a row joins the
    open group of the same name that is waiting for its level; if several are
    waiting (same-named skills), the one with the closest Entry ID wins."""
    groups = []
    for row in rows:
        level = int(row["Level"])
        candidates = [
            g
            for g in groups
            if g[0]["Skill"] == row["Skill"] and int(g[-1]["Level"]) + 1 == level
        ]
        if candidates:
            target = min(
                candidates,
                key=lambda g: abs(int(g[-1]["Entry ID"]) - int(row["Entry ID"])),
            )
            target.append(row)
        else:
            groups.append([row])
    return groups


def load_active_criteria(all_skills):
    """Identifies skills that appear on armour pieces & upgrades or weapons."""
    # 1. Weapon skills from MHO_weapons.json
    weapon_names = set()
    weapons_json = ROOT / "import" / "MHO_weapons.json"
    if weapons_json.exists():
        with open(weapons_json, encoding="utf-8") as f:
            for w in json.load(f):
                if w.get("legendary_intrinsic_effect"):
                    weapon_names.add(w["legendary_intrinsic_effect"]["name"])
                for slot in w.get("legendary_awakening_slots", []):
                    for opt in slot:
                        weapon_names.add(opt)

    # 2. Armour skills from MHO_armour.json, MHO_armour_upgrades.json, MHO_armour.csv
    direct_ids = set()
    armour_json = ROOT / "import" / "MHO_armour.json"
    if armour_json.exists():
        with open(armour_json, encoding="utf-8") as f:
            for a in json.load(f):
                for r in a.get("skills_by_rarity", []):
                    for s in r.get("skills", []):
                        direct_ids.add(str(s["id"]))

    armour_upgrades_json = ROOT / "import" / "MHO_armour_upgrades.json"
    if armour_upgrades_json.exists():
        with open(armour_upgrades_json, encoding="utf-8") as f:
            for a in json.load(f):
                for u in a.get("skill_unlocks", []):
                    for c in u.get("changes", []):
                        direct_ids.add(str(c["id"]))
                for r in a.get("rarities", []):
                    for s in r.get("skills", []):
                        direct_ids.add(str(s["id"]))

    armour_csv = ROOT / "import" / "MHO_armour.csv"
    if armour_csv.exists():
        with open(armour_csv, encoding="utf-8-sig") as f:
            for row in csv.DictReader(f):
                sb = row.get("Set bonus", "").strip()
                if sb:
                    m = re.fullmatch(r"(\d+)pc: (.+?) \+(\d+)", sb)
                    if m:
                        sname, slevel = m.group(2), int(m.group(3))
                        for sk in all_skills:
                            if sk["Skill"] == sname and int(sk["Level"]) == slevel:
                                direct_ids.add(sk["Entry ID"].strip())
                                break

    active_type_ids = set()
    for sk in all_skills:
        if sk["Entry ID"].strip() in direct_ids and sk.get("Skill type ID", "").strip():
            active_type_ids.add(sk["Skill type ID"].strip())

    return active_type_ids, weapon_names, direct_ids


def build_records(groups, active_type_ids, weapon_names, direct_ids, types_by_id):
    records = []
    for group in groups:
        first = group[0]
        max_level = max(int(r["Level"]) for r in group)
        for r in group:
            category = (r["Category"] or first["Category"]).strip()
            icon_file = (r["Icon"] or first["Icon"]).strip().split("/")[-1]

            tid_str = r.get("Skill type ID", "").strip()
            skill_type_id = int(tid_str) if tid_str else None
            game_status = r.get("Status", "").strip() or "In game"
            is_debug = bool(r.get("Debug", "").strip().lower() == "yes" or game_status != "In game")

            # Active if in game AND (skill type is on armour OR direct ID on armour OR weapon effect name)
            is_active = (not is_debug) and (
                (tid_str and tid_str in active_type_ids)
                or (r["Entry ID"].strip() in direct_ids)
                or (r["Skill"].strip() in weapon_names)
            )

            # Metadata with fallback to skill type
            trow = types_by_id.get(tid_str, {})
            skill_description = (r.get("Skill description") or trow.get("Description") or "").strip() or None
            active = (r.get("Active") or trow.get("Active") or "").strip() or None
            trigger = (r.get("Trigger") or trow.get("Trigger") or "").strip() or None
            trigger_note = (r.get("Trigger note") or trow.get("Trigger note") or "").strip() or None
            conditions = (r.get("Conditions") or trow.get("Conditions") or "").strip() or None

            dur_str = (r.get("Duration (s)") or trow.get("Duration (s)") or "").strip()
            duration_s = None
            if dur_str:
                try:
                    f_val = float(dur_str)
                    duration_s = int(f_val) if f_val.is_integer() else f_val
                except ValueError:
                    duration_s = None

            records.append(
                {
                    "id": r["Entry ID"].strip(),
                    "name": r["Skill"].strip(),
                    "level": int(r["Level"]),
                    "max_levels": max_level,
                    "category": category or "general",
                    "icon": ICON_URL_PREFIX + icon_file,
                    "description": r["Description"].strip(),
                    "skill_type_id": skill_type_id,
                    "game_status": game_status,
                    "is_debug": is_debug,
                    "is_active": is_active,
                    "skill_description": skill_description,
                    "active": active,
                    "trigger": trigger,
                    "trigger_note": trigger_note,
                    "conditions": conditions,
                    "duration_s": duration_s,
                }
            )
    return records



def q(v):
    if v is None:
        return "NULL"
    if isinstance(v, bool):
        return "TRUE" if v else "FALSE"
    if isinstance(v, (int, float)):
        return repr(v)
    return "'" + str(v).replace("'", "''") + "'"


def same(a, b):
    if a in ("", None) and b in ("", None):
        return True
    if isinstance(a, bool) or isinstance(b, bool):
        return bool(a) == bool(b)
    try:
        return float(a) == float(b)
    except (TypeError, ValueError):
        return str(a) == str(b)


def env_value(name):
    for f in (".env.local", ".env"):
        p = ROOT / f
        if p.exists():
            for line in p.read_text(encoding="utf-8").splitlines():
                k, _, v = line.partition("=")
                if k.strip() == name and v.strip():
                    return v.strip().strip("'\"")
    return os.environ.get(name)


def load_db(db_json):
    if db_json:
        rows = json.loads(Path(db_json).read_text(encoding="utf-8"))
    else:
        url, key = env_value("VITE_SUPABASE_URL"), env_value("VITE_SUPABASE_ANON_KEY")
        if not url or not key:
            sys.exit("No VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY in .env or .env.local - or pass --db-json")
        rows, start = [], 0
        while True:
            req = urllib.request.Request(
                f"{url.rstrip('/')}/rest/v1/skills?select=id,is_set_bonus,{','.join(COLUMNS)}&order=id",
                headers={"apikey": key, "Authorization": f"Bearer {key}", "Range": f"{start}-{start + 999}"})
            with urllib.request.urlopen(req, timeout=60) as r:
                page = json.load(r)
            rows += page
            if len(page) < 1000:
                break
            start += 1000
    return {r["id"]: r for r in rows}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--out", required=True, help="new migration file (never an existing one)")
    ap.add_argument("--db-json", help="current skills rows as JSON instead of reading the database")
    args = ap.parse_args()
    out = Path(args.out)
    if not out.is_absolute():
        out = Path.cwd() / out
    if out.exists():
        sys.exit(f"{out} already exists - pick a new migration name so applied migrations are never rewritten")

    rows, types_by_id = load_rows()
    groups = group_skills(rows)
    for group in groups:
        levels = [int(r["Level"]) for r in group]
        if levels != list(range(1, len(levels) + 1)):
            sys.exit(f"Non-contiguous levels for {group[0]['Skill']}: {levels}")
    active_type_ids, weapon_names, direct_ids = load_active_criteria(rows)
    records = build_records(groups, active_type_ids, weapon_names, direct_ids, types_by_id)
    ids = [r["id"] for r in records]
    if len(ids) != len(set(ids)):
        sys.exit("Duplicate Entry IDs in CSV")

    db = load_db(args.db_json)
    inserts, updates, missing_icon, set_bonus_clash, kept_blank = [], [], [], [], []
    col_counts = {c: 0 for c in COLUMNS}
    for r in records:
        if not (ICON_DIR / r["icon"].rsplit("/", 1)[1]).exists():
            missing_icon.append(r)
            continue
        d = db.get(r["id"])
        if d is None:
            inserts.append(r)
            continue
        if d.get("is_set_bonus"):
            set_bonus_clash.append(r)
            continue
        changed = [c for c in COLUMNS if not same(r[c], d.get(c))]
        kept = [c for c in changed if c in METADATA - {"trigger_note"} and r[c] in ("", None) and d.get(c) not in ("", None)]
        if "active" in kept and "trigger_note" in changed:
            kept.append("trigger_note")   # the note belongs to the trigger: kept or changed together
        if kept:
            kept_blank.append(f"--   {r['id']} {r['name']} Lv{r['level']}: kept " + ", ".join(f"{c}={d.get(c)!r}" for c in kept))
        changed = [c for c in changed if c not in kept]
        if not changed:
            continue
        for c in changed:
            col_counts[c] += 1
        sets = ",\n    ".join(f"{c} = CASE WHEN {c} IS NOT DISTINCT FROM {q(d.get(c))} THEN {q(r[c])} ELSE {c} END"
                              for c in changed)
        updates.append(f"UPDATE public.skills SET\n    {sets},\n    updated_at = now()\n  WHERE id = {q(r['id'])};"
                       f"  -- {r['name']} Lv{r['level']}: {', '.join(changed)}")

    export_ids = set(ids)
    not_in_export = [d for k, d in db.items() if k not in export_ids and not d.get("is_set_bonus")]
    new_names = sorted({r["name"] for r in inserts})
    stamp = out.stem.split("_")[0]
    L = [
        "-- ============================================================",
        f"-- Migration: {stamp} — Update MHO skills (incremental)",
        "-- Source: import/MHO_skills.csv + import/MHO_skill_types.csv (+ armour / weapon exports for is_active),",
        f"--   compared with public.skills on {dt.datetime.now(dt.timezone.utc):%Y-%m-%d %H:%M} UTC",
        f"--   * new skill levels: {len(inserts)} ({len(new_names)} skills);  changed skill levels: {len(updates)}",
        "--   * changed columns: " + ", ".join(f"{c} {n}" for c, n in col_counts.items() if n),
        "--   * never deletes (skill_effects / weapon_focus_skills are safe); set bonus rows are not touched",
        "--   * each changed column only updates if it is unchanged since this was generated",
        "-- ============================================================",
    ]
    if new_names:
        L += ["--", "-- New skills: " + ", ".join(new_names)]
    if missing_icon:
        L += ["--", "-- Left out - icon not in public/images/skills/ItemIcon yet (copy it in and run again):"]
        L += [f"--   {r['id']} {r['name']} Lv{r['level']}: {r['icon']}" for r in missing_icon]
    if kept_blank:
        L += ["--", "-- Filled-in trigger data kept (the new export has it empty):"] + kept_blank
    if set_bonus_clash:
        L += ["--", "-- Left out - the id belongs to a set bonus row:"] + [f"--   {r['id']} {r['name']}" for r in set_bonus_clash]
    if not_in_export:
        L += ["--", f"-- In the database but not in the export ({len(not_in_export)}, left as they are):"]
        L += [f"--   {d['id']} {d['name']} Lv{d.get('level')}" for d in not_in_export]
    L += ["", "BEGIN;", ""]
    if inserts:
        L.append("INSERT INTO public.skills\n  (id, " + ", ".join(COLUMNS) + ")\nVALUES")
        L.append(",\n".join("  (" + ", ".join(q(v) for v in [r["id"]] + [r[c] for c in COLUMNS]) + ")" for r in inserts))
        L += ["ON CONFLICT (id) DO NOTHING;", ""]
    L += updates or ["-- no changed skill levels"]
    L += ["", "COMMIT;", ""]
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text("\n".join(L), encoding="utf-8")
    print(f"Wrote {out}")
    print(f"  new {len(inserts)} skill levels ({len(new_names)} skills), changed {len(updates)}, "
          f"left out for missing icons {len(missing_icon)}, in database only {len(not_in_export)}")


if __name__ == "__main__":
    main()
