// ─────────────────────────────────────────────────────────────
// Areas (hunting regions & hubs) metadata + biome visual themes.
// Backed by public.areas in Supabase (see useAreas), with these
// defaults providing instant styling and offline/pre-migration fallback.
// ─────────────────────────────────────────────────────────────

export interface AreaRecord {
  id: string;
  name: string;
  is_main: boolean;
  icon: string | null;
  tab_background: string | null;
  accent_color: string | null;
  sub_areas: string[];
  sort_order: number;
}

export const DEFAULT_AREAS: AreaRecord[] = [
  {
    id: '1001',
    name: 'Giantwood Locale',
    is_main: true,
    icon: '/images/areas/RegionIcon_GiantTreePlain.png',
    tab_background: '/images/areas/AreaExploration_TabBg_01.png',
    accent_color: '#34d399',
    sub_areas: ['Outlands', 'Muddy Swamp', 'Mistwood'],
    sort_order: 1,
  },
  {
    id: '2001',
    name: 'Searing Plains',
    is_main: true,
    icon: '/images/areas/RegionIcon_HotPlain.png',
    tab_background: '/images/areas/AreaExploration_TabBg_02.png',
    accent_color: '#f59e0b',
    sub_areas: ['Desert Oasis', 'Golden Expanse'],
    sort_order: 2,
  },
  {
    id: '4001',
    name: 'Rotfall Abyss',
    is_main: true,
    icon: '/images/areas/RegionIcon_DecayedAbyss.png',
    tab_background: '/images/areas/AreaExploration_TabBg_03.png',
    accent_color: '#818cf8',
    sub_areas: ['Gloomshade Gorge', 'Luminant Lakelands'],
    sort_order: 3,
  },
  {
    id: '3001',
    name: 'Grand Archipelago',
    is_main: true,
    icon: '/images/areas/RegionIcon_BloomIsles.png',
    tab_background: '/images/areas/AreaExploration_TabBg_04.png',
    accent_color: '#e879f9',
    sub_areas: ['Saltthorn Dunes', 'Spore Isle'],
    sort_order: 4,
  },
  {
    id: '5001',
    name: 'Magma Lake',
    is_main: true,
    icon: '/images/areas/RegionIcon_EmberLake.png',
    tab_background: '/images/areas/AreaExploration_TabBg_07.png',
    accent_color: '#f87171',
    sub_areas: ['Steaming Hot Springs', 'Crystal Cave', 'Lava Canyon'],
    sort_order: 5,
  },
  {
    id: '6001',
    name: 'Kulune Village',
    is_main: false,
    icon: '/images/areas/RegionIcon_Village.png',
    tab_background: '/images/areas/AreaExploration_TabBg_05.png',
    accent_color: '#a3e635',
    sub_areas: [],
    sort_order: 6,
  },
  {
    id: '7001',
    name: 'Guild Gathering Hub',
    is_main: false,
    icon: '/images/areas/RegionIcon_GatheringPlace.png',
    tab_background: '/images/areas/AreaExploration_TabBg_06.png',
    accent_color: '#fbbf24',
    sub_areas: [],
    sort_order: 7,
  },
];

export const DEFAULT_AREA_BY_NAME: ReadonlyMap<string, AreaRecord> = new Map(
  DEFAULT_AREAS.map((a) => [a.name, a]),
);

export interface AreaVisual {
  border: string;
  cardBg: string;
  bar: string;
  tint: string;
  chip: string;
  text: string;
  badge: string;
}

const VISUAL_BY_NAME: Record<string, AreaVisual> = {
  'Giantwood Locale': {
    border: 'border-emerald-400/45',
    cardBg: 'bg-emerald-950/20',
    bar: 'bg-emerald-400',
    tint: 'from-emerald-950/90 via-[#0e1916]/70 to-[#0b1210]/78',
    chip: 'border border-emerald-400/35 bg-emerald-500/15 text-emerald-100',
    text: 'text-emerald-200',
    badge: 'bg-emerald-500/25 text-emerald-100 border-emerald-400/45',
  },
  'Searing Plains': {
    border: 'border-amber-400/45',
    cardBg: 'bg-amber-950/20',
    bar: 'bg-amber-400',
    tint: 'from-amber-950/90 via-[#1d150c]/70 to-[#140f09]/78',
    chip: 'border border-amber-400/35 bg-amber-500/15 text-amber-100',
    text: 'text-amber-200',
    badge: 'bg-amber-500/25 text-amber-100 border-amber-400/45',
  },
  'Rotfall Abyss': {
    border: 'border-indigo-400/45',
    cardBg: 'bg-indigo-950/20',
    bar: 'bg-indigo-400',
    tint: 'from-indigo-950/92 via-[#101426]/72 to-[#0b0e1c]/80',
    chip: 'border border-indigo-400/35 bg-indigo-500/15 text-indigo-100',
    text: 'text-indigo-200',
    badge: 'bg-indigo-500/25 text-indigo-100 border-indigo-400/45',
  },
  'Grand Archipelago': {
    border: 'border-fuchsia-400/45',
    cardBg: 'bg-fuchsia-950/20',
    bar: 'bg-fuchsia-400',
    tint: 'from-fuchsia-950/88 via-[#1c1020]/70 to-[#140b18]/78',
    chip: 'border border-fuchsia-400/35 bg-fuchsia-500/15 text-fuchsia-100',
    text: 'text-fuchsia-200',
    badge: 'bg-fuchsia-500/25 text-fuchsia-100 border-fuchsia-400/45',
  },
  'Magma Lake': {
    border: 'border-red-400/45',
    cardBg: 'bg-red-950/20',
    bar: 'bg-red-400',
    tint: 'from-red-950/90 via-[#1f0f0c]/70 to-[#160a08]/78',
    chip: 'border border-red-400/35 bg-red-500/15 text-red-100',
    text: 'text-red-200',
    badge: 'bg-red-500/25 text-red-100 border-red-400/45',
  },
};

const FALLBACK_VISUAL: AreaVisual = {
  border: 'border-white/15',
  cardBg: 'bg-white/[0.03]',
  bar: 'bg-[var(--theme-accent)]',
  tint: 'from-slate-950/90 via-slate-950/75 to-slate-950/82',
  chip: 'border border-white/15 bg-white/10 text-mh-slate-200',
  text: 'text-white',
  badge: 'bg-white/15 text-white border-white/25',
};

export function getAreaVisual(name: string | null | undefined): AreaVisual {
  if (!name) return FALLBACK_VISUAL;
  return VISUAL_BY_NAME[name] ?? FALLBACK_VISUAL;
}
