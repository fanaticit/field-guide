#!/usr/bin/env python3
"""Generate an incremental migration for public.monsters from import/MHO_monsters.csv.

It compares the new export with what is in the database now and writes only the differences:
  * name, species, icon, sketch and notes (the in-game description) that changed
  * release status: a monster whose first hunt (import/MHO_season_schedule.csv) starts after --today is
    a spoiler (status 'not_in_game', status_reason 'Coming <date> UTC'); every other monster in the
    export is 'in_game' and not a spoiler
  * new monsters are inserted

Safe for user data:
  * nothing is ever deleted; monsters missing from the export are only listed in the header
  * every UPDATE only applies while the column still holds the value the database had when this was
    generated, so an admin edit made in between is kept (the check query at the end lists anything skipped)
  * weaknesses and elements are curated by hand and are never changed: differences are listed in the header
  * name_ja, tier, sort_order, is_active, parent_id and is_variant are left as they are on existing monsters
  * an icon or sketch only changes when the new file is already in public/images

The current database rows are read with the public anon key from .env / .env.local (read only), or from a
JSON file of rows (--db-json) exported with:
  select id,name,species,tier,elements,weaknesses,is_radiant,is_active,icon,sketch,sort_order,
         status,status_reason,is_spoiler,notes from public.monsters

Usage:
  python scripts/update_mho_monsters.py --today 2026-12-25 --out supabase/migrations/<ts>_update_mho_monsters.sql
"""
import argparse
import csv
import datetime as dt
import json
import os
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
IMPORT = ROOT / "import"
PUBLIC = ROOT / "public"

SPECIES = {
    "Fanged Wyvern": "fanged_wyvern", "Bird Wyvern": "bird_wyvern", "Brute Wyvern": "brute_wyvern",
    "Piscine Wyvern": "piscine_wyvern", "Fish": "piscine_wyvern", "Leviathan": "piscine_wyvern",
    "Flying Wyvern": "flying_wyvern", "Elder Dragons": "elder_dragon", "Elder Dragon": "elder_dragon",
    "Herbivore": "herbivore", "Neopteron": "neopteron", "Winged Wingdrakes": "wingdrake",
    "Wingdrake": "wingdrake", "Lynian": "lynian",
}
ELEMENTS = ["Fire", "Water", "Thunder", "Ice", "Dragon"]
AILMENTS = ["Poison", "Sleep", "Paralysis", "Blast", "Stun"]
COLUMNS = "id,name,species,tier,elements,weaknesses,is_radiant,is_active,icon,sketch,sort_order,status,status_reason,is_spoiler,notes"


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


def env_value(name):
    for f in (".env.local", ".env"):
        p = ROOT / f
        if not p.exists():
            continue
        for line in p.read_text(encoding="utf-8").splitlines():
            k, _, v = line.partition("=")
            if k.strip() == name and v.strip():
                return v.strip().strip("'\"")
    return os.environ.get(name)


def load_db(db_json):
    if db_json:
        rows = json.loads(Path(db_json).read_text(encoding="utf-8"))
        if isinstance(rows, dict) and "rows" in rows:
            rows = rows["rows"]
        return {r["id"]: r for r in rows}
    url, key = env_value("VITE_SUPABASE_URL"), env_value("VITE_SUPABASE_ANON_KEY")
    if not url or not key:
        sys.exit("No VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY in .env or .env.local - or pass --db-json")
    req = urllib.request.Request(f"{url.rstrip('/')}/rest/v1/monsters?select={COLUMNS}&order=id",
                                 headers={"apikey": key, "Authorization": f"Bearer {key}"})
    with urllib.request.urlopen(req, timeout=30) as r:
        rows = json.load(r)
    return {r["id"]: r for r in rows}


def web_path(game_path, kind):
    """MHMobile/Content/UI/Dynamic/MonsterIcon/X.png -> /images/monsters/X.png;
    .../Dynamic/Sketch/BigMonster/A/B.png -> /images/sketch/BigMonster/A/B.png"""
    if not game_path:
        return None
    if kind == "icon":
        return "/images/monsters/" + game_path.rsplit("/", 1)[1]
    if "/Sketch/" in game_path:
        return "/images/sketch/" + game_path.split("/Sketch/", 1)[1]
    return None


