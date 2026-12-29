// ─────────────────────────────────────────────────────────────
// Renders a checked Visage Card as a Magic: The Gathering–style
// collector card modeled after Monster Hunter Outlanders' in-game
// card layout (ink icon top-left, points underneath, level top-right,
// monster icon or sketch in the top half, title + ornamental divider,
// and base/resketch stats in the bottom parchment frame), with the
// recommendation and MHFG.Quest footer underneath.
// Pure drawing code: the caller collects the data (see ExportVisageCardModal).
// ─────────────────────────────────────────────────────────────
import {
  C,
  DISPLAY,
  SCALE,
  SITE_ICON,
  drawImage,
  ellipsize,
  finishImage,
  font,
  loadImage,
  loadSiteFonts,
  panel,
  roundRect,
  wrapText,
} from './exportBuildImage';
import type { RollRarity } from './visageCalc';
import { msg } from '../i18n/translate';

export type VisageExportArtMode = 'icon' | 'sketch';

export type VerdictTone = 'gold' | 'emerald' | 'blue' | 'purple' | 'amber';

export interface VisageCardExportBaseSlot {
  effect: string;
  atLevel: string;
  level10: string;
  bestPossibleLevel10: string;
  tier: number;
  maxTier: number;
  rarity: RollRarity;
  isFixed: boolean;
}

export interface VisageCardExportResketchSlot {
  slotNumber: number;
  effect: string;
  valueDisplay: string;
  rollQuality: RollRarity | null;
  rank?: number;
  ofValues?: number;
  best?: string;
  isMax?: boolean;
  counted: boolean;
}

export interface VisageCardExportVerdict {
  title: string;
  body: string;
  tone: VerdictTone;
  badge?: string;
}

export interface VisageCardImageData {
  artMode: VisageExportArtMode;
  cardName: string;
  monsterIcon?: string | null;
  monsterSketch?: string | null;
  quality: RollRarity;
  level: number;
  points: number;
  ink: {
    name: string;
    shortName: string;
    icon?: string | null;
    color: string;
  };
  rating: {
    rank: RollRarity | 'Unranked';
    scoreDisplay: string;
    subText: string;
  };
  power: number;
  wearerLabel?: string | null;
  presetLabel?: string | null;
  unlockedSlots: number;
  baseSlots: VisageCardExportBaseSlot[];
  resketchSlots: VisageCardExportResketchSlot[];
  baseVerdict: VisageCardExportVerdict | null;
  resketchVerdict: VisageCardExportVerdict | null;
  resketchStats?: {
    scoreText: string;
    percentileText: string;
    chanceBetterText: string;
    expectedAttemptsText?: string | null;
    allSlotsFilled: boolean;
    filledCount: number;
  } | null;
  url?: string | null;
  generatedOn: Date;
}

/** Authentic in-game card backgrounds (608 × 848) */
const CARD_BG_BY_QUALITY: Record<RollRarity, string> = {
  Superior: '/images/visages/Role_Amulet_Quality_Superior.png',
  Epic: '/images/visages/Role_Amulet_Quality_Epic.png',
  Rare: '/images/visages/Role_Amulet_Quality_Rare.png',
};

/** Logical width (rendered ×2 → 1080px wide PNG) */
const W = 540;
const PAD = 28;
const CARD_W = W - PAD * 2; // 484
const CARD_H = Math.round((CARD_W * 848) / 608); // 675 (exact 608:848 aspect ratio)

interface DarkPalette {
  accent: string;
  text: string;
  fill: string;
  stroke: string;
  glow: string;
}

const DARK_RARITY: Record<RollRarity, DarkPalette> = {
  Superior: {
    accent: '#fbbf24',
    text: '#fde68a',
    fill: 'rgba(245,158,11,0.11)',
    stroke: 'rgba(251,191,36,0.52)',
    glow: 'rgba(245,180,35,0.48)',
  },
  Epic: {
    accent: '#c084fc',
    text: '#e9d5ff',
    fill: 'rgba(168,85,247,0.11)',
    stroke: 'rgba(192,132,252,0.52)',
    glow: 'rgba(168,85,247,0.45)',
  },
  Rare: {
    accent: '#38bdf8',
    text: '#bae6fd',
    fill: 'rgba(56,189,248,0.11)',
    stroke: 'rgba(56,189,248,0.52)',
    glow: 'rgba(56,189,248,0.42)',
  },
};

const UNRANKED_DARK: DarkPalette = {
  accent: '#94a3b8',
  text: '#cbd5e1',
  fill: 'rgba(255,255,255,0.04)',
  stroke: 'rgba(255,255,255,0.14)',
  glow: 'rgba(148,163,184,0.25)',
};

/** High-contrast jewel tones for pills & accents drawn ON TOP of the light parchment card */
const PARCHMENT_RARITY: Record<RollRarity, { pillBg: string; pillText: string; bar: string }> = {
  Superior: { pillBg: '#92400e', pillText: '#fef3c7', bar: '#b45309' },
  Epic: { pillBg: '#6b21a8', pillText: '#f3e8ff', bar: '#7e22ce' },
  Rare: { pillBg: '#075985', pillText: '#e0f2fe', bar: '#0369a1' },
};

const PARCHMENT_BOX_TINT: Record<RollRarity, { fill: string; stroke: string; divider: string }> = {
  Superior: {
    fill: 'rgba(128, 92, 28, 0.09)',
    stroke: 'rgba(92, 66, 22, 0.36)',
    divider: 'rgba(84, 60, 22, 0.55)',
  },
  Epic: {
    fill: 'rgba(72, 42, 92, 0.08)',
    stroke: 'rgba(78, 46, 98, 0.35)',
    divider: 'rgba(74, 46, 90, 0.5)',
  },
  Rare: {
    fill: 'rgba(34, 62, 88, 0.08)',
    stroke: 'rgba(40, 68, 94, 0.35)',
    divider: 'rgba(42, 66, 88, 0.5)',
  },
};

