// ─────────────────────────────────────────────────────────────
// Detail views for the public reference pages. Each one renders a
// plain-language summary first (the part AI answers tend to quote),
// then the facts and tables, then links to related pages.
//
// Text: x.t(…) is the site's wording, x.name(…) a game name as the game
// shows it in the page's language, x.label(…) a data value ("fire").
// ─────────────────────────────────────────────────────────────
import { Link } from '../../i18n/router';
import type {
  AdventurerPage,
  BuddyPage,
  MonsterPage,
  VisagePage,
  WeaponPage,
  AdventurerGift,
  BuddyPairingRef,
} from '../../seo/publicData';
import { formatWeaponAffinity, weaponTypeName } from '../../seo/publicData';
import { REFERENCE } from '../../seo/pages';
import {
  adventurerSummary,
  buddySummary,
  monsterSummary,
  visageSummary,
  weaponSummary,
} from '../../seo/summaries';
import ReferenceShell, { DataTable, FactList, LinkChips, Section } from './ReferenceShell';
import { msg } from '../../i18n/translate';
import { useText, type Text } from '../../i18n/text';
import { CoreEffectSeasonNote } from '../visage/CoreEffectSeasonNote';
import { coreEffectTextClass } from '../../lib/visageCoreSeason';

const GIFT_PREFERENCE_LABEL: Record<AdventurerGift['preference'], string> = {
  favourite: msg('Favourite'),
  neutral: msg('Neutral'),
  disliked: msg('Disliked'),
};

/** Numbers with thousands separators ("12,500") — the same in all four languages. */
const n = (v: number) => v.toLocaleString('en-GB');

/** Plain-text summary of an adventurer's gift preferences (the part search engines and assistants quote). */
function AdventurerGiftSummary({ name, gifts, x }: { name: string; gifts: AdventurerGift[]; x: Text }) {
  const { t } = x;
  const names = (pref: AdventurerGift['preference']) => gifts.filter((g) => g.preference === pref).map((g) => x.name(g.name));
  const favourites = names('favourite');
  const disliked = names('disliked');
  const best = gifts[0];
  const fav = gifts.find((g) => g.preference === 'favourite');
  const dis = gifts.find((g) => g.preference === 'disliked');
  const neutral = gifts.find((g) => g.preference === 'neutral');
  const sep = x.locale === 'en' ? ', ' : '、';
  return (
    <div className="mb-3 space-y-1.5 text-sm leading-relaxed text-mh-slate-200">
      {favourites.length > 0 && (
        <p>
          <strong className="text-white">{t('{name}’s favourite gifts', { name })}</strong>
          {fav ? t(' ({multiplier}% bond)', { multiplier: fav.multiplier }) : ''}
          {t(': {list}.', { list: favourites.join(sep) })}
        </p>
      )}
      {disliked.length > 0 && (
        <p>
          <strong className="text-white">{t('Gifts {name} dislikes', { name })}</strong>
          {dis ? t(' ({multiplier}% bond)', { multiplier: dis.multiplier }) : ''}
          {t(': {list}.', { list: disliked.join(sep) })}
        </p>
      )}
      {best && (
        <p>
          {t('The most bond comes from {gifts} at +{bond} bond per gift.', {
            gifts: gifts
              .filter((g) => g.bond_gained === best.bond_gained)
              .map((g) => x.name(g.name))
              .join(t(' or ')),
            bond: n(best.bond_gained),
          })}
          {neutral ? t(' Neutral gifts give the normal {multiplier}% bond.', { multiplier: neutral.multiplier }) : ''}
        </p>
      )}
    </div>
  );
}

const PAIRING_RATING_LABEL: Record<BuddyPairingRef['rating'], string> = {
  best: msg('Best'),
  good: msg('Good'),
  general: msg('General (squad-wide)'),
  trigger_only: msg('Trigger only (element wasted)'),
};

