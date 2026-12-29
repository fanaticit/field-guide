"""
Builds public/i18n/game-names.<lang>.json: English game name -> name in
Simplified Chinese, Traditional Chinese and Japanese, taken from the game's
own text files, so the site uses the same names players see in game.

Inputs
  --locres-dir  folder holding <lang>/Game.locres for en, zh-Hans, zh-Hant, ja
                (extracted from MHMobile/Content/Localization/Game in the APK pak)
  --names       JSON list of English names to translate. Export it from Supabase
                with scripts/i18n/game_names.sql (SELECT only) and save the
                json_agg value as a file.
Output
  public/i18n/game-names.{zh-hans,zh-hant,ja}.json
  import/reports/game_names_review.csv  (every name, its translations and where
                                          each came from, for the reviewers)

Traditional Chinese gaps are filled by converting the Simplified name with
OpenCC (pip install opencc-python-reimplemented); those rows are marked
"converted" in the review file so the reviewers can check them.

Run from the field-guide folder:
  python scripts/i18n/build_game_names.py --locres-dir <dir> --names names.json
"""
import argparse, collections, csv, json, os, re, struct

LANGS = {'zh-Hans': 'zh-hans', 'zh-Hant': 'zh-hant', 'ja': 'ja'}
BRACKETS = re.compile(r'^[\[［【](.*)[\]］】]$')
MARKUP = re.compile(r'[\[［【\]］】\n{}<>]')
TAGS = re.compile(r'<[^>]*>')


def norm(s):
    """Text compared without rich-text tags, case or extra spaces."""
    return re.sub(r'\s+', ' ', TAGS.sub('', s)).strip().lower()


def _fstr(d, p):
    n, = struct.unpack_from('<i', d, p); p += 4
    if n < 0:
        s = d[p:p - 2 * n].decode('utf-16le', 'replace').rstrip('\0'); p += -2 * n
    else:
        s = d[p:p + n].decode('utf-8', 'replace').rstrip('\0'); p += n
    return s, p


def load_locres(path):
    d = open(path, 'rb').read()
    p = 16; ver = d[p]; p += 1
    so, = struct.unpack_from('<q', d, p); p += 8
    if ver >= 2: p += 4
    q = so; n, = struct.unpack_from('<i', d, q); q += 4; strs = []
    for _ in range(n):
        s, q = _fstr(d, q)
        if ver >= 2: q += 4
        strs.append(s)
    out = {}
    nn, = struct.unpack_from('<I', d, p); p += 4
    for _ in range(nn):
        if ver >= 2: p += 4
        ns, p = _fstr(d, p)
        nk, = struct.unpack_from('<I', d, p); p += 4
        for _ in range(nk):
            if ver >= 2: p += 4
            k, p = _fstr(d, p); p += 4
            si, = struct.unpack_from('<i', d, p); p += 4
            out[(ns, k)] = strs[si]
    return out


def clean(v, long=False):
    v = TAGS.sub('', v).strip()
    if long:
        return re.sub(r'[ \t]*\n+[ \t]*', ' ', v)
    v = v.replace('\n', '')
    m = BRACKETS.match(v)
    return m.group(1).strip() if m else v


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--locres-dir', required=True)
    ap.add_argument('--names', required=True)
    ap.add_argument('--out', default='public/i18n')
    ap.add_argument('--report', default='import/reports/game_names_review.csv')
    a = ap.parse_args()

    text = {L: load_locres(os.path.join(a.locres_dir, L, 'Game.locres')) for L in ['en', *LANGS]}
    names = json.load(open(a.names, encoding='utf-8'))
    idx = collections.defaultdict(list); idxl = collections.defaultdict(list); idxn = collections.defaultdict(list)
    for k, v in text['en'].items():
        idx[v.strip()].append(k); idxl[v.strip().lower()].append(k); idxn[norm(v)].append(k)

    try:
        from opencc import OpenCC
        s2t = OpenCC('s2twp').convert
    except ImportError:
        s2t = None
        print('opencc not installed: Traditional Chinese gaps stay in English')

    out = {L: {} for L in LANGS}
    rows = []
    for n in sorted(set(names)):
        s = n.strip()
        keys = idx.get(s) or idxl.get(s.lower()) or idx.get(s.replace('Armour', 'Armor')) or idxn.get(norm(s)) or []
        long = len(s) > 40  # descriptions: keep punctuation, join lines
        row = {'english': n}
        for L in LANGS:
            vals = [text[L][k] for k in keys if text[L].get(k)]
            good = (vals if long else [v for v in vals if not MARKUP.search(v)]) or vals
            c = collections.Counter(clean(v, long) for v in good)
            if c:
                row[L] = c.most_common(1)[0][0]; row[L + ' source'] = 'game'
        if 'zh-Hant' not in row and 'zh-Hans' in row and s2t:
            row['zh-Hant'] = s2t(row['zh-Hans']); row['zh-Hant source'] = 'converted'
        for L in LANGS:
            if row.get(L) and row[L] != n:
                out[L][n] = row[L]
        rows.append(row)

    os.makedirs(a.out, exist_ok=True)
    for L, code in LANGS.items():
        p = os.path.join(a.out, f'game-names.{code}.json')
        with open(p, 'w', encoding='utf-8') as f:
            json.dump(dict(sorted(out[L].items())), f, ensure_ascii=False, separators=(',', ':'))
        print(f'{p}: {len(out[L])} names')
    os.makedirs(os.path.dirname(a.report), exist_ok=True)
    cols = ['english']
    for L in LANGS: cols += [L, L + ' source']
    with open(a.report, 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.DictWriter(f, cols); w.writeheader(); w.writerows(rows)
    missing = [r['english'] for r in rows if 'zh-Hans' not in r]
    print(f'{a.report}: {len(rows)} rows, {len(missing)} not found in the game text')


if __name__ == '__main__':
    main()
