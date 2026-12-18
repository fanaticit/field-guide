#!/usr/bin/env python3
"""
Turn import/MHO_build_effects.csv (skill rows) into a Supabase migration for
public.skill_effects, with the known export mistakes corrected and a plain
"when it works" label for every conditional skill.

Run after each game export:
    python3 scripts/build_skill_effects_sql.py > supabase/migrations/<stamp>_import_skill_effects.sql

Rules (also written in the table comment):
  * One row per skill level row (skills.id) and effect. Values are the total
    at that level (Insight Lv7 = 16), not the increase.
  * Rows with the same buff, stat and value but different triggers are the
    same effect listed twice: they are merged so nothing is counted twice.
  * Rows without numbers are skipped, except where the skill text gives them
    (FILL_FROM_TEXT).
"""
import csv, re, sys
from collections import OrderedDict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "import" / "MHO_build_effects.csv"

# Weapon type numbers used in the export's conditions (same order as weapon_types.sort_order)
WEAPON_TYPES = {1: "Great Sword", 2: "Long Sword", 3: "Sword & Shield", 4: "Dual Blades", 5: "Hammer",
                6: "Hunting Horn", 7: "Lance", 8: "Gunlance", 9: "Switch Axe", 10: "Charge Blade",
                11: "Insect Glaive", 12: "Light Bowgun", 13: "Heavy Bowgun", 14: "Bow"}

# Plain-English "when it works" for conditional skills (all levels of the skill).
LABELS = {
    "Adversity": "After fainting (stacks up to 2 times)",
    "Airborne": "Airborne attacks only",
    "Ammo Enhancement": "Normal, Spread and Pierce ammo only",
    "Battle Spirit": "While the monster is enraged or in Radiant Rage",
    "Bento Lover": "30s after eating BBQ or a portable meal in combat",
    "Bitter Counterstrike": "For each ailment you have",
    "Blessing": "25% chance when you take damage",
    "Bow Skill Boost": "Bow Skills 1–3 only",
    "Capacity Boost": "30s after reloading",
    "Charge Enhancement": "15s after a charged slash or charged blunt attack hits",
    "Charge Up": "While your stamina has been full for 5s",
    "Charged Power Shot": "While holding a charge level with a ranged weapon",
    "Combo Enhancement": "12s after landing 5 hits within 3s",
    "Consecutive Battle": "2 min after slaying a monster (stacks up to 2 times)",
    "Counter Boost": "20s after a Perfect Evade or Parry",
    "Counterstrike": "After being hit by a Flinch Shot-level attack",
    "Demonic Strength": "In Demon Mode (Dual Blades)",
    "Desperation": "While your health is below 61",
    "Fearless": "While you have grey (recoverable) health",
    "Flash Draw": "30s after a draw attack hits",
    "Flawless": "At full health",
    "Foray": "Against monsters with an ailment",
    "Grace Under Pressure": "While a Radiant monster is in Radiant Rage",
    "Hunting Instinct": "120s after using a device or endemic life",
    "Immovable Stance": "30s after triggering ferocity",
    "Intimidation": "15s after building stun with a blunt weapon",
    "Morph Boost": "60s after the weapon transforms",
    "Offensive Defense": "30s after a Perfect Guard",
    "Peril Averted": "30s after recovering from a blight or ailment",
    "Pierce": "30s after hitting the same part 3 times within 8s (Lance)",
    "Piercing Strike": "When a single pierce attack lands 3 or more hits",
    "Radiant Frenzy": "30s while affected by radiant particles (then −10% damage)",
    "Radiant Sense": "Against monsters in Radiant Rage",
    "Relentless Pursuit": "15s after a monster is staggered or suppressed",
    "Sliding Blitz": "60s after sliding",
    "Sneak Attack": "Attacking large monsters from behind",
    "Spirit Bind Blade": "30s after the Spirit Gauge goes up (Long Sword)",
    "Stamina Conversion": "On attack skills that cost stamina",
    "Swift": "After moving a set distance quickly",
    "Unleashed": "90s into a hunt, or after taking 100 damage (lasts 180s)",
    "Unshaken Resolve": "While you have an ailment or Radiant Frenzy",
    "Weakspot Exploit": "When hitting weak points",
    "Weakspot Follow-Up": "75% chance when hitting broken parts",
    "Wrecker": "60s after staggering a monster or breaking a part (Great Sword)",
}
RADIANT_ELEMENT = "Against Radiant monsters (on top of the normal bonus)"

