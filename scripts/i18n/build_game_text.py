"""
Builds public/i18n/game-names.<lang>.json for the Chinese and Japanese pages:
every English text the site shows from the reference tables (names,
descriptions, skill effects, insights, meals, requests…) -> the same text in
Simplified Chinese, Traditional Chinese and Japanese.

Where the text comes from, in this order:
  1. src/i18n/content/<lang>.json   reviewed or site-written translations (win)
  2. the game's own text, exactly   (same English text in the game files)
  3. the game's own text with values ("+{0}% for {1}s" filled with 6% / 50)
  4. "Name: effect" and multi-sentence texts, part by part
  5. Traditional Chinese only: the Simplified text converted (OpenCC s2twp +
     the game's own Traditional names), marked "converted" in the report
Anything else stays in English on the page and is listed in
import/reports/i18n/data_missing.csv, ready to translate into
src/i18n/content/<lang>.json.

The database is only READ (the public reference tables, with the site's anon
key from .env / .env.local, the same reads every visitor does). User tables
are never read. Nothing is written to the database.

Run from the field-guide folder, after tools\\data\\extract_languages.py:
  py scripts/i18n/build_game_text.py --work C:\\Unpack\\work
Options:
  --db dump.json   use a saved copy of the tables instead of reading Supabase
  --save-db f.json save the tables read from Supabase (for --db next time)
Needs: pip install opencc-python-reimplemented   (Traditional Chinese gaps)
"""
import argparse, collections, csv, json, os, pickle, re, sys, urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import data_patterns  # noqa: E402  sentences the site's scripts write from a pattern

LANGS = {'zh-Hans': 'zh-hans', 'zh-Hant': 'zh-hant', 'ja': 'ja'}

# Reference tables (the same for every visitor). User tables are never read.
TABLES = [
    'adventurer_gift_items', 'adventurer_insight_sets', 'adventurer_insight_types', 'adventurer_insights',
    'adventurer_skills', 'adventurers', 'anonymous_requests', 'areas', 'armour_pieces', 'armour_piece_upgrades',
    'banners', 'buddies', 'buddy_pairings', 'buddy_skills', 'investigation_journey_steps', 'meals',
    'monster_hitzones', 'monster_levels', 'monsters', 'other_resources', 'page_guides', 'run_boards',
    'seasonal_appearance_rewards', 'skill_effects', 'skills', 'visage_base_effects', 'visage_resketch_pool',
    'visage_resketch_slots', 'visages', 'weapon_focus_skills', 'weapon_types', 'weapons', 'weapon_upgrades',
]
# Columns that hold ids, pictures, links or internal codes, not text.
SKIP_COL = re.compile(r'(^id$|_id$|_ids$|icon|image|url|^sketch$|colou?r_hex|^accent_color$|^set_preview$|background|_at$'
                      r'|^games?$|^slug$|^hunt_id$|^buff_id$|^stat$|^part$|^visible_until$|^status$|^aliases$)')
SLUG = re.compile(r'^[a-z0-9_\-./:]+$')

TAG = re.compile(r'<[^<>]*>')
PH = re.compile(r'\{([A-Za-z0-9_]+)\}(\|plural\(([^)]*)\))?')
PHP = re.compile(r'\{([A-Za-z0-9_]+)\}\|plural\(([^)]*)\)')
PHN = re.compile(r'\{([A-Za-z0-9_]+)\}')
BR = re.compile(r'^[\[［【](.*)[\]］】]$')
COLON = '：'


# ── reading the tables ───────────────────────────────────────────────────────
def env_values():
    vals = {}
    for f in ('.env', '.env.local'):
        if os.path.exists(f):
            for line in open(f, encoding='utf-8'):
                m = re.match(r'\s*([A-Z_]+)\s*=\s*(.*)\s*$', line)
                if m: vals[m.group(1)] = m.group(2).strip().strip('"').strip("'")
    vals.update({k: v for k, v in os.environ.items() if k.startswith('VITE_')})
    return vals


def read_supabase():
    env = env_values()
    url, key = env.get('VITE_SUPABASE_URL'), env.get('VITE_SUPABASE_ANON_KEY')
    if not url or not key:
        sys.exit('VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY not found in .env or .env.local')
    db = {}
    for t in TABLES:
        rows, start = [], 0
        while True:
            req = urllib.request.Request(f'{url}/rest/v1/{t}?select=*&limit=1000&offset={start}',
                                         headers={'apikey': key, 'Authorization': f'Bearer {key}'})
            with urllib.request.urlopen(req, timeout=60) as r:
                part = json.loads(r.read().decode('utf-8'))
            rows += part
            if len(part) < 1000: break
            start += 1000
        db[t] = rows
        print(f'  {t}: {len(rows)} rows')
    return db


