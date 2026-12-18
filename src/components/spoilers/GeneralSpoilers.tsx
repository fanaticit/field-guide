// ─────────────────────────────────────────────────────────────
// GeneralSpoilers — the "General" tab on the Spoilers page: upcoming
// adventurers, buddies, and Season 1 ("Molten Sun & Spark of Blue")
// intel from the update 1.1.7.1 game files.
// Only shown behind login + "Show Spoilers"; never pre-rendered.
// ─────────────────────────────────────────────────────────────
import SpoilerRosterLinks from './SpoilerRosterLinks';
import Season1Spoilers from './Season1Spoilers';

export default function GeneralSpoilers({ onImageClick }: { onImageClick: (img: { src: string; alt: string }) => void }) {
  return (
    <div className="space-y-8">
      <SpoilerRosterLinks />
      <Season1Spoilers onImageClick={onImageClick} />
    </div>
  );
}
