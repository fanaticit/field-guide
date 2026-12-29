// ─────────────────────────────────────────────────────────────
// galleryPages — the Gallery's pages, in the order a hunter uses them.
// Shared by the main navigation (pins), the floating Gallery bar and the
// Gallery guide (/gallery). The ids are the pin ids kept in uiStore.
// ─────────────────────────────────────────────────────────────

import { msg } from '../i18n/translate';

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
    label: msg('Road to Visage Album Lv25'),
    short: msg('Album Lv25'),
    to: '/gallery/collection',
    icon: '/img/ui/visage_collection.png',
    iconZoom: 1.275,
    blurb: msg('Tick off every monster’s card until they are all Superior.'),
    isActive: (p) => p.startsWith('/gallery/collection'),
  },
  {
    id: 'gallery-check',
    label: msg('Check my Card'),
    short: msg('Check'),
    to: '/gallery/check',
    icon: '/img/ui/study.png',
    blurb: msg('Rate one card from a screenshot, and see if it is worth investing in.'),
    isActive: (p) => p.startsWith('/gallery/check'),
  },
  {
    id: 'gallery-my-cards',
    label: msg('My Cards'),
    short: msg('My Cards'),
    to: '/gallery/my-cards',
    icon: '/img/ui/Visage%20Icon.png',
    iconZoom: 0.85,
    blurb: msg('Every copy you own, read in an ink at a time from a screen recording.'),
    isActive: (p) => p.startsWith('/gallery/my-cards'),
  },
  {
    id: 'gallery-compare',
    label: msg('Compare'),
    short: msg('Compare'),
    to: '/gallery/compare',
    icon: '/img/ui/AggPageIcon_Amulet_Select.png',
    blurb: msg('Copies side by side, with what to lock, keep or meld.'),
    isActive: (p) => p.startsWith('/gallery/compare'),
  },
  {
    id: 'gallery-sets',
    label: msg('Visage Sets'),
    short: msg('Sets'),
    to: '/gallery/sets',
    icon: '/img/ui/visage_sets.png',
    blurb: msg('Sets shared by the community, and your own.'),
    isActive: (p) => p.startsWith('/gallery/sets'),
  },
  {
    id: 'gallery-builder',
    label: msg('Build Set'),
    short: msg('Build Set'),
    to: '/gallery/set',
    icon: '/img/ui/build_set.png',
    blurb: msg('Build a set for an adventurer and assign your own cards to it.'),
    isActive: (p) => p === '/gallery/set' || p.startsWith('/gallery/set/'),
  },
];

/** The Gallery guide (front page) */
export const GALLERY_GUIDE_PATH = '/gallery';