# Corrections to rows the export got wrong: name -> fields to set (all levels)
FIX = {
    "Blessing": dict(target="self", trigger="when taking damage", conditions="25% chance",
                     why="Export pointed at the monster with 'when inflicting a status'; the skill reduces damage you take."),
    "Radiant Frenzy": dict(always_on=False, trigger="while affected by radiant particles", duration_s="30",
                           why="Export marked it always on; it only lasts 30s while affected by radiant particles."),
    "Offensive Defense": dict(trigger="after a Perfect Guard", conditions="",
                              why="Export trigger read 'after taking damage'; it needs a Perfect Guard."),
    "Intimidation": dict(trigger="after building stun", why="Export trigger read 'when inflicting a status'; it is stun buildup with a blunt weapon."),
    "Unleashed": dict(trigger="90s into a hunt or after taking 100 damage", why="Export trigger read 'after losing health quickly'."),
    "Battle Spirit": dict(trigger="while the monster is enraged or in Radiant Rage", why="Export said 'during Radiant Frenzy'; the skill text says enraged or Radiant Rage."),
    "Radiant Sense": dict(trigger="while the monster is in Radiant Rage", why="Export said 'during Radiant Frenzy'; the skill text says Radiant Rage."),
    "Grace Under Pressure": dict(trigger="while a Radiant monster is in Radiant Rage", why="Export said 'during Radiant Frenzy'; the skill text says Radiant Rage."),
    "Charge Enhancement": dict(conditions="specific attack types", why="Export limited it to Great Sword; the skill text says charged slashing or charged blunt attacks."),
}

# Skills with no numbers in the export whose text gives them: name -> (stat, unit, regex)
FILL_FROM_TEXT = {
    "Pierce": ("DamagePercentage", "%", r"damage \+(\d+(?:\.\d+)?)%"),
    "Stamina Conversion": ("DamagePercentage", "%", r"damage \+(\d+(?:\.\d+)?)%"),
    "Unshaken Resolve": ("DamagePercentage", "%", r"damage \+(\d+(?:\.\d+)?)%"),
}

def sql(v):
    if v is None or v == "":
        return "NULL"
    return "'" + str(v).replace("'", "''") + "'"

def num(v):
    try:
        return str(float(v)).rstrip("0").rstrip(".") if v not in ("", None) else "NULL"
    except ValueError:
        return "NULL"

def weapon_label(conditions):
    m = re.search(r"weapon type (\d+)", conditions or "")
    return WEAPON_TYPES.get(int(m.group(1))) if m else None

