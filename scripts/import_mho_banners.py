#!/usr/bin/env python3
"""
Generate the recruitment-banner migration from import/MHO_banners.json and convert each banner's
key art from "import/Changes/new_images/Banners" (or "import/image add/Banners") into small WebP
files in public/images/banners/.

  public.banners   one row per banner: dates, featured adventurer/buddy, rate-up text, SSR pool,
                   icon, hero image and a small gallery.

Spoilers
  * Banners are only shown on the Spoilers page. The database only returns them to logged-in
    hunters with "Show Spoilers" on (and admins) – there is no public read access.
  * Rows with Debug = yes, or with no start date (prepared but not scheduled), are also flagged
    is_spoiler so the page can label them as datamined.

Status (Coming soon / Live / Ended) is NOT stored: the site works it out from start/end times,
so a banner switches over on the day without a re-import.

Images (uses Pillow if installed, otherwise Playwright Chromium via Node)
  hero     the loading poster (falls back to face-shot background, portrait, then season art) ≤1600px wide
  gallery  bust, portrait, outfit variants, weapon skins, face-shot background, season art     ≤1024px
  icon     the in-game banner icon                                                             256px
  Existing WebP files are kept unless --force is given.

Usage:
  python3 scripts/import_mho_banners.py [--out supabase/migrations/<ts>_import_mho_banners.sql]
                                        [--image-src <dir>] [--force] [--no-images] [--prune]
"""
import argparse
import datetime as dt
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BANNERS_JSON = ROOT / "import" / "MHO_banners.json"
IMAGES_JSON = ROOT / "import" / "MHO_banner_images.json"
DEFAULT_IMAGE_SRCS = [
    ROOT / "import" / "Changes" / "new_images" / "Banners",
    ROOT / "import" / "image add" / "Banners",
]
IMAGE_DST = ROOT / "public" / "images" / "banners"
IMAGE_URL = "/images/banners/"
MIGRATIONS = ROOT / "supabase" / "migrations"

CATEGORY = {
    "Featured Recruitment": "featured",
    "Festival Recruitment": "festival",
    "Rotating Recruitment": "rotating",
    "Buddy Recruitment": "buddy",
    "Standard Recruitment": "standard",
    "Beginner's Recruitment": "beginner",
}
SORT = {"featured": 1, "festival": 2, "rotating": 3, "buddy": 4, "standard": 8, "beginner": 9, "other": 7}
GALLERY_MAX = 6


def q(v):
    if v is None or v == "":
        return "NULL"
    return "'" + str(v).replace("'", "''") + "'"


def ts(v):
    v = (v or "").strip()
    return "NULL" if not v else q(v + ":00+00")


def next_stamp():
    today = dt.datetime.now().strftime("%Y%m%d")
    seqs = [int(p.name[8:14]) for p in MIGRATIONS.glob(f"{today}*_*.sql") if p.name[8:14].isdigit()]
    return f"{today}{(max(seqs) + 1 if seqs else 1):06d}"


def folder_ids(folder):
    """Banner_3001-3003_AutumnRefrain_Midori -> {'3001', '3003'} (a hyphen lists IDs, not a range)."""
    m = re.match(r"Banner_([\d-]+)_", folder)
    return set(m.group(1).split("-")) if m else set()


def find_image_src(override=None):
    if override:
        return Path(override)
    for candidate in DEFAULT_IMAGE_SRCS:
        if candidate.is_dir():
            return candidate
    return DEFAULT_IMAGE_SRCS[0]


def index_disk_folders(image_src):
    disk_by_id = {}
    if not image_src.is_dir():
        return disk_by_id
    for entry in sorted(image_src.iterdir()):
        if entry.is_dir():
            for bid in folder_ids(entry.name):
                disk_by_id.setdefault(bid, []).append(entry.name)
    return disk_by_id


