// ─────────────────────────────────────────────────────────────
// Armour slots — universal 5-piece set definition
// ─────────────────────────────────────────────────────────────
import type { ArmourSlotDef, ArmourSlot } from '../schemas/index.js';

export const ARMOUR_SLOTS: ArmourSlotDef[] = [
  {
    id: 'helm',
    hcDataKey: 'helm',
    name: 'Helm',
    displayName: 'Helmet',
    icon: '/images/armor/helm.png',
  },
  {
    id: 'chest',
    hcDataKey: 'chest',
    name: 'Chest',
    displayName: 'Mail / Chest',
    icon: '/images/armor/chest.png',
  },
  {
    id: 'gloves',
    hcDataKey: 'gloves',
    name: 'Gloves',
    displayName: 'Vambraces / Arms',
    icon: '/images/armor/gloves.png',
  },
  {
    id: 'waist',
    hcDataKey: 'waist',
    name: 'Waist',
    displayName: 'Coil / Waist',
    icon: '/images/armor/waist.png',
  },
  {
    id: 'greaves',
    hcDataKey: 'greaves',
    name: 'Greaves',
    displayName: 'Greaves / Legs',
    icon: '/images/armor/greaves.png',
  },
] satisfies ArmourSlotDef[];

export const ARMOUR_SLOT_IDS: ArmourSlot[] = ARMOUR_SLOTS.map((s) => s.id);

export const ARMOUR_SLOT_MAP = new Map<ArmourSlot, ArmourSlotDef>(
  ARMOUR_SLOTS.map((s) => [s.id, s])
);
