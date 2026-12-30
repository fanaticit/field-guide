"""
Sentences the site's own scripts write into the database from a fixed pattern
(buddy pairing reasons, speed-run board notes, meal unlock text, journey
requirements…). Each pattern says how the same sentence reads in Chinese and
Japanese; the names inside it (adventurers, skills, items, areas) are taken
from the game's own text by build_game_text.py.

Group names in the patterns:
  n…     kept as written (numbers, dates)
  e…     an element (Fire, Water…)
  k…     a trigger kind (charge, combo, parry…)
  …L     a list "a, b, c (+2 more)", each item translated
  …S     a list "a; b; c", each item translated
  others translated (game names first)
A pattern only applies when every part of it can be translated.
"""
import re

ELEMENT = {
    'zh-Hans': {'fire': '火', 'water': '水', 'thunder': '雷', 'ice': '冰', 'dragon': '龙'},
    'zh-Hant': {'fire': '火', 'water': '水', 'thunder': '雷', 'ice': '冰', 'dragon': '龍'},
    'ja': {'fire': '火', 'water': '水', 'thunder': '雷', 'ice': '氷', 'dragon': '龍'},
}
KIND = {
    'zh-Hans': {'charge': '蓄力', 'combo': '连击', 'ferocity': '刚猛', 'pierce': '贯突', 'shield': '护盾', 'airborne': '腾空',
                'draw weapon': '拔刀', 'parry': '招架', 'rupture': '绽裂', 'charge blade': '盾斧', 'parry / ferocity': '招架／刚猛'},
    'zh-Hant': {'charge': '蓄力', 'combo': '連擊', 'ferocity': '剛猛', 'pierce': '貫突', 'shield': '護盾', 'airborne': '騰空',
                'draw weapon': '拔刀', 'parry': '招架', 'rupture': '綻裂', 'charge blade': '充能斧', 'parry / ferocity': '招架／剛猛'},
    'ja': {'charge': '溜め', 'combo': '連撃', 'ferocity': '剛猛', 'pierce': '貫突', 'shield': 'シールド', 'airborne': '滞空',
           'draw weapon': '抜刀', 'parry': 'かわし', 'rupture': '裂破', 'charge blade': 'チャージアックス', 'parry / ferocity': 'かわし／剛猛'},
}
# Words the pairing script uses for moves that have no single name in the game.
WORDS = {
    'zh-Hans': {'other skill effects': '其他技能效果', 'attack button move': '攻击键招式', 'burst button move': '爆发键招式',
                'react button move': '应对键招式', 'any charge blade attack': '任意盾斧攻击', 'charge blade weapon': '盾斧武器'},
    'zh-Hant': {'other skill effects': '其他技能效果', 'attack button move': '攻擊鍵招式', 'burst button move': '爆發鍵招式',
                'react button move': '應對鍵招式', 'any charge blade attack': '任意充能斧攻擊', 'charge blade weapon': '充能斧武器'},
    'ja': {'other skill effects': 'その他のスキル効果', 'attack button move': '攻撃ボタンの技', 'burst button move': '必殺ボタンの技',
           'react button move': '回避ボタンの技', 'any charge blade attack': 'チャージアックスの全攻撃', 'charge blade weapon': 'チャージアックス'},
}
MORE = {'zh-Hans': '（另有{n}个）', 'zh-Hant': '（另有{n}個）', 'ja': '（ほか{n}個）'}
LIST_SEP = {'zh-Hans': '、', 'zh-Hant': '、', 'ja': '、'}
SEMI_SEP = {'zh-Hans': '；', 'zh-Hant': '；', 'ja': '／'}

BONUS = r"(?: Bonus: (?P<b>.+?)'s (?P<s>.+?) also reacts to (?P<k2>[a-z /]+) \((?P<m2L>.+)\)\.)?"