const VERDICT_PALETTE: Record<
  VerdictTone,
  { accent: string; title: string; body: string; fill: string; stroke: string; badgeBg: string; badgeText: string }
> = {
  gold: {
    accent: '#fbbf24',
    title: '#fef3c7',
    body: '#fde68a',
    fill: 'rgba(245,158,11,0.13)',
    stroke: 'rgba(251,191,36,0.58)',
    badgeBg: '#fbbf24',
    badgeText: '#0f172a',
  },
  emerald: {
    accent: '#34d399',
    title: '#d1fae5',
    body: '#a7f3d0',
    fill: 'rgba(16,185,129,0.13)',
    stroke: 'rgba(52,211,153,0.5)',
    badgeBg: 'rgba(16,185,129,0.28)',
    badgeText: '#d1fae5',
  },
  blue: {
    accent: '#60a5fa',
    title: '#dbeafe',
    body: '#bfdbfe',
    fill: 'rgba(59,130,246,0.13)',
    stroke: 'rgba(96,165,250,0.48)',
    badgeBg: 'rgba(59,130,246,0.28)',
    badgeText: '#dbeafe',
  },
  purple: {
    accent: '#c084fc',
    title: '#f3e8ff',
    body: '#e9d5ff',
    fill: 'rgba(168,85,247,0.13)',
    stroke: 'rgba(192,132,252,0.48)',
    badgeBg: 'rgba(168,85,247,0.28)',
    badgeText: '#f3e8ff',
  },
  amber: {
    accent: '#f59e0b',
    title: '#fef3c7',
    body: '#fcd34d',
    fill: 'rgba(245,158,11,0.13)',
    stroke: 'rgba(245,158,11,0.5)',
    badgeBg: 'rgba(245,158,11,0.28)',
    badgeText: '#fef3c7',
  },
};

function getDarkPalette(rarity: RollRarity | 'Unranked' | null | undefined): DarkPalette {
  if (!rarity || rarity === 'Unranked') return UNRANKED_DARK;
  return DARK_RARITY[rarity];
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  opts: { bg: string; color: string; stroke?: string; size?: number; h?: number; px?: number; r?: number },
): number {
  const size = opts.size ?? 9;
  const h = opts.h ?? size + 7;
  const px = opts.px ?? 7;
  ctx.font = font(800, size);
  const w = ctx.measureText(text).width + px * 2;
  roundRect(ctx, x, y, w, h, opts.r ?? 4);
  ctx.fillStyle = opts.bg;
  ctx.fill();
  if (opts.stroke) {
    ctx.strokeStyle = opts.stroke;
    ctx.lineWidth = 0.85;
    ctx.stroke();
  }
  ctx.fillStyle = opts.color;
  ctx.fillText(text, x + px, y + h / 2 + size * 0.35);
  return w;
}

function drawRightPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  rightX: number,
  y: number,
  opts: { bg: string; color: string; stroke?: string; size?: number; h?: number; px?: number; r?: number },
): number {
  const size = opts.size ?? 9;
  const px = opts.px ?? 7;
  ctx.font = font(800, size);
  const w = ctx.measureText(text).width + px * 2;
  drawPill(ctx, text, rightX - w, y, opts);
  return w;
}

