// ─────────────────────────────────────────────────────────────
// Piece popup — what a hunter wants to know about a piece: its
// skills, what each level does, and the rarity each level arrives.
// The rest of its set sits in a row (Helm → Greaves) to jump between.
// ─────────────────────────────────────────────────────────────
import { useState, type ReactNode } from 'react';
import { Link } from '../../i18n/router';
import { Check, Flame, HelpCircle, Lock, Plus, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { SendToChallengesButton } from '../../components/challenges/SendToChallengesButton';
import {
  LAB_SLOTS,
  clampRarity,
  isAboveRarity,
  pieceSkillKeys,
  skillTimeline,
  skillsAt,
  slotLabel,
  type LabData,
  type LabPiece,
  type LabTarget,
} from './logic';
import { useArmourLabStore } from './store';
import { useInvestigationJourney, stepUnlocking } from '../../hooks/useInvestigationJourney';
import type { useTrackPiece } from './hooks';
import { LOCK_ICON, Modal, PieceIcon, RarityBadge, SkillPips, targetTones, toneFor } from './ui';
import { useT } from '../../i18n/useT';

export function PieceInspector({ data, pieceId, myRarity, targets, onClose, actions }: {
  data: LabData;
  pieceId: string;
  myRarity: number;
  targets?: LabTarget[];
  onClose: () => void;
  /** Buttons shown under the header (equip, track …) */
  actions?: (piece: LabPiece) => ReactNode;
}) {
  const tx = useT();
  const [currentId, setCurrentId] = useState(pieceId);
  const { data: journey = [] } = useInvestigationJourney();
  const piece = data.piecesById.get(currentId);
  if (!piece) return null;
  // Monsters hidden behind the Investigation Journey: link to the monster to see how to unlock it
  const unlockStep = piece.hasMonster ? stepUnlocking(journey, piece.monsterId) : undefined;

  const tones = targetTones(targets ?? []);
  const r = clampRarity(piece, myRarity);
  const now = skillsAt(piece, r);
  const above = isAboveRarity(piece, myRarity);
  const set = data.setsByKey.get(piece.setKey);
  const bonus = set?.setBonus ?? piece.setBonus;
  const bonusSkill = bonus ? data.skills.get(bonus.skillKey) : undefined;

  return (
    <Modal onClose={onClose}>
      <div className="relative border-b border-mh-slate-800 p-4">
        <button type="button" onClick={onClose} className="absolute right-3 top-3 z-10 rounded-lg p-1.5 text-mh-slate-400 hover:bg-mh-slate-800 hover:text-white" aria-label={tx('Close')}>
          <X size={20} />
        </button>
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
          {/* Big picture of the piece (+ how to unlock its monster) */}
          <div className="flex shrink-0 flex-col items-center gap-2">
            <span className="relative">
              <PieceIcon piece={piece} size={136} className="rounded-2xl p-2" />
              {above && <img src={LOCK_ICON} alt={tx('Above your rarity')} className="absolute -bottom-2 -right-2 h-8 w-8 drop-shadow" />}
            </span>
            {unlockStep && (
              <Link
                to={`/challenges/monsters?monster=${encodeURIComponent(piece.monsterId)}&journey=1`}
                onClick={onClose}
                className="inline-flex max-w-[136px] items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/10 px-2 py-1 text-[11px] font-semibold text-sky-300 hover:border-sky-400 hover:text-white"
                title={tx('{monsterName} is unlocked on the Investigation Journey (journey {journey}, step {step}). Open the monster to see what it needs.', { monsterName: piece.monsterName, journey: unlockStep.journey, step: unlockStep.step })}
              >
                <HelpCircle size={12} className="shrink-0" />
                {tx('How to unlock?')}
              </Link>
            )}
          </div>
          <div className="w-full min-w-0 flex-1 space-y-3">
            <div className="pr-8">
              <p className="text-[11px] font-bold uppercase tracking-wider text-mh-gold-400">{tx(slotLabel(piece.slot))}</p>
              <h2 className="font-display text-lg font-bold leading-tight text-white">{tx(piece.setName)}</h2>
              {piece.hasMonster && (
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-mh-slate-300">
                  {piece.monsterIcon && <img src={piece.monsterIcon} alt="" className="h-5 w-5 object-contain" />}
                  {tx('from')}{' '}{tx(piece.monsterName)}
                </p>
              )}
              <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-mh-slate-400">
                <RarityBadge rarity={piece.rarity} /> → <RarityBadge rarity={piece.maxRarity} />
                <span>{tx('· showing R')}{r}</span>
                {piece.decoSlots.length > 0 && <span>{tx('· Deco slots')}{' '}{tx(piece.decoSlots.join(' · '))}</span>}
                {piece.comingSoon && (
                  <span className="rounded border border-amber-500/40 bg-amber-500/15 px-1.5 font-bold text-amber-300">{tx('Coming')}{piece.statusReason ? ` — ${piece.statusReason}` : ''}</span>
                )}
              </p>
            </div>
            {actions && <div className="flex flex-col gap-2">{actions(piece)}</div>}
          </div>
        </div>
      </div>

      <div className="space-y-3 p-4">
        {above && (
          <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            {tx('This piece starts at')}{' '}<b>R{piece.rarity}</b>{tx(', above your')}{' '}<b>R{myRarity}</b>{tx(', so it is shown at R')}{piece.rarity}.
          </p>
        )}

        {/* One card per skill: every level, what it does, and when it arrives */}
        {pieceSkillKeys(piece).map((key) => {
          const s = data.skills.get(key);
          const tone = toneFor(s?.category);
          const lv = now[key] ?? 0;
          const timeline = skillTimeline(piece, key);
          const pieceMax = timeline.length ? timeline[timeline.length - 1].level : 0;
          return (
            <section key={key} className={cn('rounded-2xl border p-3', tones.get(key)?.chip ?? 'border-mh-slate-800 bg-mh-slate-950/50')}>
              <header className="flex flex-wrap items-center gap-2">
                <span className={cn('h-2.5 w-2.5 rounded-full', tones.get(key)?.dot ?? tone.dot)} />
                <h3 className="font-bold text-white">{tx(s?.name ?? key)}</h3>
                <span className={cn('rounded border px-1.5 text-[10px] font-bold uppercase tracking-wide', tone.chip)}>{tx(s?.category)}</span>
                <span className="ml-auto flex items-center gap-2 text-xs">
                  {lv > 0 ? (
                    <span className="font-bold text-mh-slate-100">{tx('Lv')}{lv}{' '}{tx('now')}</span>
                  ) : (
                    <span className="flex items-center gap-1 font-bold text-amber-300">
                      <Lock size={11} />{' '}{tx('from R')}{timeline[0]?.rarity}
                    </span>
                  )}
                  <SkillPips level={lv} max={pieceMax} preview={pieceMax - lv} tone={tone} size="sm" />
                </span>
              </header>

              {/* Skill Type Description on top */}
              {s?.skill_description && (
                <p className="mt-2 text-xs leading-relaxed text-mh-slate-300">
                  {tx(s.skill_description)}
                </p>
              )}

              {/* Trigger & Durations */}
              {(s?.trigger || s?.duration_s != null || s?.active || s?.conditions) && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                  {s.active && (
                    <span
                      className={cn(
                        'rounded px-1.5 py-0.5 font-semibold border',
                        s.active === 'Always'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : 'bg-amber-500/10 text-amber-400 border-amber-500/20',
                      )}
                    >
                      {tx(s.active)}
                    </span>
                  )}
                  {s.trigger && (
                    <span className="inline-flex items-center gap-1 rounded bg-purple-500/10 px-2 py-0.5 font-medium text-purple-300 border border-purple-500/20">
                      <img src="/img/ui/trigger.png" alt="" className="h-3.5 w-3.5 object-contain shrink-0" />
                      <span>{tx('Trigger:')}{' '}{tx(s.trigger)}</span>
                    </span>
                  )}
                  {s.duration_s != null && (
                    <span className="inline-flex items-center gap-1 rounded bg-blue-500/10 px-2 py-0.5 font-mono text-blue-300 border border-blue-500/20">
                      <span>⏱️</span>
                      <span>{tx('Duration:')}{' '}{s.duration_s}s</span>
                    </span>
                  )}
                  {s.conditions && (
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-2 py-0.5 text-emerald-300 border border-emerald-500/20">
                      <img src="/images/comsume/ItemIcon_TalismanInfusion_Green.png" alt="" className="h-3.5 w-3.5 object-contain shrink-0" />
                      <span>{tx('Condition:')}{' '}{tx(s.conditions)}</span>
                    </span>
                  )}
                </div>
              )}
              {s?.trigger_note && (
                <p className="mt-1 text-[10px] text-mh-slate-500 italic">
                  {tx(s.trigger_note)}
                </p>
              )}

              <ol className="mt-2.5 space-y-1">
                {timeline.map((t) => {
                  const reached = t.rarity <= r;
                  const current = reached && t.level === lv;
                  return (
                    <li
                      key={t.rarity}
                      className={cn(
                        'grid grid-cols-[auto_auto_1fr] items-start gap-2 rounded-lg px-2 py-1.5 text-xs',
                        current ? 'bg-sky-500/10 ring-1 ring-sky-400/40' : reached ? 'bg-mh-slate-900/60' : 'bg-transparent',
                      )}
                    >
                      <RarityBadge rarity={t.rarity} className={cn(!reached && 'opacity-70')} />
                      <span className={cn('w-8 font-mono font-bold', reached ? 'text-mh-slate-100' : 'text-amber-300')}>{tx('Lv')}{t.level}</span>
                      <span className={cn('leading-snug', reached ? 'text-mh-slate-300' : 'text-mh-slate-500')}>
                        {tx(s?.descByLevel[t.level] ?? '—')}
                        {!reached && <Lock size={10} className="ml-1 inline text-amber-400" />}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
        {pieceSkillKeys(piece).length === 0 && <p className="text-sm italic text-mh-slate-500">{tx('This piece has no skills.')}</p>}

        {bonus && (
          <section className="rounded-2xl border border-orange-500/30 bg-orange-500/5 p-3 text-xs">
            <p className="flex items-center gap-1.5 font-bold text-orange-300">
              <Flame size={13} />{' '}{tx('Set bonus · wear')}{' '}{bonus.pieces}{' '}{tx('pieces of')}{' '}{tx(piece.setName)}
            </p>
            <p className="mt-1 text-mh-slate-200">
              +{bonus.level} {tx(bonusSkill?.name ?? bonus.skillKey)}
            </p>
            {bonusSkill?.skill_description && (
              <p className="mt-1.5 text-xs text-mh-slate-300 leading-relaxed">
                {tx(bonusSkill.skill_description)}
              </p>
            )}
            {(bonusSkill?.trigger || bonusSkill?.duration_s != null) && (
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                {bonusSkill.trigger && (
                  <span className="inline-flex items-center gap-1 rounded bg-purple-500/10 px-2 py-0.5 text-purple-300 border border-purple-500/20">
                    <img src="/img/ui/trigger.png" alt="" className="h-3.5 w-3.5 object-contain shrink-0" />
                    <span>{tx('Trigger:')}{' '}{tx(bonusSkill.trigger)}</span>
                  </span>
                )}
                {bonusSkill.duration_s != null && (
                  <span className="inline-flex items-center gap-1 rounded bg-blue-500/10 px-2 py-0.5 font-mono text-blue-300 border border-blue-500/20">
                    <span>⏱️</span>
                    <span>{tx('Duration:')}{' '}{bonusSkill.duration_s}s</span>
                  </span>
                )}
              </div>
            )}
            {bonusSkill?.descByLevel[bonus.level] && <p className="mt-1 text-mh-slate-400">{tx(bonusSkill.descByLevel[bonus.level])}</p>}
          </section>
        )}

        {/* The rest of the set, in the usual order */}
        {set && (
          <section>
            <h3 className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-mh-slate-400">{tx(set.name)}</h3>
            <div className="grid grid-cols-5 gap-1.5">
              {LAB_SLOTS.map(({ id, label }) => {
                const p = set.pieces[id];
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={!p}
                    onClick={() => p && setCurrentId(p.id)}
                    className={cn(
                      'flex flex-col items-center gap-0.5 rounded-xl border p-1.5 text-[10px] font-bold uppercase text-mh-gold-400',
                      p?.id === piece.id ? 'border-mh-gold-400 bg-mh-gold-500/10' : 'border-mh-slate-800 hover:border-mh-slate-500',
                    )}
                  >
                    <PieceIcon piece={p} slot={id} size={36} className="border-0 bg-transparent" />
                    {tx(label)}
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </Modal>
  );
}

/** Equip / rarity / track buttons for the popup */
export function PieceActions({ piece, data, myRarity, tracker }: {
  piece: LabPiece;
  data: LabData;
  myRarity: number;
  tracker: ReturnType<typeof useTrackPiece>;
}) {
  const tx = useT();
  const { build, equip, unequip, setSlotRarity } = useArmourLabStore();
  const entry = build[piece.slot];
  const equipped = entry?.pieceId === piece.id;
  return (
    <>
      <button
        type="button"
        onClick={() => (equipped ? unequip(piece.slot) : equip(piece.slot, piece.id))}
        className={cn(
          'flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold',
          equipped ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300' : 'border-mh-gold-400 bg-mh-gold-500 text-black hover:brightness-110',
        )}
      >
        {equipped ? <Check size={14} /> : <Plus size={14} />}
        {equipped ? tx('Equipped — tap to remove') : entry ? tx('Replace {value}', { value: slotLabel(piece.slot) }) : tx('Equip {value}', { value: slotLabel(piece.slot) })}
      </button>
      {equipped && (
        <label className="flex items-center justify-between gap-1.5 text-[11px] text-mh-slate-400">
          {tx('This piece is upgraded to')}
          <select
            value={entry?.rarity ?? ''}
            onChange={(e) => setSlotRarity(piece.slot, e.target.value ? Number(e.target.value) : null)}
            className="h-8 rounded-lg border border-mh-slate-700 bg-mh-slate-950 px-1 font-mono text-xs font-bold text-mh-slate-100"
          >
            <option value="">{tx('My rarity (R')}{clampRarity(piece, myRarity)})</option>
            {Array.from({ length: piece.maxRarity - piece.rarity + 1 }, (_, i) => piece.rarity + i).map((v) => (
              <option key={v} value={v}>
                R{v}
              </option>
            ))}
          </select>
        </label>
      )}
      <SendToChallengesButton
        userId={tracker.userId}
        challenge={tracker.challengeFor(piece.id)}
        itemName={`${piece.setName} · ${piece.slot}`}
        onAdd={() => tracker.track(piece, data.setsByKey.get(piece.setKey)?.maxRarity ?? piece.maxRarity)}
        onRemove={() => { const c = tracker.challengeFor(piece.id); return c ? tracker.remove(c) : Promise.resolve(); }}
        onRequireLogin={tracker.requireLogin}
        label={tx('Track to craft')}
        trackedLabel="Tracked"
        className="justify-center rounded-xl px-3 py-2 text-xs"
      />
      {tracker.error && <p className="w-full text-[11px] text-rose-400">{tx(tracker.error)}</p>}
    </>
  );
}