/** Plain-text summary of which adventurers suit a buddy (the part search engines and assistants quote). */
function BuddyPairingSummary({ name, pairings, x }: { name: string; pairings: BuddyPairingRef[]; x: Text }) {
  const { t } = x;
  const names = (rating: BuddyPairingRef['rating']) =>
    pairings.filter((p) => p.rating === rating).map((p) => x.name(p.name));
  const sep = x.locale === 'en' ? ', ' : '、';
  const best = names('best');
  const good = names('good');
  const wasted = names('trigger_only');
  return (
    <div className="mb-3 space-y-1.5 text-sm leading-relaxed text-mh-slate-200">
      {best.length > 0 && (
        <p>
          <strong className="text-white">{t('Best adventurers for {name}', { name })}</strong>
          {t(': {list}.', { list: best.join(sep) })}
        </p>
      )}
      {good.length > 0 && (
        <p>
          <strong className="text-white">{t('Good adventurers for {name}', { name })}</strong>
          {t(': {list}.', { list: good.join(sep) })}
        </p>
      )}
      {wasted.length > 0 && (
        <p>
          {t('{list} trigger {name}’s Core Passive but deal a different element, so the boost is wasted.', {
            list: wasted.join(sep),
            name,
          })}
        </p>
      )}
    </div>
  );
}

const VISAGE_LEVEL_LABELS = [msg('Fine'), msg('Rare'), msg('Epic'), msg('Superior'), msg('Superior+')];

/** Joins the short facts under a page title ("Fanged Wyvern · Low tier"). */
const dot = (items: (string | false | null | undefined | 0)[]) => items.filter(Boolean).join(' · ');

// ── Monster ───────────────────────────────────────────────────

export function MonsterDetail({ page }: { page: MonsterPage }) {
  const x = useText();
  const { t, label } = x;
  const m = page.monster;
  const ref = REFERENCE.monsters;
  const name = x.name(m.name);
  const sep = x.locale === 'en' ? ', ' : '、';
  return (
    <ReferenceShell
      crumbs={[
        { label: t('Home'), path: '/' },
        { label: t(ref.plural), path: '/monsters' },
        { label: name, path: `/monsters/${page.slug}` },
      ]}
      title={name}
      subtitle={dot([
        m.species && label(m.species),
        m.tier && t('{tier} tier', { tier: label(m.tier) }),
        m.is_radiant && t('Radiant'),
        // English pages show the Japanese name; other languages show the English one
        x.locale === 'en' ? m.name_ja : name !== m.name ? m.name : null,
      ])}
      image={m.icon}
      tool={{ label: t('Track Monster Study'), path: `${ref.toolPath}?monster=${encodeURIComponent(m.id)}` }}
      updatedAt={page.fetchedAt}
    >
      <Section title={t('Overview')}>
        <p className="mb-3 text-sm leading-relaxed text-mh-slate-200">{monsterSummary(page, x)}</p>
        <FactList
          facts={[
            [t('Species'), m.species ? label(m.species) : null],
            [t('Tier'), m.tier ? label(m.tier) : null],
            [t('Elements'), m.elements.length ? m.elements.map(label).join(sep) : t('None')],
            [t('Weaknesses'), m.weaknesses.length ? m.weaknesses.map(label).join(sep) : null],
            [t('Variant of'), page.parent ? <Link key="link" to={`/monsters/${page.parent.slug}/`} className="underline hover:text-mh-gold-400">{x.name(page.parent.name)}</Link> : null],
            [x.locale === 'en' ? 'Japanese name' : t('English name'), x.locale === 'en' ? m.name_ja : m.name],
            ...(x.locale !== 'en' && x.locale !== 'ja' ? [[t('Japanese name'), m.name_ja] as [string, string | null]] : []),
          ]}
        />
      </Section>

      {m.description && (
        <Section title={t('About {name}', { name })} id="description">
          {x.locale !== 'en' && <p className="mb-2 text-[11px] text-mh-slate-500">{t('This description is in English.')}</p>}
          {m.description
            .split(/\n+/)
            .map((para) => para.trim())
            .filter(Boolean)
            .map((para, i) => (
              <p key={i} lang={x.locale === 'en' ? undefined : 'en'} className="mb-3 text-sm leading-relaxed text-mh-slate-200 last:mb-0">
                {para}
              </p>
            ))}
        </Section>
      )}

      {page.hitzones.length > 0 && (
        <Section title={t('{name} hitzones', { name })} id="hitzones">
          <p className="mb-2 text-xs text-mh-slate-400">
            {t('Higher numbers take more damage. Physical values are for cutting, impact (blunt) and shot (ranged) attacks.')}
          </p>
          <DataTable
            caption={t('{name} hitzone values', { name })}
            headers={[t('Part'), t('Cut'), t('Impact'), t('Shot'), label('fire'), label('water'), label('thunder'), label('ice'), label('dragon'), t('Weak point')]}
            rows={page.hitzones.map((h) => [
              h.state ? `${x.part(h.part)} (${label(h.state)})` : x.part(h.part),
              h.cut, h.impact, h.shot, h.fire, h.water, h.thunder, h.ice, h.dragon,
              h.weak_point_stars ? '★'.repeat(h.weak_point_stars) : '–',
            ])}
          />
        </Section>
      )}

      {page.levels.length > 0 && (
        <Section title={t('{name} hunt levels & stats', { name })} id="levels">
          <DataTable
            caption={t('{name} hunt levels', { name })}
            headers={[t('Hunt'), t('Difficulty'), t('Monster level'), t('Suggested hunt power'), t('Health'), t('Attack')]}
            rows={page.levels.map((l) => [t(l.content), l.hunt_difficulty, l.monster_level, l.suggested_hunt_power, l.health, l.attack])}
          />
        </Section>
      )}

      {(page.weapons.length > 0 || page.armourSets.length > 0 || page.visages.length > 0) && (
        <Section title={t('Gear from {name}', { name })}>
          {page.weapons.length > 0 && (
            <div className="mb-3">
              <h3 className="mb-2 text-xs font-semibold text-mh-slate-300">{t('Weapons')}</h3>
              <LinkChips base="weapons" items={page.weapons.map((w) => ({ name: `${x.name(w.name)} (${x.name(weaponTypeName(w.weapon_type_id))})`, slug: w.slug }))} />
            </div>
          )}
          {page.armourSets.length > 0 && (
            <div className="mb-3">
              <h3 className="mb-2 text-xs font-semibold text-mh-slate-300">{t('Armour')}</h3>
              <ul className="space-y-1 text-sm text-mh-slate-200">
                {page.armourSets.map((s) => (
                  <li key={`${s.name}-${s.variant ?? ''}`}>
                    {x.name(s.name)}
                    {s.variant ? ` (${label(s.variant)})` : ''} — {s.slots.map((slot) => t(label(slot))).join(sep)}
                  </li>
                ))}
              </ul>
              <Link to="/armory/armour" className="mt-1 inline-block text-xs text-mh-gold-400 underline">
                {t('Compare armour skills')}
              </Link>
            </div>
          )}
          {page.visages.length > 0 && (
            <div>
              <h3 className="mb-2 text-xs font-semibold text-mh-slate-300">{t('Visage Cards')}</h3>
              <LinkChips base="visages" items={page.visages.map((v) => ({ ...v, name: x.name(v.name) }))} />
            </div>
          )}
        </Section>
      )}

      {page.variants.length > 0 && (
        <Section title={t('{name} variants', { name })}>
          <LinkChips base="monsters" items={page.variants.map((v) => ({ ...v, name: x.name(v.name) }))} />
        </Section>
      )}
    </ReferenceShell>
  );
}