def resolve(png_path, image_src, disk_by_id=None, bid=None):
    """PNG\\Banners\\<folder>\\MHMobile\\... -> the file under image_src (case-insensitive)."""
    parts = png_path.replace("\\", "/").split("/")[2:]
    if not parts:
        return None
    candidates = [parts]
    if disk_by_id and bid and bid in disk_by_id:
        for df in disk_by_id[bid]:
            if df != parts[0]:
                candidates.append([df] + parts[1:])
    for cand in candidates:
        p = image_src.joinpath(*cand)
        if p.exists():
            return p
        cur = image_src
        ok = True
        for part in cand:
            if not cur.is_dir():
                ok = False
                break
            match = next((c for c in cur.iterdir() if c.name.lower() == part.lower()), None)
            if match is None:
                ok = False
                break
            cur = match
        if ok and cur.is_file():
            return cur
    return None


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


PLAYWRIGHT_WEBP_SCRIPT = r"""
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const jobs = JSON.parse(fs.readFileSync(0, 'utf8'));
if (!jobs.length) process.exit(0);

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const job of jobs) {
    const b64 = fs.readFileSync(job.src).toString('base64');
    const dataUrl = await page.evaluate(async ({ b64, maxSide, maxWidth }) => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + b64;
      await img.decode();
      let w = img.naturalWidth;
      let h = img.naturalHeight;
      if (maxWidth && w > maxWidth) {
        h = Math.round((h * maxWidth) / w);
        w = maxWidth;
      }
      if (Math.max(w, h) > maxSide) {
        const scale = maxSide / Math.max(w, h);
        w = Math.round(w * scale);
        h = Math.round(h * scale);
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, w, h);
      return canvas.toDataURL('image/webp', 0.82);
    }, { b64, maxSide: job.maxSide, maxWidth: job.maxWidth });
    const webp = Buffer.from(dataUrl.split(',')[1], 'base64');
    fs.mkdirSync(path.dirname(job.dst), { recursive: true });
    fs.writeFileSync(job.dst, webp);
  }
} finally {
  await browser.close();
}
"""


class Converter:
    def __init__(self, force, enabled):
        self.force = force
        self.enabled = enabled
        self.converted = 0
        self.kept = 0
        self.used_files = set()
        self._pending = []
        self._has_pil = False
        if enabled:
            try:
                from PIL import Image  # noqa: F401
                self._has_pil = True
            except ImportError:
                self._has_pil = False

    def __call__(self, src, folder, max_side, *, max_width=None):
        name = slug(src.stem) + ".webp"
        dst = IMAGE_DST / slug(folder) / name
        url = IMAGE_URL + slug(folder) + "/" + name
        self.used_files.add(dst.resolve())
        if not self.enabled:
            return url
        if dst.exists() and not self.force:
            self.kept += 1
            return url
        if self._has_pil:
            from PIL import Image

            dst.parent.mkdir(parents=True, exist_ok=True)
            with Image.open(src) as im:
                im = im.convert("RGBA")
                if max_width and im.width > max_width:
                    im = im.resize((max_width, round(im.height * max_width / im.width)), Image.LANCZOS)
                im.thumbnail((max_side, max_side), Image.LANCZOS)
                im.save(dst, "WEBP", quality=82, method=6)
        else:
            if not any(j["dst"] == str(dst) for j in self._pending):
                self._pending.append({
                    "src": str(src),
                    "dst": str(dst),
                    "maxSide": max_side,
                    "maxWidth": max_width,
                })
        self.converted += 1
        return url

    def flush(self):
        if not self._pending:
            return
        res = subprocess.run(
            ["node", "--input-type=module", "-e", PLAYWRIGHT_WEBP_SCRIPT],
            input=json.dumps(self._pending),
            text=True,
            cwd=str(ROOT),
            capture_output=True,
        )
        if res.returncode != 0:
            sys.exit(f"WebP conversion failed (install Pillow or ensure Playwright is available):\n{res.stderr}")
        self._pending.clear()


def variant_of(stem, code):
    """RolePortrait_FTwoA03_Nyx -> 'Nyx'; RolePortrait_FTwoA03 -> ''."""
    tail = stem.split(code, 1)[1] if code and code in stem else ""
    return tail.strip("_")