def main():
    rows = [r for r in csv.DictReader(open(SRC, encoding="utf-8-sig")) if r["Source"] == "Skill"]
    out = OrderedDict()
    filled = set()
    for r in rows:
        name, sid = r["Name"], r["Source ID"]
        fix = FIX.get(name, {})
        stat, unit, value = r["Stat"], r["Unit"], r["Values"]
        source, why = "export", None
        if not stat or r["Data note"]:
            fill = FILL_FROM_TEXT.get(name)
            m = fill and re.search(fill[2], r["Description"], re.I)
            if not m or (sid, fill[0]) in filled:
                continue
            stat, unit, value = fill[0], fill[1], m.group(1)
            filled.add((sid, stat))
            source, why = "corrected", "No numbers in the export; value taken from the skill text."
            always = False
            dm = re.search(r"for (\d+)s", r["Description"])
            trigger, conditions, duration, per_hit, target = "", "", (dm.group(1) if dm else r["Duration (s)"]), False, "self"
        else:
            always = r["Always on"] == "yes"
            trigger, conditions, duration = r["Trigger"], r["Conditions"], r["Duration (s)"]
            per_hit, target = r["Per hit"] == "yes", r["Target"] or "self"
        if fix:
            target = fix.get("target", target)
            trigger = fix.get("trigger", trigger)
            conditions = fix.get("conditions", conditions)
            duration = fix.get("duration_s", duration)
            if "always_on" in fix:
                always = fix["always_on"]
            source, why = "corrected", fix["why"]
        try:
            float(value)
        except ValueError:
            continue
        # Same buff + stat + value listed once per trigger: merge
        key = (sid, r["Buff ID"] or f"row{len(out)}", stat, value, unit)
        if key in out:
            o = out[key]
            if trigger and trigger not in o["triggers"]:
                o["triggers"].append(trigger)
                o["trigger"] = " | ".join(o["triggers"])
            continue
        label = None
        if not always:
            if stat.endswith("DamageResultPercentage") and "Radiant" in (conditions or ""):
                label = RADIANT_ELEMENT
            else:
                label = LABELS.get(name)
            if not label:
                bits = [b for b in [trigger, conditions] if b]
                label = "; ".join(bits) or "When active"
        weapon = weapon_label(conditions)
        if weapon and label and weapon not in label:
            label = f"{label} ({weapon})"
        out[key] = dict(triggers=[trigger] if trigger else [], skill_id=sid, name=name, stat=stat, unit=unit or "flat", value=value, target=target,
                        always_on=always, per_hit=per_hit, trigger=trigger, conditions=conditions,
                        label=label, duration=duration, buff_id=r["Buff ID"], source=source, why=why)

    w = sys.stdout.write
    w("""-- ============================================================
-- Migration: skill effects (generated by scripts/build_skill_effects_sql.py)
--
-- What each skill level actually does, as numbers, so the site can show
-- totals (affinity, crit damage, damage, element, health, defence…).
--   * One row per skill level row (skills.id) and effect; value is the total
--     at that level, unit '%' or 'flat'.
--   * always_on = false rows need a condition: condition_label says when.
--   * source 'corrected' rows differ from the game export; note says why.
-- Everyone can read; only admins can change.
-- ============================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.skill_effects (
  id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  skill_id        TEXT        NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  stat            TEXT        NOT NULL,
  unit            TEXT        NOT NULL CHECK (unit IN ('%', 'flat')),
  value           NUMERIC     NOT NULL,
  target          TEXT        NOT NULL DEFAULT 'self',
  always_on       BOOLEAN     NOT NULL,
  per_hit         BOOLEAN     NOT NULL DEFAULT false,
  trigger         TEXT,
  conditions      TEXT,
  condition_label TEXT,
  duration_s      NUMERIC,
  buff_id         TEXT,
  source          TEXT        NOT NULL DEFAULT 'export' CHECK (source IN ('export', 'corrected', 'manual')),
  note            TEXT,
  is_active       BOOLEAN     NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_skill_effects_skill ON public.skill_effects(skill_id);

ALTER TABLE public.skill_effects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "skill_effects_select_all" ON public.skill_effects;
CREATE POLICY "skill_effects_select_all" ON public.skill_effects FOR SELECT USING (true);

DROP POLICY IF EXISTS "skill_effects_write_admin" ON public.skill_effects;
CREATE POLICY "skill_effects_write_admin" ON public.skill_effects FOR ALL
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'));

-- Re-import: replace what came from the export, keep rows added by hand.
DELETE FROM public.skill_effects WHERE source IN ('export', 'corrected');

INSERT INTO public.skill_effects
  (skill_id, stat, unit, value, target, always_on, per_hit, trigger, conditions, condition_label, duration_s, buff_id, source, note)
SELECT v.skill_id, v.stat, v.unit, v.value::numeric, v.target, v.always_on, v.per_hit, v.trigger, v.conditions,
       v.condition_label, v.duration_s::numeric, v.buff_id, v.source, v.note
FROM (VALUES
""")
    lines = []
    for o in out.values():
        lines.append("  (" + ", ".join([
            sql(o["skill_id"]), sql(o["stat"]), sql(o["unit"]), sql(num(o["value"])), sql(o["target"]),
            "true" if o["always_on"] else "false", "true" if o["per_hit"] else "false",
            sql(o["trigger"]), sql(o["conditions"]), sql(o["label"]),
            sql(num(o["duration"]) if o["duration"] else None), sql(o["buff_id"]), sql(o["source"]), sql(o["why"]),
        ]) + ")")
    w(",\n".join(lines))
    w("""
) AS v(skill_id, stat, unit, value, target, always_on, per_hit, trigger, conditions, condition_label, duration_s, buff_id, source, note)
JOIN public.skills s ON s.id = v.skill_id;  -- skip skills not in the database

COMMIT;
""")
    sys.stderr.write(f"{len(out)} effect rows ({sum(o['source']=='corrected' for o in out.values())} corrected)\n")

if __name__ == "__main__":
    main()