// ── Weapon ────────────────────────────────────────────────────

export function WeaponDetail({ page }: { page: WeaponPage }) {
  const x = useText();
  const { t, label } = x;
  const w = page.weapon;
  const ref = REFERENCE.weapons;
  const type = x.name(weaponTypeName(w.weapon_type_id));
  const name = x.name(w.name);
  return (
    <ReferenceShell
      crumbs={[
        { label: t('Home'), path: '/' },
        { label: t(ref.plural), path: '/weapons' },
        { label: name, path: `/weapons/${page.slug}` },
      ]}
      title={name}
      subtitle={dot([
        type,
        w.element_type && label(w.element_type),
        w.rarity != null && t('Rarity {range}', { range: `${w.rarity}${w.max_rarity ? `–${w.max_rarity}` : ''}` }),
        w.is_apex && t('Apex'),
      ])}
      image={w.image}
      tool={{ label: t('Compare & track'), path: `${ref.toolPath}?weapon=${encodeURIComponent(w.id)}` }}
      updatedAt={page.fetchedAt}
    >
      <Section title={t('Overview')}>
        <p className="mb-3 text-sm leading-relaxed text-mh-slate-200">{weaponSummary(page, x)}</p>
        {w.description && <p className="mb-3 text-sm italic text-mh-slate-400">{x.name(w.description)}</p>}
        <FactList
          facts={[
            [t('Weapon type'), type],
            [t('Made from'), page.monster ? <Link key="link" to={`/monsters/${page.monster.slug}/`} className="underline hover:text-mh-gold-400">{x.name(page.monster.name)}</Link> : null],
            [t('Series'), w.series ? x.name(w.series) : null],
            [t('Attack'), w.attack],
            [t('Element'), w.element_type ? `${label(w.element_type)}${w.element_damage ? ` ${w.element_damage}` : ''}` : null],
            [t('Affinity'), formatWeaponAffinity(w.affinity)],
            [t('Sharpness'), w.sharpness ? t(w.sharpness) : null],
            [t('Decoration slots'), w.deco_slots.length ? w.deco_slots.join(', ') : null],
            [t('Rarity'), w.rarity != null ? (w.max_rarity ? t('{rarity} (max {max})', { rarity: w.rarity, max: w.max_rarity }) : `${w.rarity}`) : null],
            [t('Max name'), w.max_name && w.max_name !== w.name ? x.name(w.max_name) : null],
            [t('Apex season'), w.is_apex ? w.apex_season ?? t('Yes') : null],
            [t('How to obtain'), w.source_detail != null ? x.name(w.source_detail) : w.source_type ? label(w.source_type) : null],
          ]}
        />
      </Section>

      {page.upgrades.length > 0 && (
        <Section title={t('{name} upgrade stats', { name })}>
          <DataTable
            caption={t('{name} stats by rarity', { name })}
            headers={[t('Rarity'), t('Name'), t('Attack'), t('Affinity'), t('Element'), t('Required level')]}
            rows={page.upgrades.map((u) => [
              u.rarity,
              x.name(u.name ?? w.name),
              u.attack,
              formatWeaponAffinity(u.affinity),
              u.element_type && u.element_type !== 'raw' ? `${label(u.element_type)} ${u.element_damage ?? ''}`.trim() : t('Raw'),
              u.required_level,
            ])}
          />
        </Section>
      )}

      <p className="text-xs text-mh-slate-500">
        {t('See all')}{' '}
        <Link to="/weapons/" className="underline hover:text-mh-gold-400">{t('{type} and other weapons', { type })}</Link>
        {x.locale === 'en' ? '.' : t('.')}
      </p>
    </ReferenceShell>
  );
}