# (English pattern, {language: text}). {bonus} is filled from BONUS above.
PATTERNS = [
    (r"(?P<a>.+?) triggers it \((?P<k>[a-z /]+)\) with (?P<mL>.+?); but (?P=a) deals (?P<e>\w+) damage, so the (?P<e2>\w+) boost is wasted\." + BONUS,
     {'zh-Hans': '{a}通过{mL}触发（{k}）；但{a}造成{e}属性伤害，{e2}属性加成无效。{bonus}',
      'zh-Hant': '{a}透過{mL}觸發（{k}）；但{a}造成{e}屬性傷害，{e2}屬性加成無效。{bonus}',
      'ja': '{a}は{mL}で発動させる（{k}）。ただし{a}は{e}属性ダメージを与えるため、{e2}属性の強化は無駄になる。{bonus}'}),
    (r"(?P<a>.+?) triggers it \((?P<k>[a-z /]+)\) with (?P<mL>.+?); (?P=a) is an? (?P<e>\w+) adventurer, so the (?P<e2>\w+) boost applies\." + BONUS,
     {'zh-Hans': '{a}通过{mL}触发（{k}）；{a}是{e}属性冒险家，{e2}属性加成生效。{bonus}',
      'zh-Hant': '{a}透過{mL}觸發（{k}）；{a}是{e}屬性冒險者，{e2}屬性加成生效。{bonus}',
      'ja': '{a}は{mL}で発動させる（{k}）。{a}は{e}属性の冒険者なので、{e2}属性の強化が有効。{bonus}'}),
    (r"The Fated (?P<w>.+?) triggers it \((?P<k>[a-z /]+)\) with (?P<mL>.+?)\. Use an? (?P<e>\w+) (?P=w) \((?P<n>\d+) in game\)\." + BONUS,
     {'zh-Hans': '主角冒险家的{w}通过{mL}触发（{k}）。请使用{e}属性{w}（游戏中共{n}把）。{bonus}',
      'zh-Hant': '主角冒險者的{w}透過{mL}觸發（{k}）。請使用{e}屬性{w}（遊戲中共{n}把）。{bonus}',
      'ja': '主人公冒険者の{w}は{mL}で発動させる（{k}）。{e}属性の{w}を使おう（ゲーム内に{n}本）。{bonus}'}),
    (r"It helps stamina, which these skills consume\. (?P<a>.+?) spends stamina on (?P<mL>.+)\.",
     {'zh-Hans': '可弥补这些招式消耗的耐力。{a}会在{mL}上消耗耐力。',
      'zh-Hant': '可彌補這些招式消耗的耐力。{a}會在{mL}上消耗耐力。',
      'ja': 'これらのスキルで消費するスタミナを補える。{a}は{mL}でスタミナを消費する。'}),
    (r"It rewards suppressing monsters\. (?P<a>.+?) suppresses with (?P<mL>.+)\.",
     {'zh-Hans': '压制怪物时能发挥作用。{a}可通过{mL}压制怪物。',
      'zh-Hant': '壓制魔物時能發揮作用。{a}可透過{mL}壓制魔物。',
      'ja': 'モンスターを制圧すると効果を発揮する。{a}は{mL}で制圧できる。'}),
    (r"Fated Adventurer \((?P<w>.+)\)",
     {'zh-Hans': '主角冒险家（{w}）', 'zh-Hant': '主角冒險者（{w}）', 'ja': '主人公冒険者（{w}）'}),
    # Investigation Journey requirements
    (r"Complete (?P<n>\d+) Investigation Notes studies \(any monster\)",
     {'zh-Hans': '完成{n}个调查笔记课题（任意怪物）', 'zh-Hant': '完成{n}個調查筆記課題（任意魔物）', 'ja': '調査ノートの課題を{n}個達成（モンスター不問）'}),
    (r"Server open for (?P<n>\d+) days?",
     {'zh-Hans': '开服{n}天', 'zh-Hant': '開服{n}天', 'ja': 'サーバー開始から{n}日'}),
    # Speed-run board notes
    (r"(?P<e>\w+) damage \+(?P<n>\d+)%, (?P<e2>\w+) damage \+(?P<n2>\d+)%\.",
     {'zh-Hans': '{e}属性伤害+{n}%，{e2}属性伤害+{n2}%。', 'zh-Hant': '{e}屬性傷害+{n}%，{e2}屬性傷害+{n2}%。', 'ja': '{e}属性ダメージ+{n}%、{e2}属性ダメージ+{n2}%。'}),
    (r"Recommended Hunting Power (?P<n>[\d,]+) for both fights\.",
     {'zh-Hans': '两场战斗的推荐狩猎力均为{n}。', 'zh-Hant': '兩場戰鬥的推薦狩獵力均為{n}。', 'ja': '推奨狩猟力は2戦とも{n}。'}),
    (r"Recommended Hunting Power (?P<n>[\d,]+), then (?P<n2>[\d,]+)\.",
     {'zh-Hans': '推荐狩猎力：第一场{n}，第二场{n2}。', 'zh-Hant': '推薦狩獵力：第一場{n}，第二場{n2}。', 'ja': '推奨狩猟力：1戦目{n}、2戦目{n2}。'}),
    (r"Recommended Hunting Power (?P<n>[\d,]+)\.",
     {'zh-Hans': '推荐狩猎力{n}。', 'zh-Hant': '推薦狩獵力{n}。', 'ja': '推奨狩猟力{n}。'}),
    (r"The Fated Adventurer only earns bonus coins with the (?P<w>.+)\.",
     {'zh-Hans': '主角冒险家只有使用{w}时才能获得额外代币。', 'zh-Hant': '主角冒險者只有使用{w}時才能獲得額外代幣。', 'ja': '主人公冒険者は{w}を使ったときのみボーナスコインを獲得できる。'}),
    # Dates the site writes for content that isn't out yet
    (r"Spoiler: Coming (?P<n>\d{4}-\d\d-\d\d \d\d:\d\d UTC)",
     {'zh-Hans': '剧透：{n}推出', 'zh-Hant': '劇透：{n}推出', 'ja': 'ネタバレ：{n}に登場'}),
    (r"Coming (?P<n>\d{4}-\d\d-\d\d \d\d:\d\d UTC)",
     {'zh-Hans': '{n}推出', 'zh-Hant': '{n}推出', 'ja': '{n}に登場'}),
    # Meal unlocks
    (r"Consume (?P<n>\d+) (?P<i>.+?) to unlock the recipe \((?P=i): (?P<srcS>.+)\)",
     {'zh-Hans': '消耗{n}个{i}解锁食谱（{i}：{srcS}）', 'zh-Hant': '消耗{n}個{i}解鎖食譜（{i}：{srcS}）', 'ja': '{i}を{n}個消費してレシピを解放（{i}：{srcS}）'}),
    (r"Use the (?P<i>.+? Scroll) \(from: (?P<srcS>.+)\)",
     {'zh-Hans': '使用{i}（获取途径：{srcS}）', 'zh-Hant': '使用{i}（獲取途徑：{srcS}）', 'ja': '{i}を使用（入手方法：{srcS}）'}),
    (r"Exploration: (?P<n>\d+)% completion of area (?P<n2>\d+) \((?P<a>.+)\)",
     {'zh-Hans': '探索：区域{n2}（{a}）完成度{n}%', 'zh-Hant': '探索：區域{n2}（{a}）完成度{n}%', 'ja': '探索：エリア{n2}（{a}）達成度{n}%'}),
    (r"Trial Expedition: floor (?P<n>\d+)",
     {'zh-Hans': '试炼远征：第{n}层', 'zh-Hant': '試煉遠征：第{n}層', 'ja': '遠征の試練：{n}階'}),
    (r"Quest: (?P<q>.+)",
     {'zh-Hans': '任务：{q}', 'zh-Hant': '任務：{q}', 'ja': 'クエスト：{q}'}),
]
COMPILED = [(re.compile(p), t) for p, t in PATTERNS]
BONUS_TEXT = {
    'zh-Hans': '加成：{b}的{s}也会对{k2}（{m2L}）产生反应。',
    'zh-Hant': '加成：{b}的{s}也會對{k2}（{m2L}）產生反應。',
    'ja': 'ボーナス：{b}の{s}も{k2}（{m2L}）に反応する。',
}