def humanize_variant(v):
    return re.sub(r"(?<!^)(?=[A-Z])", " ", v.replace("_", " ")).strip()


def pick_season_art(season_bgs):
    """Pick the best season reveal art, skipping UI ring mask Season_Bg_69 and _Sil silhouettes."""
    candidates = [
        p for p in season_bgs
        if p.stem.lower() != "season_bg_69" and not p.stem.lower().endswith("_sil")
    ]
    if not candidates:
        return None
    rev = next((p for p in candidates if p.stem.lower().endswith("_rev")), None)
    if rev:
        return rev
    def sort_key(p):
        m = re.search(r"(\d+)$", p.stem)
        return int(m.group(1)) if m else 0
    return max(candidates, key=sort_key)


def pick_images(rows, featured, convert, folder, image_src, disk_by_id, bid):
    by_type = {}
    for r in rows:
        src = resolve(r["PNG path"], image_src, disk_by_id, bid) if r.get("PNG path") else None
        if src:
            by_type.setdefault(r["Image type"], []).append(src)

    icon = None
    if by_type.get("Banner icon"):
        icon = convert(by_type["Banner icon"][0], folder, 256)

    portraits = by_type.get("Portrait", [])
    busts = by_type.get("Bust", [])
    code = None
    if portraits:
        m = re.match(r"(?:Role|Pet)Portrait_([A-Za-z0-9]+)", portraits[0].stem)
        code = m.group(1) if m else None

    def find(type_, pred):
        return next((p for p in by_type.get(type_, []) if pred(p.stem)), None)

    poster = find("Loading poster", lambda s: True)
    face_bg = find("Face shot", lambda s: s.endswith("_BG"))
    base_portrait = next((p for p in portraits if not variant_of(p.stem, code)), portraits[0] if portraits else None)
    season_art = pick_season_art(by_type.get("Season background", []))

    hero_src = poster or face_bg or base_portrait or season_art
    hero = convert(hero_src, folder, 1920, max_width=1600) if hero_src else None

    name = featured or "Featured"
    gallery = []
    seen_stems = {hero_src.stem.lower()} if hero_src else set()

    def add(src, caption):
        if not src or len(gallery) >= GALLERY_MAX:
            return
        stem = src.stem.lower()
        if stem in seen_stems:
            return
        seen_stems.add(stem)
        gallery.append((src, caption))

    add(next((b for b in busts if not variant_of(b.stem, code)), None), f"{name} bust")
    add(base_portrait, f"{name} full art")

    seen_variants = set()
    for p in portraits:
        v = variant_of(p.stem, code)
        if not v or v.lower() == "preview":
            continue
        base_v = re.sub(r"_\d+$", "", v).lower()
        if base_v in seen_variants:
            continue
        seen_variants.add(base_v)
        add(p, f"{name} – {humanize_variant(v)} outfit")

    weapon_displays = []
    seen_weapons = set()
    for p in by_type.get("Weapon skin", []):
        if p.stem.startswith("WeaponDisplay_") and p.stem.lower() not in seen_weapons:
            seen_weapons.add(p.stem.lower())
            weapon_displays.append(p)
    for w in weapon_displays:
        wv = variant_of(w.stem, code) if code else ""
        if len(weapon_displays) > 1 and wv:
            add(w, f"{name} – {humanize_variant(wv)} weapon skin")
        else:
            add(w, f"{name} weapon skin")

    preview = find("Portrait", lambda s: s.lower().endswith("_preview"))
    if preview:
        add(face_bg, f"{name} showcase")
        add(preview, f"{name} preview art")
        add(season_art, f"{name} season art")
    else:
        add(season_art, f"{name} season art")
        add(face_bg, f"{name} showcase")

    return icon, hero, [{"src": convert(src, folder, 1024), "caption": cap} for src, cap in gallery]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out")
    ap.add_argument("--image-src", help="directory containing Banner_* image folders")
    ap.add_argument("--force", action="store_true", help="re-convert images that already exist")
    ap.add_argument("--no-images", action="store_true", help="skip image conversion (paths are still written)")
    ap.add_argument("--prune", action="store_true", help="remove unused files/folders from public/images/banners")
    args = ap.parse_args()

    image_src = find_image_src(args.image_src)
    disk_by_id = index_disk_folders(image_src)
    banners = json.loads(BANNERS_JSON.read_text(encoding="utf-8"))
    image_rows = json.loads(IMAGES_JSON.read_text(encoding="utf-8")) if IMAGES_JSON.exists() else []
    convert = Converter(args.force, not args.no_images)

    folders = {}
    for r in image_rows:
        if r.get("Folder"):
            folders.setdefault(r["Folder"], []).append(r)

    rows = []
    for b in banners:
        bid = str(b["Banner ID"])
        category = CATEGORY.get(b.get("Type") or "", "other")
        start, end = (b.get("Start (UTC)") or "").strip(), (b.get("End (UTC)") or "").strip()
        permanent = (b.get("Status") or "").lower() == "permanent"
        is_debug = (b.get("Debug") or "").strip().lower() == "yes"
        is_spoiler = is_debug or (not start and not permanent)
        featured = (b.get("Featured") or "").strip()
        featured_type = (b.get("Featured type") or "").strip()
        item_id = str(b.get("Featured item ID") or "").strip()
        adv_id = str(b.get("Featured adventurer ID") or "").strip()
        buddy_id = item_id if featured_type == "Buddy" else ""
        name = (b.get("Banner") or "").strip()
        if not name or name.startswith("("):
            name = f"Unnamed banner ({featured})" if featured else "Unnamed banner"

        folder = next((f for f in folders if bid in folder_ids(f)), None)
        icon = hero = None
        gallery = []
        if folder:
            icon, hero, gallery = pick_images(folders[folder], featured, convert, folder, image_src, disk_by_id, bid)

        pool = [p.strip() for p in (b.get("SSR pool") or "").split("|") if p.strip()]
        rows.append(
            "  ("
            + ", ".join([
                q(bid), q(name), q(b.get("Type")), q(category), str(int(b["Series"])) if b.get("Series") not in (None, "") else "NULL",
                q(featured_type), q(item_id), q(featured), q(adv_id), q(buddy_id),
                q(b.get("Featured monster (note)")), q(b.get("Featured weapon (note)")),
                ts(start), ts(end), "TRUE" if permanent else "FALSE",
                q(b.get("Rate-up text")), q(b.get("Featured pity")),
                "ARRAY[" + ", ".join(q(p) for p in pool) + "]::text[]" if pool else "'{}'::text[]",
                q(icon), q(hero), q(json.dumps(gallery, ensure_ascii=False)) + "::jsonb",
                "TRUE" if is_spoiler else "FALSE", str(SORT[category] * 10000 + int(bid) % 10000),
            ])
            + ")"
        )

    ids = ", ".join(q(str(b["Banner ID"])) for b in banners)
    values = ",\n".join(rows)
    sql = f"""-- ============================================================
-- Migration: recruitment banners
-- Source: import/MHO_banners.json (+ MHO_banner_images.json) — generated by scripts/import_mho_banners.py
--   * status (Coming soon / Live / Ended) is worked out by the site from start_at / end_at
--   * banners are spoiler content: only logged-in hunters with "Show Spoilers" on (and admins)
--     can read them
--   * safe to re-run; banners missing from the import are removed
-- ============================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.banners (
  id                     TEXT        PRIMARY KEY,
  name                   TEXT        NOT NULL,
  banner_type            TEXT,
  category               TEXT        NOT NULL DEFAULT 'other',  -- featured | festival | rotating | buddy | standard | beginner | other
  series                 INTEGER,
  featured_type          TEXT,                                 -- Adventurer | Buddy
  featured_item_id       TEXT,
  featured_name          TEXT,
  featured_adventurer_id TEXT,
  featured_buddy_id      TEXT,
  featured_monster       TEXT,
  featured_weapon        TEXT,
  start_at               TIMESTAMPTZ,
  end_at                 TIMESTAMPTZ,
  is_permanent           BOOLEAN     NOT NULL DEFAULT FALSE,
  rate_up_text           TEXT,
  featured_pity          TEXT,
  ssr_pool               TEXT[]      NOT NULL DEFAULT '{{}}',
  icon                   TEXT,
  hero_image             TEXT,
  gallery                JSONB       NOT NULL DEFAULT '[]',     -- [{{ "src": "...", "caption": "..." }}]
  is_spoiler             BOOLEAN     NOT NULL DEFAULT FALSE,
  is_active              BOOLEAN     NOT NULL DEFAULT TRUE,
  notes                  TEXT,
  sort_order             INTEGER     NOT NULL DEFAULT 0,
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_banners_dates ON public.banners(start_at, end_at);

ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;

-- Banners are spoiler content: there is no public read access at all.
DROP POLICY IF EXISTS "banners_select_public" ON public.banners;

-- Logged-in hunters with "Show Spoilers" on, and admins: everything.
DROP POLICY IF EXISTS "banners_select_spoilers" ON public.banners;
CREATE POLICY "banners_select_spoilers" ON public.banners FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND (p.show_spoilers OR p.role = 'admin')));

DROP POLICY IF EXISTS "banners_admin_all" ON public.banners;
CREATE POLICY "banners_admin_all" ON public.banners FOR ALL
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

INSERT INTO public.banners (
  id, name, banner_type, category, series,
  featured_type, featured_item_id, featured_name, featured_adventurer_id, featured_buddy_id,
  featured_monster, featured_weapon,
  start_at, end_at, is_permanent,
  rate_up_text, featured_pity, ssr_pool,
  icon, hero_image, gallery,
  is_spoiler, sort_order
) VALUES
{values}
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name, banner_type = EXCLUDED.banner_type, category = EXCLUDED.category, series = EXCLUDED.series,
  featured_type = EXCLUDED.featured_type, featured_item_id = EXCLUDED.featured_item_id,
  featured_name = EXCLUDED.featured_name, featured_adventurer_id = EXCLUDED.featured_adventurer_id,
  featured_buddy_id = EXCLUDED.featured_buddy_id, featured_monster = EXCLUDED.featured_monster,
  featured_weapon = EXCLUDED.featured_weapon, start_at = EXCLUDED.start_at, end_at = EXCLUDED.end_at,
  is_permanent = EXCLUDED.is_permanent, rate_up_text = EXCLUDED.rate_up_text, featured_pity = EXCLUDED.featured_pity,
  ssr_pool = EXCLUDED.ssr_pool, icon = EXCLUDED.icon, hero_image = EXCLUDED.hero_image, gallery = EXCLUDED.gallery,
  is_spoiler = EXCLUDED.is_spoiler, sort_order = EXCLUDED.sort_order, updated_at = now();

DELETE FROM public.banners WHERE id NOT IN ({ids});

COMMIT;
"""
    convert.flush()
    pruned = 0
    if args.prune and IMAGE_DST.is_dir():
        for f in sorted(IMAGE_DST.rglob("*.webp")):
            if f.resolve() not in convert.used_files:
                f.unlink()
                pruned += 1
        for d in sorted(IMAGE_DST.iterdir()):
            if d.is_dir() and not any(d.iterdir()):
                shutil.rmtree(d)

    out = Path(args.out) if args.out else MIGRATIONS / f"{next_stamp()}_import_mho_banners.sql"
    out.write_text(sql, encoding="utf-8")
    spoilers = sum(1 for r in rows if r.rstrip(")").split(", ")[-2] == "TRUE")
    prune_msg = f", {pruned} pruned" if args.prune else ""
    print(f"{len(rows)} banners ({spoilers} spoiler), images: {convert.converted} converted, {convert.kept} kept{prune_msg} -> {out.relative_to(ROOT) if out.is_relative_to(ROOT) else out}")


if __name__ == "__main__":
    main()