// ── Adventurer ────────────────────────────────────────────────

export function AdventurerDetail({ page }: { page: AdventurerPage }) {
  const x = useText();
  const { t, label } = x;
  const a = page.adventurer;
  const ref = REFERENCE.adventurers;
  const name = x.name(a.name);
  const sep = x.locale === 'en' ? ', ' : '、';
  return (
    <ReferenceShell
      crumbs={[
        { label: t('Home'), path: '/' },
        { label: t(ref.plural), path: '/adventurers' },
        { label: name, path: `/adventurers/${page.slug}` },
      ]}
      title={name}
      subtitle={dot([
        a.title && x.name(a.title),
        a.role && t(a.role),
        a.weapon_type && x.name(weaponTypeName(a.weapon_type)),
        a.element_specialization && label(a.element_specialization),
      ])}
      image={a.image}
      tool={{ label: t('Track recruitment'), path: `${ref.toolPath}?adventurer=${encodeURIComponent(a.id)}` }}
      updatedAt={page.fetchedAt}
    >
      <Section title={t('Overview')}>
        <p className="mb-3 text-sm leading-relaxed text-mh-slate-200">{adventurerSummary(page, x)}</p>
        {a.description && <p className="mb-3 text-sm text-mh-slate-300">{x.name(a.description)}</p>}
        <FactList
          facts={[
            [t('Role'), a.role ? t(a.role) : null],
            [t('Rarity'), a.rarity ? label(a.rarity) : null],
            [t('Weapon'), a.weapon_type ? x.name(weaponTypeName(a.weapon_type)) : null],
            [t('Other weapons'), a.allowed_weapon_types.filter((wt) => wt !== a.weapon_type).map((wt) => x.name(weaponTypeName(wt))).join(sep) || null],
            [t('Element'), a.element_specialization ? label(a.element_specialization) : null],
            [t('Starting buddy'), page.defaultBuddy ? <Link key="link" to={`/buddies/${page.defaultBuddy.slug}/`} className="underline hover:text-mh-gold-400">{x.name(page.defaultBuddy.name)}</Link> : a.default_buddy ? x.name(a.default_buddy) : null],
            [x.locale === 'en' ? 'Japanese name' : t('English name'), x.locale === 'en' ? a.name_ja : a.name],
            ...(x.locale !== 'en' && x.locale !== 'ja' ? [[t('Japanese name'), a.name_ja] as [string, string | null]] : []),
          ]}
        />
      </Section>

      {a.playstyle && (
        <Section title={t('Playstyle')}>
          <p className="text-sm leading-relaxed text-mh-slate-200" lang={x.locale !== 'en' && x.name(a.playstyle) === a.playstyle ? 'en' : undefined}>{x.name(a.playstyle)}</p>
        </Section>
      )}

      {page.skills.length > 0 && (
        <Section title={t('{name} skills', { name })}>
          <dl className="space-y-3">
            {page.skills.map((s) => (
              <div key={s.name}>
                <dt className="text-sm font-semibold text-white">
                  {x.name(s.name)}
                  {s.skill_type && <span className="ml-2 text-[11px] font-normal text-mh-slate-500">{s.skill_type.split(' / ').map((st) => t(label(st))).join(' / ')}</span>}
                </dt>
                {s.description && <dd className="text-sm text-mh-slate-300">{x.name(s.description)}</dd>}
              </div>
            ))}
          </dl>
        </Section>
      )}

      {page.gifts.length > 0 && (
        <Section title={t('Best gifts for {name}', { name })}>
          <AdventurerGiftSummary name={name} gifts={page.gifts} x={x} />
          <DataTable
            caption={t('{name} bond gifts and bond gained per gift', { name })}
            headers={[t('Gift'), t('Category'), t('Preference'), t('Bond multiplier'), t('Bond gained')]}
            rows={page.gifts.map((g) => [
              x.name(g.name),
              x.name(g.category),
              t(GIFT_PREFERENCE_LABEL[g.preference]),
              `${g.multiplier}%`,
              `+${n(g.bond_gained)}`,
            ])}
          />
        </Section>
      )}

      {a.traits.length > 0 && (
        <Section title={t('Traits')}>
          <dl className="space-y-3">
            {a.traits.map((tr) => (
              <div key={tr.name}>
                <dt className="text-sm font-semibold text-white">{x.name(tr.name)}</dt>
                <dd className="text-sm text-mh-slate-300">{x.name(tr.description)}</dd>
              </div>
            ))}
          </dl>
        </Section>
      )}
    </ReferenceShell>
  );
}