def collect_strings(db):
    """English text -> the table.column places it appears in."""
    found = collections.defaultdict(set)

    def walk(v, path):
        if isinstance(v, str):
            s = v.strip()
            if not s or SLUG.match(s) or s.startswith('http') or ('/' in s and ' ' not in s): return
            if not re.search(r'[A-Za-z]', s) or re.fullmatch(r'[A-Z][A-Za-z0-9]+[A-Z][A-Za-z0-9]*', s) and ' ' not in s and len(s) > 20: return
            found[s].add(path)
        elif isinstance(v, list):
            for x in v: walk(x, path)
        elif isinstance(v, dict):
            for k, x in v.items():
                if not SKIP_COL.search(k): walk(x, f'{path}.{k}')

    for t in TABLES:
        for row in db.get(t) or []:
            for c, v in row.items():
                if not SKIP_COL.search(c): walk(v, f'{t}.{c}')
    return found


# ── matching against the game's text ─────────────────────────────────────────
def nl(s):
    """Line breaks as \\n (the database has some \\r\\n)."""
    return s.replace('\r\n', '\n').replace('\r', '\n')


def norm(s):
    s = TAG.sub('', s.replace('\r', '').replace('\\n', '\n'))
    return re.sub(r'\s+', ' ', s).strip()


def _other(m):
    forms = dict(x.strip().split('=', 1) for x in m.group(2).split(',') if '=' in x)
    return forms.get('other', '')