/** Draws the ornamental in-game title divider with the center triangle peak */
function drawTitleDivider(ctx: CanvasRenderingContext2D, leftX: number, rightX: number, y: number, color: string) {
  const cx = (leftX + rightX) / 2;
  const gap = 14;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.25;

  // Left & right rules
  ctx.beginPath();
  ctx.moveTo(leftX, y);
  ctx.lineTo(cx - gap, y);
  ctx.moveTo(cx + gap, y);
  ctx.lineTo(rightX, y);
  ctx.stroke();

  // Center chevron peak (matching in-game card ornament)
  ctx.beginPath();
  ctx.moveTo(cx - 9, y + 1);
  ctx.lineTo(cx, y - 9);
  ctx.lineTo(cx + 9, y + 1);
  ctx.stroke();

  // Tiny inner diamond dot
  ctx.beginPath();
  ctx.moveTo(cx, y - 4);
  ctx.lineTo(cx + 3, y - 1);
  ctx.lineTo(cx, y + 2);
  ctx.lineTo(cx - 3, y - 1);
  ctx.closePath();
  ctx.fill();

  // Subtle side diamonds at ends of the rule
  [leftX, rightX].forEach((ex) => {
    ctx.beginPath();
    ctx.arc(ex, y, 1.5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

/** Draws the recessed parchment attribute box with notched corner ornaments */
function drawParchmentAttributeBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  quality: RollRarity,
) {
  const tint = PARCHMENT_BOX_TINT[quality];
  ctx.save();

  // Soft recessed tint
  roundRect(ctx, x, y, w, h, 4);
  ctx.fillStyle = tint.fill;
  ctx.fill();

  // Main hairline border
  ctx.strokeStyle = tint.stroke;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Small inner corner ticks (authentic in-game frame accents)
  const tick = 8;
  ctx.strokeStyle = tint.divider;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  // Top-left
  ctx.moveTo(x + 4, y + 4 + tick);
  ctx.lineTo(x + 4, y + 4);
  ctx.lineTo(x + 4 + tick, y + 4);
  // Top-right
  ctx.moveTo(x + w - 4 - tick, y + 4);
  ctx.lineTo(x + w - 4, y + 4);
  ctx.lineTo(x + w - 4, y + 4 + tick);
  // Bottom-left
  ctx.moveTo(x + 4, y + h - 4 - tick);
  ctx.lineTo(x + 4, y + h - 4);
  ctx.lineTo(x + 4 + tick, y + h - 4);
  // Bottom-right
  ctx.moveTo(x + w - 4 - tick, y + h - 4);
  ctx.lineTo(x + w - 4, y + h - 4);
  ctx.lineTo(x + w - 4, y + h - 4 - tick);
  ctx.stroke();

  ctx.restore();
}

export async function renderVisageCardImage(data: VisageCardImageData): Promise<HTMLCanvasElement> {
  await loadSiteFonts();

  const useSketch = data.artMode === 'sketch' && Boolean(data.monsterSketch);
  const bgPath = CARD_BG_BY_QUALITY[data.quality] ?? CARD_BG_BY_QUALITY.Superior;

  const [siteIcon, cardBgImg, monsterIconImg, monsterSketchImg, inkImg] = await Promise.all([
    loadImage(SITE_ICON),
    loadImage(bgPath),
    loadImage(data.monsterIcon),
    useSketch ? loadImage(data.monsterSketch) : Promise.resolve(null),
    loadImage(data.ink.icon),
  ]);

  // Tall scratch canvas cropped tightly at the end
  const scratch = document.createElement('canvas');
  scratch.width = W * SCALE;
  scratch.height = 2400 * SCALE;
  const ctx = scratch.getContext('2d')!;
  ctx.scale(SCALE, SCALE);
  ctx.textBaseline = 'alphabetic';

  const qDark = getDarkPalette(data.quality);
  const rDark = getDarkPalette(data.rating.rank);
  const cardX = PAD;
  const cardY = PAD;

  // ═════════════════════════════════════════════════════════
  // 1. THE MAGIC-STYLE IN-GAME VISAGE CARD
  // ═════════════════════════════════════════════════════════

  // Soft rarity aura behind the card (like the in-game glow)
  ctx.save();
  ctx.shadowColor = qDark.glow;
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 4;
  if (cardBgImg) {
    ctx.drawImage(cardBgImg, cardX, cardY, CARD_W, CARD_H);
  } else {
    roundRect(ctx, cardX, cardY, CARD_W, CARD_H, 16);
    ctx.fillStyle = '#e6d39a';
    ctx.fill();
  }
  ctx.restore();

  // ── Top Half: Monster Artwork (Icon default / Sketch) ──
  // Drawn before the top corner badges so Ink / Points / Level always stay crisp on top.
  if (useSketch && monsterSketchImg) {
    // Full field-guide sketch drawn directly onto the sunlit parchment
    const artX = cardX + 34;
    const artY = cardY + 66;
    const artW = CARD_W - 68;
    const artH = 278;
    ctx.save();
    ctx.shadowColor = 'rgba(30, 22, 10, 0.2)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    drawImage(ctx, monsterSketchImg, artX, artY, artW, artH, 'contain');
    ctx.restore();
  } else if (monsterIconImg) {
    // Large Monster Icon filling the upper parchment showcase without touching the title
    const iconBox = 316;
    const artX = cardX + (CARD_W - iconBox) / 2;
    const artY = cardY + 24;
    ctx.save();
    ctx.shadowColor = 'rgba(28, 22, 12, 0.36)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    drawImage(ctx, monsterIconImg, artX, artY, iconBox, iconBox, 'contain');
    ctx.restore();
  } else {
    ctx.save();
    ctx.font = font(700, 44, DISPLAY);
    ctx.fillStyle = 'rgba(42, 32, 18, 0.35)';
    ctx.textAlign = 'center';
    ctx.fillText(data.cardName.replace(/^Visage:\s*/i, '').slice(0, 3).toUpperCase(), cardX + CARD_W / 2, cardY + 220);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  // ── Top-Left: Ink Icon Plaque ──────────────────────────
  const plaqueSize = 64;
  const plaqueX = cardX + 8;
  const plaqueY = cardY + 8;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  roundRect(ctx, plaqueX, plaqueY, plaqueSize, plaqueSize, 10);
  const pGrad = ctx.createLinearGradient(plaqueX, plaqueY, plaqueX, plaqueY + plaqueSize);
  pGrad.addColorStop(0, '#363c44');
  pGrad.addColorStop(1, '#1d2127');
  ctx.fillStyle = pGrad;
  ctx.fill();
  ctx.restore();

  // Metallic light rim around plaque
  ctx.save();
  roundRect(ctx, plaqueX, plaqueY, plaqueSize, plaqueSize, 10);
  ctx.strokeStyle = 'rgba(232, 224, 206, 0.85)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  roundRect(ctx, plaqueX + 3, plaqueY + 3, plaqueSize - 6, plaqueSize - 6, 7);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  if (inkImg) {
    // Ink PNGs have built-in padding; draw generously centered
    drawImage(ctx, inkImg, plaqueX + 4, plaqueY + 4, plaqueSize - 8, plaqueSize - 8, 'contain');
  } else {
    // Fallback colored emblem for inks without PNG art
    const icx = plaqueX + plaqueSize / 2;
    const icy = plaqueY + plaqueSize / 2;
    ctx.save();
    ctx.shadowColor = data.ink.color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = data.ink.color;
    ctx.beginPath();
    ctx.moveTo(icx, icy - 16);
    ctx.lineTo(icx + 14, icy);
    ctx.lineTo(icx, icy + 16);
    ctx.lineTo(icx - 14, icy);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ── Under Ink Icon (Left): Points Square Badge ─────────
  const ptsSize = 38;
  const ptsX = cardX + 10;
  const ptsY = plaqueY + plaqueSize + 8;
  ctx.save();
  roundRect(ctx, ptsX, ptsY, ptsSize, ptsSize, 5);
  ctx.fillStyle = 'rgba(42, 38, 28, 0.84)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 244, 214, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = font(700, 21);
  ctx.fillStyle = '#f5efd9';
  ctx.textAlign = 'center';
  ctx.fillText(String(data.points), ptsX + ptsSize / 2, ptsY + ptsSize / 2 + 7.5);
  ctx.textAlign = 'left';
  ctx.restore();

  // ── Top-Right: Level Smoky Ribbon ──────────────────────
  const lvH = 38;
  const lvW = 136;
  const lvX = cardX + CARD_W - lvW - 2;
  const lvY = cardY + 13;
  ctx.save();
  roundRect(ctx, cardX + 2, cardY + 2, CARD_W - 4, CARD_H - 4, 12);
  ctx.clip();
  const lvGrad = ctx.createLinearGradient(lvX, lvY, lvX + lvW, lvY);
  lvGrad.addColorStop(0, 'rgba(26, 22, 16, 0)');
  lvGrad.addColorStop(0.32, 'rgba(26, 22, 16, 0.56)');
  lvGrad.addColorStop(1, 'rgba(26, 22, 16, 0.8)');
  ctx.fillStyle = lvGrad;
  ctx.fillRect(lvX, lvY, lvW, lvH);

  ctx.font = font(600, 22);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 1;
  ctx.fillText(`Lv. ${data.level}`, cardX + CARD_W - 14, lvY + 26.5);
  ctx.textAlign = 'left';
  ctx.restore();

  // ── Monster Name + Ornamental Divider ──────────────────
  const fullTitle = /^Visage:/i.test(data.cardName) ? data.cardName : `Visage: ${data.cardName}`;
  const titleMaxW = CARD_W - 44;
  let titleSize = 25;
  ctx.font = font(700, titleSize);
  while (titleSize > 17 && ctx.measureText(fullTitle).width > titleMaxW) {
    titleSize -= 1;
    ctx.font = font(700, titleSize);
  }
  ctx.save();
  ctx.fillStyle = '#1c1917';
  ctx.textAlign = 'center';
  ctx.fillText(ellipsize(ctx, fullTitle, titleMaxW), cardX + CARD_W / 2, cardY + 373);
  ctx.textAlign = 'left';
  ctx.restore();

  const boxTint = PARCHMENT_BOX_TINT[data.quality];
  drawTitleDivider(ctx, cardX + 26, cardX + CARD_W - 26, cardY + 388, boxTint.divider);

  // ── Bottom Parchment Box: Base Attributes (+ Resketch Slots) ──
  const boxX = cardX + 24;
  const boxY = cardY + 402;
  const boxW = CARD_W - 48; // 436
  const boxH = CARD_H - 402 - 22; // 251
  drawParchmentAttributeBox(ctx, boxX, boxY, boxW, boxH, data.quality);

  const boxCX = boxX + boxW / 2;
  const hasBase = data.baseSlots.length > 0;
  const hasResketch = data.resketchSlots.length > 0;

  if (!hasResketch) {
    // ── BASE-ONLY LAYOUT (+50% larger): Bold, centered, fills the entire parchment box ──
    const baseCount = data.baseSlots.length;
    const inkSize = baseCount === 1 ? 20 : 18;
    const itemBlockH = baseCount === 1 ? 116 : 86;
    const itemGap = baseCount > 1 ? 12 : 0;
    const headerBlockH = 34;
    const contentH = headerBlockH + baseCount * itemBlockH + itemGap;
    let cy = boxY + Math.max(10, (boxH - contentH) / 2);

    // Ink Name (like "Ink of Grace" on the in-game card)
    ctx.font = font(700, inkSize);
    ctx.fillStyle = '#231e19';
    ctx.textAlign = 'center';
    ctx.fillText(data.ink.name, boxCX, cy + inkSize - 2);
    cy += inkSize + 6;

    // Subtle short rule beneath Ink name
    ctx.strokeStyle = boxTint.stroke;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(boxCX - 76, cy);
    ctx.lineTo(boxCX + 76, cy);
    ctx.stroke();
    cy += 10;

    data.baseSlots.forEach((b, idx) => {
      const pPal = PARCHMENT_RARITY[b.rarity];
      const effSize = baseCount === 1 ? 25 : 21;
      const valSize = baseCount === 1 ? 34 : 28;
      const pillFontSize = baseCount === 1 ? 11 : 10;
      const pillH = baseCount === 1 ? 23 : 21;

      // Effect name
      ctx.font = font(700, effSize);
      ctx.fillStyle = '#1c1917';
      ctx.textAlign = 'center';
      ctx.fillText(ellipsize(ctx, b.effect, boxW - 28), boxCX, cy + effSize);

      // Value + Tier badge centered together as a bold pair
      const valY = cy + effSize + (baseCount === 1 ? 40 : 33);
      ctx.font = font(800, valSize);
      const valW = ctx.measureText(b.atLevel).width;
      const tierLabel = b.isFixed ? 'FIXED' : `T${b.tier}/${b.maxTier} · ${b.rarity.toUpperCase()}`;
      ctx.font = font(800, pillFontSize);
      const pillW = ctx.measureText(tierLabel).width + 16;
      const pairGap = 10;
      const pairX = boxCX - (valW + pairGap + pillW) / 2;

      ctx.textAlign = 'left';
      ctx.font = font(800, valSize);
      ctx.fillStyle = '#111827';
      ctx.fillText(b.atLevel, pairX, valY);

      drawPill(ctx, tierLabel, pairX + valW + pairGap, valY - pillH + 2, {
        bg: pPal.pillBg,
        color: pPal.pillText,
        size: pillFontSize,
        h: pillH,
        px: 8,
        r: 5,
      });

      // Lv. 10 / Best hint
      const subText = b.isFixed
        ? 'Fixed Elder base value'
        : data.level < 10
          ? `Lv. 10: ${b.level10}  ·  Best: ${b.bestPossibleLevel10}`
          : `Best at Lv. 10: ${b.bestPossibleLevel10}`;
      ctx.font = font(600, baseCount === 1 ? 13 : 11.5);
      ctx.fillStyle = '#574c3d';
      ctx.textAlign = 'center';
      ctx.fillText(subText, boxCX, valY + (baseCount === 1 ? 22 : 18));

      cy += itemBlockH + (idx === 0 ? itemGap : 0);
    });
    ctx.textAlign = 'left';
  } else if (!hasBase) {
    // ── RESKETCH-ONLY LAYOUT: Resketch slots fill the full parchment box cleanly ──
    const innerX = boxX + 14;
    const innerW = boxW - 28;
    const resketchCount = data.resketchSlots.length;
    const rowGap = 5;
    const rowH = Math.max(26, Math.min(36, Math.floor((boxH - 58 - (resketchCount - 1) * rowGap) / resketchCount)));
    const totalH = 38 + resketchCount * rowH + (resketchCount - 1) * rowGap;
    let by = boxY + Math.max(10, Math.floor((boxH - totalH) / 2));

    ctx.font = font(700, 14);
    ctx.fillStyle = '#231e19';
    ctx.textAlign = 'center';
    ctx.fillText(data.ink.name, boxCX, by + 13);
    ctx.textAlign = 'left';
    by += 22;

    ctx.font = font(800, 8.5);
    ctx.fillStyle = '#5c4b34';
    ctx.fillText('RESKETCH EFFECTS', innerX, by + 10);
    ctx.textAlign = 'right';
    ctx.fillText(`${resketchCount}/${data.unlockedSlots} SLOTS`, innerX + innerW, by + 10);
    ctx.textAlign = 'left';
    by += 16;

    data.resketchSlots.forEach((sl) => {
      const pPal = sl.rollQuality ? PARCHMENT_RARITY[sl.rollQuality] : null;
      roundRect(ctx, innerX, by, innerW, rowH, 5);
      ctx.fillStyle = sl.counted ? 'rgba(40, 30, 15, 0.085)' : 'rgba(40, 30, 15, 0.035)';
      ctx.fill();

      roundRect(ctx, innerX, by, 3.5, rowH, 1.5);
      ctx.fillStyle = sl.counted && pPal ? pPal.bar : 'rgba(100, 90, 75, 0.45)';
      ctx.fill();

      let rightEdge = innerX + innerW - 6;
      if (sl.rollQuality && pPal) {
        const qw = drawRightPill(ctx, sl.rollQuality.toUpperCase(), rightEdge, by + (rowH - 16) / 2, {
          bg: sl.counted ? pPal.pillBg : 'rgba(70, 62, 52, 0.55)',
          color: sl.counted ? pPal.pillText : '#e7e5e4',
          size: 8,
          h: 16,
          px: 6,
          r: 3,
        });
        rightEdge -= qw + 6;
      }
      if (sl.isMax) {
        const mw = drawRightPill(ctx, 'MAX', rightEdge, by + (rowH - 16) / 2, {
          bg: '#1c1917',
          color: '#fbbf24',
          size: 7.5,
          h: 16,
          px: 5,
          r: 3,
        });
        rightEdge -= mw + 6;
      }

      ctx.textAlign = 'right';
      ctx.font = font(800, 13.5);
      ctx.fillStyle = sl.counted ? '#111827' : '#6b5f52';
      ctx.fillText(sl.valueDisplay, rightEdge - 2, by + rowH / 2 + 4.5);
      const vw = ctx.measureText(sl.valueDisplay).width;
      ctx.textAlign = 'left';

      ctx.font = font(700, 12.5);
      ctx.fillStyle = sl.counted ? '#1c1917' : '#6b5f52';
      ctx.fillText(ellipsize(ctx, sl.effect, Math.max(80, rightEdge - 2 - vw - (innerX + 12) - 8)), innerX + 11, by + rowH / 2 + 4.5);

      by += rowH + rowGap;
    });
  } else {
    // ── SIDE-BY-SIDE SPLIT: Big Base Attributes on the Left · Resketch Slots on the Right ──
    const innerX = boxX + 11;
    const innerW = boxW - 22; // 414

    // Centered Ink Name header spanning the top of the box
    ctx.font = font(700, 13.5);
    ctx.fillStyle = '#231e19';
    ctx.textAlign = 'center';
    ctx.fillText(data.ink.name, boxCX, boxY + 21);
    ctx.textAlign = 'left';

    const sepY = boxY + 28;
    ctx.strokeStyle = boxTint.stroke;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(innerX, sepY);
    ctx.lineTo(innerX + innerW, sepY);
    ctx.stroke();

    // Columns geometry below the Ink header
    const colsTop = sepY + 8;
    const colsH = boxY + boxH - 10 - colsTop; // ~205px
    const gutter = 12;
    const leftW = 178;
    const rightX = innerX + leftW + gutter;
    const rightW = innerW - leftW - gutter; // 224px

    // Vertical divider between Base (left) and Resketch (right)
    const divX = innerX + leftW + gutter / 2;
    ctx.strokeStyle = boxTint.stroke;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(divX, colsTop + 2);
    ctx.lineTo(divX, colsTop + colsH - 2);
    ctx.stroke();

    // ── LEFT COLUMN: BIG Base Attributes ──
    ctx.font = font(800, 8);
    ctx.fillStyle = '#5c4b34';
    ctx.fillText('BASE', innerX, colsTop + 9);

    if (data.baseVerdict?.badge) {
      const isMustKeep = data.baseVerdict.badge.toLowerCase() === 'must keep';
      drawRightPill(ctx, data.baseVerdict.badge.toUpperCase(), innerX + leftW, colsTop - 0.5, {
        bg: isMustKeep ? '#1c1917' : 'rgba(42, 34, 22, 0.78)',
        color: isMustKeep ? '#fbbf24' : '#f5f0dc',
        stroke: isMustKeep ? '#d97706' : undefined,
        size: 7.2,
        h: 13.5,
        px: 5.5,
        r: 3,
      });
    }

    const baseAreaTop = colsTop + 17;
    const baseAreaH = colsH - 17; // ~188px
    const baseCount = data.baseSlots.length;
    const baseGap = 7;
    const cardBlockH = baseCount === 1 ? Math.min(132, baseAreaH) : Math.floor((baseAreaH - baseGap) / 2); // ~90px each
    const baseTotalH = baseCount * cardBlockH + (baseCount - 1) * baseGap;
    let ly = baseAreaTop + Math.max(0, Math.floor((baseAreaH - baseTotalH) / 2));

    data.baseSlots.forEach((b) => {
      const pPal = PARCHMENT_RARITY[b.rarity];
      roundRect(ctx, innerX, ly, leftW, cardBlockH, 6);
      ctx.fillStyle = 'rgba(40, 30, 15, 0.085)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(72, 54, 24, 0.22)';
      ctx.lineWidth = 0.75;
      ctx.stroke();

      // Bold left jewel accent bar
      roundRect(ctx, innerX, ly, 4, cardBlockH, 2);
      ctx.fillStyle = pPal.bar;
      ctx.fill();

      const tx = innerX + 11;
      const tw = leftW - 18;
      const effSize = baseCount === 1 ? 15.5 : 13;
      const valSize = baseCount === 1 ? 26 : 21.5;

      // Wrap effect name up to 2 lines cleanly
      ctx.font = font(700, effSize);
      let effLines = wrapText(ctx, b.effect, tw);
      if (effLines.length > 2) effLines = [effLines[0], ellipsize(ctx, effLines.slice(1).join(' '), tw)];

      const hasLv10Note = !b.isFixed && data.level < 10;
      const lineStep = effSize + 2.5;
      const blockContentH =
        effLines.length * lineStep + 6 + valSize + (hasLv10Note ? 15 : 0);
      let cy = ly + Math.max(8, Math.floor((cardBlockH - blockContentH) / 2));

      ctx.fillStyle = '#1c1917';
      effLines.forEach((l) => {
        ctx.fillText(l, tx, cy + effSize - 1);
        cy += lineStep;
      });

      // BIG value + tier pill on the same row
      const valBaseline = cy + valSize + 2;
      ctx.font = font(800, valSize);
      ctx.fillStyle = '#111827';
      ctx.fillText(b.atLevel, tx, valBaseline);
      const valW = ctx.measureText(b.atLevel).width;

      const tierLabel = b.isFixed ? 'FIXED' : `T${b.tier}/${b.maxTier}`;
      const pillH = baseCount === 1 ? 18 : 16;
      const pillX = Math.min(tx + valW + 6, innerX + leftW - 36);
      drawPill(ctx, tierLabel, pillX, valBaseline - pillH + 1, {
        bg: pPal.pillBg,
        color: pPal.pillText,
        size: baseCount === 1 ? 8.5 : 7.5,
        h: pillH,
        px: 5.5,
        r: 3.5,
      });

      if (hasLv10Note) {
        ctx.font = font(600, 9.5);
        ctx.fillStyle = '#574c3d';
        ctx.fillText(`Lv.10: ${b.level10}`, tx, valBaseline + 14);
      }

      ly += cardBlockH + baseGap;
    });

    // ── RIGHT COLUMN: Resketch Slots ──
    const resketchCount = data.resketchSlots.length;
    ctx.font = font(800, 8);
    ctx.fillStyle = '#5c4b34';
    ctx.fillText('RESKETCH', rightX, colsTop + 9);
    ctx.textAlign = 'right';
    ctx.font = font(700, 8);
    ctx.fillStyle = '#6b5940';
    ctx.fillText(`${resketchCount}/${data.unlockedSlots} SLOTS`, rightX + rightW, colsTop + 9);
    ctx.textAlign = 'left';

    const skAreaTop = colsTop + 17;
    const skAreaH = colsH - 17; // ~188px
    const skGap = 4;
    const skRowH = Math.max(
      32,
      Math.min(40, Math.floor((skAreaH - (resketchCount - 1) * skGap) / resketchCount)),
    );
    const skTotalH = resketchCount * skRowH + (resketchCount - 1) * skGap;
    let ry = skAreaTop + Math.max(0, Math.floor((skAreaH - skTotalH) / 2));

    data.resketchSlots.forEach((sl) => {
      const pPal = sl.rollQuality ? PARCHMENT_RARITY[sl.rollQuality] : null;
      roundRect(ctx, rightX, ry, rightW, skRowH, 5);
      ctx.fillStyle = sl.counted ? 'rgba(40, 30, 15, 0.085)' : 'rgba(40, 30, 15, 0.035)';
      ctx.fill();

      // Left rarity accent bar
      roundRect(ctx, rightX, ry, 3.5, skRowH, 1.5);
      ctx.fillStyle = sl.counted && pPal ? pPal.bar : 'rgba(100, 90, 75, 0.45)';
      ctx.fill();

      // Top line: Effect Name (left) · Value (right)
      const topY = ry + Math.round(skRowH * 0.42);
      ctx.textAlign = 'right';
      ctx.font = font(800, 13);
      ctx.fillStyle = sl.counted ? '#111827' : '#6b5f52';
      ctx.fillText(sl.valueDisplay, rightX + rightW - 7, topY);
      const vw = ctx.measureText(sl.valueDisplay).width;
      ctx.textAlign = 'left';

      const nameMaxW = rightW - 10 - vw - 14;
      ctx.font = font(700, 11);
      ctx.fillStyle = sl.counted ? '#1c1917' : '#6b5f52';
      ctx.fillText(ellipsize(ctx, sl.effect, Math.max(60, nameMaxW)), rightX + 9, topY);

      // Bottom line: Rarity pill + MAX pill (left) · Rank / Status (right)
      const pillY = ry + skRowH - 16.5;
      let px = rightX + 9;
      if (sl.rollQuality && pPal) {
        px +=
          drawPill(ctx, sl.rollQuality.toUpperCase(), px, pillY, {
            bg: sl.counted ? pPal.pillBg : 'rgba(70, 62, 52, 0.55)',
            color: sl.counted ? pPal.pillText : '#e7e5e4',
            size: 6.8,
            h: 13,
            px: 5,
            r: 3,
          }) + 4;
      }
      if (sl.isMax) {
        drawPill(ctx, 'MAX', px, pillY, {
          bg: '#1c1917',
          color: '#fbbf24',
          size: 6.8,
          h: 13,
          px: 4.5,
          r: 3,
        });
      }

      if (!sl.counted) {
        ctx.textAlign = 'right';
        ctx.font = font(600, 8);
        ctx.fillStyle = '#786b5c';
        ctx.fillText('Not counted', rightX + rightW - 7, pillY + 9.5);
        ctx.textAlign = 'left';
      } else if (sl.rank && sl.ofValues) {
        ctx.textAlign = 'right';
        ctx.font = font(600, 8);
        ctx.fillStyle = '#5c4b34';
        ctx.fillText(`Rank ${sl.rank}/${sl.ofValues}`, rightX + rightW - 7, pillY + 9.5);
        ctx.textAlign = 'left';
      }

      ry += skRowH + skGap;
    });
  }

  // ═════════════════════════════════════════════════════════
  // 2. UNDERNEATH THE CARD: STATS STRIP & RECOMMENDATION
  // ═════════════════════════════════════════════════════════
  let y = cardY + CARD_H + 18;

  // Compact 3-pill summary bar (Roll Rating · Score/Base · Power)
  const stripGap = 8;
  const tileW = (CARD_W - stripGap * 2) / 3;
  const tileH = 44;

  const midTile = data.resketchStats
    ? {
        label: data.presetLabel ? ellipsize(ctx, data.presetLabel.toUpperCase(), tileW - 12) : 'SET SCORE',
        value: `${data.resketchStats.scoreText} / 100`,
        color: '#f8fafc',
        fill: 'rgba(255,255,255,0.045)',
        stroke: 'rgba(255,255,255,0.14)',
      }
    : {
        label: msg('BASE ROLL'),
        value: data.baseVerdict?.badge?.toUpperCase() ?? 'EVALUATED',
        color: data.baseVerdict ? VERDICT_PALETTE[data.baseVerdict.tone].accent : rDark.accent,
        fill: data.baseVerdict ? VERDICT_PALETTE[data.baseVerdict.tone].fill : rDark.fill,
        stroke: data.baseVerdict ? VERDICT_PALETTE[data.baseVerdict.tone].stroke : rDark.stroke,
      };

  const summaryTiles = [
    {
      label: msg('ROLL RATING'),
      value:
        data.rating.rank === 'Unranked'
          ? 'UNRANKED'
          : `${data.rating.rank.toUpperCase()}${data.resketchStats?.allSlotsFilled ? ` · ${data.rating.subText}` : ''}`,
      color: rDark.accent,
      fill: rDark.fill,
      stroke: rDark.stroke,
    },
    midTile,
    {
      label: data.wearerLabel ? `POWER · ${data.wearerLabel.toUpperCase()}` : 'CARD POWER',
      value: String(data.power),
      color: C.gold,
      fill: 'rgba(255,215,0,0.07)',
      stroke: 'rgba(255,215,0,0.34)',
    },
  ];

  summaryTiles.forEach((t, i) => {
    const tx = cardX + i * (tileW + stripGap);
    const cx = tx + tileW / 2;
    panel(ctx, tx, y, tileW, tileH, { r: 9, fill: t.fill, stroke: t.stroke });
    ctx.textAlign = 'center';
    ctx.font = font(700, 7.5);
    ctx.fillStyle = C.textFaint;
    ctx.fillText(ellipsize(ctx, t.label, tileW - 12), cx, y + 14.5);
    ctx.font = font(700, 13.5, DISPLAY);
    ctx.fillStyle = t.color;
    ctx.fillText(ellipsize(ctx, t.value, tileW - 12), cx, y + 34);
    ctx.textAlign = 'left';
  });

  y += tileH + 12;

  // Recommendation Callout Banner
  const primaryVerdict = data.resketchVerdict ?? data.baseVerdict;
  const secondaryBase = data.resketchVerdict ? data.baseVerdict : null;

  if (primaryVerdict) {
    const vp = VERDICT_PALETTE[primaryVerdict.tone];
    const innerX = cardX + 14;
    const innerW = CARD_W - 28;

    const badgeLabel = secondaryBase?.badge ? `BASE: ${secondaryBase.badge.toUpperCase()}` : null;
    let badgeW = 0;
    if (badgeLabel) {
      ctx.font = font(800, 8);
      badgeW = ctx.measureText(badgeLabel).width + 14 + 8;
    }

    ctx.font = font(700, 12.5, DISPLAY);
    const titleLines = wrapText(ctx, primaryVerdict.title, innerW - badgeW);
    ctx.font = font(400, 10.5);
    const bodyLines = wrapText(ctx, primaryVerdict.body, innerW);

    const showOddsBar = Boolean(data.resketchVerdict && data.resketchStats?.allSlotsFilled);
    const boxHeight =
      14 +
      titleLines.length * 16 +
      5 +
      bodyLines.length * 14.5 +
      (showOddsBar ? 24 : 0) +
      10;

    panel(ctx, cardX, y, CARD_W, boxHeight, { r: 10, fill: vp.fill, stroke: vp.stroke });
    ctx.fillStyle = vp.accent;
    roundRect(ctx, cardX, y, 4, boxHeight, 2);
    ctx.fill();

    // Optional Base Assessment pill in top-right when Resketch Verdict is primary
    if (badgeLabel && secondaryBase) {
      const bp = VERDICT_PALETTE[secondaryBase.tone];
      drawRightPill(ctx, badgeLabel, cardX + CARD_W - 12, y + 10, {
        bg: bp.badgeBg,
        color: bp.badgeText,
        size: 8,
        h: 17,
        px: 7,
        r: 4,
      });
    }

    let vy = y + 22;
    ctx.font = font(700, 12.5, DISPLAY);
    ctx.fillStyle = vp.title;
    titleLines.forEach((l) => {
      ctx.fillText(l, innerX, vy);
      vy += 16;
    });

    vy += 2;
    ctx.font = font(400, 10.5);
    ctx.fillStyle = vp.body;
    bodyLines.forEach((l) => {
      ctx.fillText(l, innerX, vy);
      vy += 14.5;
    });

    if (showOddsBar && data.resketchStats) {
      vy += 4;
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(innerX, vy - 5);
      ctx.lineTo(cardX + CARD_W - 14, vy - 5);
      ctx.stroke();

      const parts = [
        `Percentile: ${data.resketchStats.percentileText}`,
        `Chance Better: ${data.resketchStats.chanceBetterText}`,
        data.resketchStats.expectedAttemptsText ? `Avg. Attempts: ~${data.resketchStats.expectedAttemptsText}` : null,
      ].filter(Boolean);
      ctx.font = font(700, 9);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(parts.join('   ·   '), innerX, vy + 8);
    }

    y += boxHeight + 10;
  }

  // Partial resketch slots notice (when some unlocked slots are still blank)
  if (data.resketchStats && !data.resketchStats.allSlotsFilled) {
    const note = `Partial resketch slots (${data.resketchStats.filledCount}/${data.unlockedSlots} entered · min score ${data.resketchStats.scoreText}/100). Fill all unlocked slots for reroll odds.`;
    ctx.font = font(500, 9.5);
    const lines = wrapText(ctx, note, CARD_W - 24);
    const nh = 12 + lines.length * 13.5;
    panel(ctx, cardX, y, CARD_W, nh, {
      r: 8,
      fill: 'rgba(56,189,248,0.09)',
      stroke: 'rgba(56,189,248,0.35)',
    });
    ctx.fillStyle = '#bae6fd';
    lines.forEach((l, i) => ctx.fillText(l, cardX + 12, y + 16 + i * 13.5));
    y += nh + 10;
  }

  // ═════════════════════════════════════════════════════════
  // 3. FOOTER WITH MHFG.QUEST LOGO
  // ═════════════════════════════════════════════════════════
  y += 4;
  ctx.strokeStyle = 'rgba(255,215,0,0.25)';
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(PAD, y);
  ctx.lineTo(W - PAD, y);
  ctx.stroke();

  const fy = y + 12;
  const logo = 38;
  drawImage(ctx, siteIcon, PAD, fy, logo, logo);
  ctx.font = font(700, 20, DISPLAY);
  ctx.fillStyle = C.gold;
  ctx.fillText('MHFG.Quest', PAD + logo + 10, fy + 20);
  ctx.font = font(500, 8.5);
  ctx.fillStyle = C.textDim;
  ctx.fillText('Monster Hunter Field Guide', PAD + logo + 10, fy + 33);

  const dateStr = data.generatedOn.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  ctx.textAlign = 'right';
  ctx.font = font(500, 8.5);
  ctx.fillStyle = C.textDim;
  ctx.fillText(dateStr, W - PAD, fy + 18);
  if (data.url) {
    ctx.font = font(700, 9.5);
    ctx.fillStyle = C.goldSoft;
    ctx.fillText(data.url, W - PAD, fy + 33);
  }
  ctx.textAlign = 'left';

  const totalH = fy + logo + PAD - 6;
  return finishImage(scratch, W, totalH);
}