// ── Buddy ─────────────────────────────────────────────────────

export function BuddyDetail({ page }: { page: BuddyPage }) {
  const x = useText();
  const { t, label } = x;
  const b = page.buddy;
  const ref = REFERENCE.buddies;
  const name = x.name(b.name);
  return (
    <ReferenceShell
      crumbs={[
        { label: t('Home'), path: '/' },
        { label: t(ref.plural), path: '/buddies' },
        { label: name, path: `/buddies/${page.slug}` },
      ]}
      title={name}
      subtitle={dot([b.tier, b.role && t(b.role), b.species && x.name(b.species)])}
      image={b.image}
      tool={{ label: t('Track this buddy'), path: `${ref.toolPath}?buddy=${encodeURIComponent(b.id)}` }}
      updatedAt={page.fetchedAt}
    >
      <Section title={t('Overview')}>
        <p className="mb-3 text-sm leading-relaxed text-mh-slate-200">{buddySummary(page, x)}</p>
        {b.description && <p className="mb-3 text-sm text-mh-slate-300">{x.name(b.description)}</p>}
        <FactList
          facts={[
            [t('Rarity'), b.tier],
            [t('Role'), b.role ? t(b.role) : null],
            [t('Type'), b.species ? x.name(b.species) : null],
            [t('Core passive'), b.core_passive ? x.name(b.core_passive) : null],
            [t('Starting buddy of'), page.defaultOf ? <Link key="link" to={`/adventurers/${page.defaultOf.slug}/`} className="underline hover:text-mh-gold-400">{x.name(page.defaultOf.name)}</Link> : null],
            [x.locale === 'en' ? 'Japanese name' : t('English name'), x.locale === 'en' ? b.name_ja : b.name],
            ...(x.locale !== 'en' && x.locale !== 'ja' ? [[t('Japanese name'), b.name_ja] as [string, string | null]] : []),
          ]}
        />
      </Section>

      {page.pairings.length > 0 && (
        <Section title={t('Best adventurers for {name}', { name })}>
          <BuddyPairingSummary name={name} pairings={page.pairings} x={x} />
          <DataTable
            caption={t('Adventurers that suit {name} and why', { name })}
            headers={[t('Adventurer'), t('Weapon'), t('Rating'), t('Trigger'), t('Why')]}
            rows={page.pairings.map((p) => [
              x.name(p.name),
              x.name(weaponTypeName(p.weapon_type)),
              t(PAIRING_RATING_LABEL[p.rating]),
              p.trigger,
              p.reason,
            ])}
          />
        </Section>
      )}

      {page.skills.length > 0 && (
        <Section title={t('{name} skills', { name })}>
          <dl className="space-y-3">
            {page.skills.map((s) => (
              <div key={`${s.kind}-${s.name}`}>
                <dt className="text-sm font-semibold text-white">
                  {x.name(s.name)}
                  <span className="ml-2 text-[11px] font-normal text-mh-slate-500">{label(s.kind)}</span>
                </dt>
                {s.description && <dd className="text-sm text-mh-slate-300">{x.name(s.description)}</dd>}
              </div>
            ))}
          </dl>
        </Section>
      )}
    </ReferenceShell>
  );
}