class GameText:
    def __init__(self, text, content=None):
        self.text = text
        self.content = content or {}
        self.exact = collections.defaultdict(list)
        self.templates = collections.defaultdict(list)
        for k, v in text['en'].items():
            if not v or not v.strip(): continue
            n = norm(v)
            if PH.search(n): self._template(k, n)
            self.exact[n.lower()].append(k)  # also as written, for texts kept with their {placeholders}
        self.cache = {}

    def _template(self, k, n):
        parts, names, pos = [], [], 0
        for m in PH.finditer(n):
            parts.append(re.escape(n[pos:m.start()]))
            if m.group(2):
                forms = [x.split('=', 1)[1].strip() for x in m.group(3).split(',') if '=' in x]
                parts.append('(?:' + '|'.join(re.escape(f) for f in forms) + ')')
            else:
                parts.append(r'(.+?)'); names.append(m.group(1))
            pos = m.end()
        parts.append(re.escape(n[pos:]))
        prefix = n[:PH.search(n).start()].lower()
        self.templates[prefix[:6]].append((prefix, re.compile(''.join(parts).replace(r'\ ', r'\s*'), re.I | re.S), names, k))

    def _pick(self, keys, L, vals=None, keep_tags=False, prefer=None, keep_lines=False):
        # The same English text can be used for different things in the game (a skill
        # and a title called "Close Call"): prefer the game's namespace for that column.
        if prefer and len(keys) > 1:
            best = [k for k in keys if k[0] in prefer]
            if best: keys = sorted(best, key=lambda k: -prefer[k[0]])[:1] + best
        out = collections.Counter()
        for k in keys:
            t = self.text[L].get(k)
            if not t or not t.strip(): continue
            t = t.replace('\r', '').replace('\\n', '\n')
            if not keep_tags: t = TAG.sub('', t)
            t = PHP.sub(_other, t)
            if vals is not None:
                if any(p not in vals for p in PHN.findall(t)): continue
                t = PHN.sub(lambda m: vals[m.group(1)], t)
            if '\n' not in self.text['en'].get(k, '') or not keep_lines:
                t = re.sub(r'[ \t]*\n+[ \t]*', '', t)
            t = re.sub(r'[ \t]+', ' ', t).strip()
            m = BR.match(t)
            if m and not BR.match(norm(self.text['en'].get(k, ''))): t = m.group(1).strip()
            out[t] += 1
        return out.most_common(1)[0][0] if out else None

    def _match_template(self, n):
        low, best = n.lower(), None
        for i in range(0, 7):
            for prefix, rx, names, k in self.templates.get(low[:i], []):
                if len(prefix) != i and not (len(prefix) >= 6 and i == 6): continue
                if not low.startswith(prefix): continue
                m = rx.fullmatch(n)
                if not m: continue
                caps = m.groups(); lit = len(n) - sum(len(c) for c in caps)
                # most of the text must be the game's own words, and the values short
                if lit < 0.5 * len(n) or any(len(c) > 30 for c in caps): continue
                if best is None or lit > best[0]: best = (lit, k, dict(zip(names, caps)))
        return best

    def one(self, s, L, depth=0, prefer=None):
        ck = nl(s).strip()
        if self.content.get(L, {}).get(ck):
            return self.content[L][ck], 'content'
        # Texts made of several game texts, one per line (a monster's description and its tip)
        if depth == 0 and '\n' in nl(s).strip():
            lines = nl(s).split('\n')
            out = []
            for ln in lines:
                if not ln.strip(): out.append(''); continue
                t, _ = self.one(ln, L, 1, prefer)
                if not t: break
                out.append(t)
            else:
                return '\n'.join(out), 'game (parts)'
        keep = bool(TAG.search(s))
        n = norm(s)
        if not n or not re.search('[A-Za-z]', n): return None, None
        keys = self.exact.get(n.lower()) or self.exact.get(n.lower().replace('armour', 'armor'))
        if keys:
            t = self._pick(keys, L, keep_tags=keep, prefer=prefer, keep_lines='\n' in s)
            if t: return t, 'game'
        tm = self._match_template(n)
        if tm:
            t = self._pick([tm[1]], L, tm[2], keep_tags=keep)
            if t: return t, 'game (values)'
        if depth > 2: return None, None
        t = data_patterns.apply(n, L, lambda x: self.one(x, L, depth + 1, prefer)[0])
        if t: return t, 'pattern'
        # Short descriptions joined with ';' ',' or '|' ("after a hit; vs Radiant monsters")
        if len(n) < 240 and re.search(r'; |, | \| ', n) and not re.search(r'[.!?] [A-Z]', n):
            joined = self._list(n, L, depth, prefer)
            if joined: return joined, 'game (parts)'
        m = re.match(r'^(.{2,40}?): (.+)$', n)
        if m:
            a, _ = self.one(m.group(1), L, depth + 1, prefer); b, _ = self.one(m.group(2), L, depth + 1, prefer)
            if a and b: return a + COLON + b, 'game (parts)'
        sents = re.split(r'(?<=[.!?])\s+(?=[A-Z(])', n)
        if len(sents) > 1:
            ts = [self.one(x, L, depth + 1, prefer)[0] for x in sents]
            if all(ts): return ''.join(ts), 'game (parts)'
        return None, None

    SEPS = {'zh-Hans': ('；', '，', ' | '), 'zh-Hant': ('；', '，', ' | '), 'ja': ('；', '、', ' | ')}

    def _list(self, n, L, depth, prefer):
        semi, comma, bar = self.SEPS[L]
        out_semi = []
        for a in n.split('; '):
            out_comma = []
            for b in re.split(r', (?![^()]*\))', a):
                parts = []
                for c in b.split(' | '):
                    t = self.one(c.strip(), L, depth + 1, prefer)[0]
                    if not t: return None
                    parts.append(t)
                out_comma.append(bar.join(parts))
            out_semi.append(comma.join(out_comma))
        return semi.join(out_semi)

    def learn_namespaces(self, found):
        """For each table.column, the game namespaces its unambiguous texts come from."""
        self.ns = collections.defaultdict(collections.Counter)
        for s, paths in found.items():
            keys = self.exact.get(norm(s).lower()) or []
            spaces = {k[0] for k in keys}
            if len(spaces) == 1:
                for p in paths: self.ns[p][next(iter(spaces))] += 1

    def prefer_for(self, paths):
        c = collections.Counter()
        for p in paths: c.update(getattr(self, 'ns', {}).get(p, {}))
        return c or None

    def translate(self, s, L, paths=()):
        c = (s, L)
        if c not in self.cache:
            m = re.fullmatch(r'\[([A-Za-z_]+),([^\]]+)\]', s.strip())  # a raw text key
            if m and self.text[L].get((m.group(1), m.group(2))):
                self.cache[c] = (norm(self.text[L][(m.group(1), m.group(2))]), 'game')
            else:
                self.cache[c] = self.one(s, L, prefer=self.prefer_for(paths))
        return self.cache[c]