def apply(text, lang, translate):
    """The sentence in `lang`, or None. `translate(s)` translates one name or phrase (or None)."""
    def part(name, value):
        if value is None: return ''
        if name.startswith('n'): return value
        if name.startswith('e'): return ELEMENT[lang].get(value.lower())
        if name.startswith('k'): return KIND[lang].get(value.lower())
        if name.endswith('L') or name.endswith('S'):
            sep = ', ' if name.endswith('L') else '; '
            more = re.search(r'\s*\(\+(\d+) more\)$', value)
            items = (value[:more.start()] if more else value).split(sep)
            out = []
            for it in items:
                t = WORDS[lang].get(it.strip().lower()) or translate(it.strip())
                if not t: return None
                out.append(t)
            joined = (LIST_SEP if name.endswith('L') else SEMI_SEP)[lang].join(out)
            return joined + (MORE[lang].format(n=more.group(1)) if more else '')
        return WORDS[lang].get(value.lower()) or translate(value)

    for rx, tpl in COMPILED:
        m = rx.fullmatch(text)
        if not m: continue
        vals = {}
        for name, value in m.groupdict().items():
            if name in ('b', 's', 'k2', 'm2L'): continue
            t = part(name, value)
            if t is None: return None
            vals[name] = t
        bonus = ''
        if m.groupdict().get('b'):
            bv = {n: part(n, m.group(n)) for n in ('b', 's', 'k2', 'm2L')}
            if any(v is None for v in bv.values()): return None
            bonus = BONUS_TEXT[lang].format(**bv)
        return tpl[lang].format(bonus=bonus, **vals)
    return None
