// ─────────────────────────────────────────────────────────────
// galleryPages — the Gallery's pages, in the order a hunter uses them.
// Shared by the main navigation (pins), the floating Gallery bar and the
// Gallery guide (/gallery). The ids are the pin ids kept in uiStore.
// ─────────────────────────────────────────────────────────────

export interface GalleryPage {
  /** Pin id (uiStore.pinnedNav) and main-nav sub-item id */
  id: string;
  label: string;
  /** Short label for the floating bar */
  short: string;
  to: string;
  icon: string;
  iconZoom?: number;
  /** One line: what the page is for */
  blurb: string;
  /** This page is the one showing */
  isActive: (pathname: string) => boolean;
}

/** The Road to Album Lv25 page: hidden once the hunter has confirmed Album Lv 25 */
export const ALBUM_PAGE_ID = 'gallery-collection';

export const GALLERY_PAGES: GalleryPage[] = [
  {
    id: ALBUM_PAGE_ID,
    label: 'Road to Visage Album Lv25',
    short: 'Album Lv25',
    to: '/gallery/collection',
    icon: '/img/ui/visage_collection.png',
    iconZoom: 1.275,
    blurb: 'Tick off every monster’s card until they are all Superior.',
    isActive: (p) => p.startsWith('/gallery/collection'),
  },
  {
    id: 'gallery-check',
    label: 'Check my Card',
    short: 'Check',
    to: '/gallery/check',
    icon: '/img/ui/study.png',
    blurb: 'Rate one card from a screenshot, and see if it is worth investing in.',
    isActive: (p) => p.startsWith('/gallery/check'),
  },
  {
    id: 'gallery-my-cards',
    label: 'My Cards',
    short: 'My Cards',
    to: '/gallery/my-cards',
    icon: '/img/ui/Visage%20Icon.png',
    iconZoom: 0.85,
    blurb: 'Every copy you own, read in an ink at a time from a screen recording.',
    isActive: (p) => p.startsWith('/gallery/my-cards'),
  },
  {
    id: 'gallery-compare',
    label: 'Compare',
    short: 'Compare',
    to: '/gallery/compare',
    icon: '/img/ui/AggPageIcon_Amulet_Select.png',
    blurb: 'Copies side by side, with what to lock, keep or meld.',
    isActive: (p) => p.startsWith('/gallery/compare'),
  },
  {
    id: 'gallery-sets',
    label: 'Visage Sets',
    short: 'Sets',
    to: '/gallery/sets',
    icon: '/img/ui/visage_sets.png',
    blurb: 'Sets shared by the community, and your own.',
    isActive: (p) => p.startsWith('/gallery/sets'),
  },
  {
    id: 'gallery-builder',
    label: 'Build Set',
    short: 'Build Set',
    to: '/gallery/set',
    icon: '/img/ui/build_set.png',
    blurb: 'Build a set for an adventurer and assign your own cards to it.',
    isActive: (p) => p === '/gallery/set' || p.startsWith('/gallery/set/'),
  },
];

/** The Gallery guide (front page) */
export const GALLERY_GUIDE_PATH = '/gallery';