def hant_converter(game_hans, game_hant):
    try:
        from opencc import OpenCC
    except ImportError:
        print('opencc not installed (pip install opencc-python-reimplemented): Traditional Chinese gaps stay empty')
        return None
    s2t = OpenCC('s2twp').convert
    gloss = {}
    for k, v in game_hans.items():
        t = game_hant.get(k)
        if t and 3 <= len(v) <= 12 and not re.search(r'[\s\[\]<>{}]', v) and s2t(v) != t: gloss[s2t(v)] = t
    gloss.update({'怪物': '魔物', '冒險家': '冒險者', '繪影卡': '繪影', '盾斧': '充能斧', '輕弩炮': '輕弩槍', '重弩炮': '重弩槍'})
    pat = re.compile('|'.join(map(re.escape, sorted(gloss, key=len, reverse=True))))

    def conv(v):
        t = pat.sub(lambda m: gloss[m.group(0)], s2t(v))
        return t.replace('“', '「').replace('”', '」').replace('‘', '『').replace('’', '』')
    return conv


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--work', required=True, help='folder with pak/ex/en.pkl and <lang>.pkl (C:\\Unpack\\work)')
    ap.add_argument('--db', help='saved copy of the reference tables (JSON {table: [rows]})')
    ap.add_argument('--save-db', help='save the tables read from Supabase to this file')
    ap.add_argument('--out', default='public/i18n')
    ap.add_argument('--content', default='src/i18n/content')
    ap.add_argument('--reports', default='import/reports/i18n')
    a = ap.parse_args()

    ex = os.path.join(a.work, 'pak', 'ex')
    text = {'en': pickle.load(open(os.path.join(ex, 'en.pkl'), 'rb'))}
    for L in LANGS:
        p = os.path.join(ex, f'{L}.pkl')
        if not os.path.exists(p): sys.exit(f'{p} not found: run tools\\data\\extract_languages.py first')
        text[L] = pickle.load(open(p, 'rb'))

    if a.db:
        db = json.load(open(a.db, encoding='utf-8'))
    else:
        print('Reading the reference tables from Supabase (read only)…')
        db = read_supabase()
        if a.save_db:
            json.dump(db, open(a.save_db, 'w', encoding='utf-8'), ensure_ascii=False)
    found = collect_strings(db)
    print(f'{len(found)} different texts in the reference tables')

    content = {}
    for L in LANGS:
        p = os.path.join(a.content, f'{L}.json')
        content[L] = {nl(k).strip(): v for k, v in json.load(open(p, encoding='utf-8')).items()} if os.path.exists(p) else {}
    game = GameText(text, content)
    game.learn_namespaces(found)
    conv = hant_converter(text['zh-Hans'], text['zh-Hant'])

    out = {L: {} for L in LANGS}
    rows = []
    for s in sorted(found, key=str.lower):
        row = {'english': s, 'where': ' '.join(sorted(found[s]))}
        for L in LANGS:
            if content[L].get(nl(s).strip()):
                t, src = content[L][nl(s).strip()], 'content'
            else:
                t, src = game.translate(s, L, found[s])
            row[L], row[L + ' source'] = t or '', src or ''
        if not row['zh-Hant'] and row['zh-Hans'] and conv:
            row['zh-Hant'], row['zh-Hant source'] = conv(row['zh-Hans']), 'converted'
        for L in LANGS:
            if row[L] and row[L] != s: out[L][s] = row[L]
        rows.append(row)

    # names the site writes in its own code (e.g. "Great Jagras" in a guide) still
    # need the game's names, so every game name in the reference data is kept above.
    os.makedirs(a.out, exist_ok=True)
    for L, code in LANGS.items():
        p = os.path.join(a.out, f'game-names.{code}.json')
        with open(p, 'w', encoding='utf-8') as f:
            json.dump(dict(sorted(out[L].items())), f, ensure_ascii=False, separators=(',', ':'))
        print(f'{p}: {len(out[L])} texts ({os.path.getsize(p) // 1024} KB)')

    os.makedirs(a.reports, exist_ok=True)
    cols = ['english', 'where']
    for L in LANGS: cols += [L, L + ' source']
    with open(os.path.join(a.reports, 'data_review.csv'), 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.DictWriter(f, cols); w.writeheader(); w.writerows(rows)
    missing = [r for r in rows if not r['zh-Hans'] or not r['ja']]
    with open(os.path.join(a.reports, 'data_missing.csv'), 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.DictWriter(f, ['english', 'where', 'zh-Hans', 'ja']); w.writeheader()
        for r in missing: w.writerow({k: r[k] for k in ['english', 'where', 'zh-Hans', 'ja']})
    by = collections.Counter(src for r in rows for L in LANGS for src in [r[L + ' source']])
    print(f'{a.reports}/data_review.csv: {len(rows)} texts; sources {dict(by)}')
    print(f'{a.reports}/data_missing.csv: {len(missing)} texts with no Chinese or Japanese yet '
          f'(add them to {a.content}/<lang>.json)')


if __name__ == '__main__':
    main()