// ── Visage Card ───────────────────────────────────────────────

export function VisageDetail({ page }: { page: VisagePage }) {
  const x = useText();
  const { t, label } = x;
  const v = page.visage;
  const ref = REFERENCE.visages;
  const name = x.name(v.name);
  const sep = x.locale === 'en' ? ', ' : '、';
  return (
    <ReferenceShell
      crumbs={[
        { label: t('Home'), path: '/' },
        { label: t(ref.plural), path: '/visages' },
        { label: name, path: `/visages/${page.slug}` },
      ]}
      title={name}
      subtitle={dot([
        page.monster && x.name(page.monster.name),
        v.monster_type && t('{size} monster', { size: label(v.monster_type) }),
        v.points != null && `${v.points} pt`,
      ])}
      image={page.monster?.icon}
      tool={{ label: t('Track in your collection'), path: ref.toolPath }}
      updatedAt={page.fetchedAt}
    >
      <Section title={t('Overview')}>
        <p className="mb-3 text-sm leading-relaxed text-mh-slate-200">{visageSummary(page, x)}</p>
        <FactList
          facts={[
            [t('Monster'), page.monster ? <Link key="link" to={`/monsters/${page.monster.slug}/`} className="underline hover:text-mh-gold-400">{x.name(page.monster.name)}</Link> : null],
            [t('Card type'), v.monster_type ? t('{size} monster', { size: label(v.monster_type) }) : null],
            [t('Points'), v.points],
            [t('Ink types'), v.ink_types.map(label).join(sep) || null],
            [t('Core effect'), v.core_effect ? (
              <span key="core">
                <span className={coreEffectTextClass(v)}>{x.name(v.core_effect)}</span>
                <CoreEffectSeasonNote visage={v} className="mt-1" />
              </span>
            ) : null],
            [x.locale === 'en' ? 'Japanese name' : t('English name'), x.locale === 'en' ? v.name_ja : v.name],
            ...(x.locale !== 'en' && x.locale !== 'ja' ? [[t('Japanese name'), v.name_ja] as [string, string | null]] : []),
          ]}
        />
      </Section>

      {v.max_levels.length > 0 && (
        <Section title={t('Max level by rarity')}>
          <DataTable
            caption={t('{name} max level by card rarity', { name })}
            headers={[t('Rarity'), t('Max level')]}
            rows={v.max_levels.map((lvl, i) => [VISAGE_LEVEL_LABELS[i] ? t(VISAGE_LEVEL_LABELS[i]) : t('Tier {n}', { n: i + 1 }), lvl])}
          />
        </Section>
      )}

      <p className="text-xs text-mh-slate-500">
        {t('Rate your own copy with the')}{' '}
        <Link to="/gallery/check" className="underline hover:text-mh-gold-400">{t('Visage Card Checker')}</Link>
        {x.locale === 'en' ? '.' : t('.')}
      </p>
    </ReferenceShell>
  );
}
