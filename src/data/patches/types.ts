// Shape of a game patch on the /updates/ page. To add a patch, create a
// file like patch-1.0.9.4.ts and add it to the top of PATCHES in index.ts.
// Keep spoilers (unreleased adventurers, dated future banners) out of these
// files — they are public and pre-rendered for search engines. Monsters that
// arrive later in a season can be announced on purpose with `releases`.

export type PatchIcon = 'new' | 'items' | 'balance' | 'health' | 'progression' | 'recruitment' | 'content' | 'fixes' | 'info';

export interface PatchTable {
  caption: string;
  headers: string[];
  rows: (string | number)[][];
}

export interface PatchLink {
  label: string;
  to: string;
}

/** Picture tile, e.g. a new monster, linking to its reference page */
export interface PatchCardItem {
  name: string;
  icon: string;
  to?: string;
  detail?: string;
}

/** Something that arrives after the patch. Shows “Coming 3 Jan”, then “Out now” once the time has passed. */
export interface PatchRelease extends PatchCardItem {
  /** ISO start time, UTC */
  at: string;
}

/** A titled list of items, e.g. the weapons made from one monster */
export interface PatchGroup {
  title: string;
  to?: string;
  /** ISO start time, UTC, when the whole group arrives after the patch */
  comingAt?: string;
  note?: string;
  items: { label: string; to?: string; detail?: string }[];
}

export interface PatchSection {
  id: string;
  title: string;
  icon: PatchIcon;
  summary?: string;
  bullets?: string[];
  cards?: PatchCardItem[];
  groups?: PatchGroup[];
  table?: PatchTable;
  /** Links shown at the bottom of the section */
  links?: PatchLink[];
  /** Small print under the section */
  note?: string;
  /** Span both columns */
  wide?: boolean;
}

export interface PatchNotes {
  version: string;
  /** Name of the season or update, shown under the version */
  title?: string;
  /** ISO date the update was released / extracted */
  date: string;
  headlines: string[];
  /** Content with a later start date, shown under the highlights */
  releases?: PatchRelease[];
  /** Points to the Spoilers page for content that is held back here */
  spoilerNotice?: string;
  sections: PatchSection[];
  disclaimer?: string;
}