def exists(web):
    return bool(web) and (PUBLIC / web.lstrip("/")).is_file()


def weaknesses(r):
    w = []
    for b in (r.get("Best element") or "").split("/"):
        b = b.strip().lower()
        if b and b not in w:
            w.append(b)
    for col in ELEMENTS + AILMENTS:
        v = (r.get(col) or "").strip()
        if v.isdigit() and int(v) >= 3 and col.lower() not in w:
            w.append(col.lower())
    return w


def first_hunts():
    """monster id -> earliest start (UTC 'YYYY-MM-DD HH:MM') from the season schedule"""
    out = {}
    p = IMPORT / "MHO_season_schedule.csv"
    if not p.exists():
        return out
    for r in csv.DictReader(p.open(encoding="utf-8-sig")):
        if r.get("Entry") != "Elder dragon" or not r.get("ID") or not r.get("Start (UTC)"):
            continue
        out[r["ID"]] = min(out.get(r["ID"], "9999"), r["Start (UTC)"])
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--out", required=True, help="new migration file (never an existing one)")
    ap.add_argument("--today", default=os.environ.get("MHO_TODAY") or dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d"),
                    help="monsters whose first hunt starts after this date (UTC) stay spoilers (default: MHO_TODAY or today)")
    ap.add_argument("--db-json", help="current monsters rows as JSON instead of reading the database")
    args = ap.parse_args()
    out = Path(args.out)
    if not out.is_absolute():
        out = Path.cwd() / out
    if out.exists():
        sys.exit(f"{out} already exists - pick a new migration name so applied migrations are never rewritten")
    cutoff = args.today + " 23:59"

    data = {r["ID"]: r for r in csv.DictReader((IMPORT / "MHO_monsters.csv").open(encoding="utf-8-sig"))}
    db = load_db(args.db_json)
    hunts = first_hunts()

    updates, inserts, skipped_img, weak_diff = [], [], [], []
    counts = {"name": 0, "species": 0, "icon": 0, "sketch": 0, "notes": 0, "released": 0, "spoiler": 0}

    for mid, r in data.items():
        start = hunts.get(mid)
        spoiler = bool(start and start > cutoff)
        status = ("not_in_game", f"Coming {start} UTC", True) if spoiler else ("in_game", None, False)
        species = SPECIES.get((r.get("Species") or "").strip())
        icon, sketch = web_path(r.get("Icon"), "icon"), web_path(r.get("Sketch"), "sketch")
        notes = (r.get("Description") or "").strip() or None
        name = r["Name"].strip()

        if mid not in db:
            is_radiant = name.lower().startswith("radiant ")
            base = name[8:] if is_radiant else None
            parent = next((k for k, v in db.items() if base and v["name"] == base), None)
            tier = "small" if mid.startswith("2") else ("elder" if species == "elder_dragon" else "high")
            inserts.append((mid, name, species, tier, weaknesses(r), is_radiant, parent,
                            icon if exists(icon) else None, sketch if exists(sketch) else None, notes, status))
            continue

        d = db[mid]
        sets = []
        if name != d["name"]:
            sets.append(("name", name)); counts["name"] += 1
        if species and not d.get("species"):
            sets.append(("species", species)); counts["species"] += 1
        for col, new in (("icon", icon), ("sketch", sketch)):
            if new and new != d.get(col):
                if exists(new):
                    sets.append((col, new)); counts[col] += 1
                else:
                    skipped_img.append((mid, name, col, new))
        if notes and notes != (d.get("notes") or None):
            sets.append(("notes", notes)); counts["notes"] += 1
        for col, new in sets:
            updates.append(f"UPDATE public.monsters SET {col} = {q(new)}, updated_at = now() "
                           f"WHERE id = {q(mid)} AND {col} IS NOT DISTINCT FROM {q(d.get(col))};  -- {name}")
        if (d.get("status"), d.get("status_reason"), bool(d.get("is_spoiler"))) != status:
            counts["spoiler" if spoiler else "released"] += 1
            updates.append(f"UPDATE public.monsters SET status = {q(status[0])}, status_reason = {q(status[1])}, "
                           f"is_spoiler = {q(status[2])}, updated_at = now() WHERE id = {q(mid)};  -- {name}"
                           + (f" (first hunt {start} UTC)" if start else ""))
        w = weaknesses(r)
        if sorted(w) != sorted(d.get("weaknesses") or []):
            weak_diff.append(f"--   {mid} {name}: database {d.get('weaknesses')} / game {w}")

    not_in_export = [f"--   {k} {v['name']}" + ("" if v.get("is_active") else " (inactive)")
                     for k, v in db.items() if k not in data]
    stamp = out.stem.split("_")[0]
    L = [
        "-- ============================================================",
        f"-- Migration: {stamp} — Update MHO monsters (incremental)",
        "-- Source: import/MHO_monsters.csv + import/MHO_season_schedule.csv,"
        f" compared with public.monsters on {dt.datetime.now(dt.timezone.utc):%Y-%m-%d %H:%M} UTC",
        f"--   * released = first hunt on or before {args.today} (UTC); later first hunts stay spoilers",
        f"--   * new monsters: {len(inserts)};  names: {counts['name']};  species filled in: {counts['species']};"
        f"  icons: {counts['icon']};  sketches: {counts['sketch']};  descriptions: {counts['notes']}",
        f"--   * now released (spoiler off): {counts['released']};  spoiler until their first hunt (status updated): {counts['spoiler']}",
        "--   * never deletes; each UPDATE only applies if the column is unchanged since this was generated",
        "--   * weaknesses / elements are not touched",
        "-- ============================================================",
    ]
    if skipped_img:
        L += ["--", "-- Image changes NOT applied (copy the file into public first, then run the script again):"]
        L += [f"--   {m} {n}: {c} {p}" for m, n, c, p in skipped_img]
    if weak_diff:
        L += ["--", "-- Weaknesses where the game data differs from the database (not changed, for review):"] + weak_diff
    if not_in_export:
        L += ["--", "-- In the database but not in the export (left as they are):"] + not_in_export
    L += ["", "BEGIN;", ""]
    if inserts:
        L.append("INSERT INTO public.monsters (id, name, species, tier, weaknesses, is_radiant, is_variant, parent_id, icon, sketch, notes,"
                 " sort_order, status, status_reason, is_spoiler) VALUES")
        top = max((v.get("sort_order") or 0) for v in db.values() if (v.get("tier") != "small")) if db else 0
        vals = []
        for n, (mid, name, species, tier, w, rad, parent, icon, sketch, notes, st) in enumerate(inserts, 1):
            so = (top + n) if tier != "small" else None
            vals.append(f"  ({q(mid)}, {q(name)}, {q(species)}, {q(tier)}, {q(w)}, {q(rad)}, {q(bool(parent))}, {q(parent)},"
                        f" {q(icon)}, {q(sketch)}, {q(notes)}, {q(so)}, {q(st[0])}, {q(st[1])}, {q(st[2])})")
        L.append(",\n".join(vals))
        L += ["ON CONFLICT (id) DO NOTHING;", ""]
    L += updates or ["-- nothing to update"]
    L += ["", "COMMIT;", ""]
    ids = sorted({u.split("WHERE id = '")[1].split("'")[0] for u in updates if "WHERE id = '" in u})
    if ids:
        L += ["-- After running: the monsters this migration touched, to look over (updated_at shows which rows changed;",
              "-- a row an admin had edited in the meantime keeps its old updated_at)",
              "-- SELECT id, name, status, status_reason, is_spoiler, icon, sketch, updated_at FROM public.monsters",
              "--   WHERE id IN (" + ", ".join(q(i) for i in ids) + ") ORDER BY id;", ""]
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text("\n".join(L), encoding="utf-8")
    print(f"Wrote {out}")
    print(f"  new {len(inserts)}, names {counts['name']}, icons {counts['icon']}, sketches {counts['sketch']}, "
          f"descriptions {counts['notes']}, released {counts['released']}, still spoilers {counts['spoiler']}")
    if skipped_img:
        print(f"  {len(skipped_img)} image change(s) skipped: the file is not in public/images yet (listed in the header)")


if __name__ == "__main__":
    main()
