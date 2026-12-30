// ─────────────────────────────────────────────────────────────
// EventArt — a limited-time event's own picture, behind a panel's content.
// The file is public/images/events/<board ID>.webp, made by
// tools\export_event_banners.bat, already cropped so the monster is in the middle.
// It fills the right side of the panel, away from the text, and all of it on phones.
// A panel without one just looks plain.
// Put it first in a panel that has `relative isolate overflow-hidden`.
// ─────────────────────────────────────────────────────────────
import { useState } from 'react';
import type { RunBoard } from '../../lib/runs';
import { cn } from '../../lib/utils';

/** Fades out towards the text on the left */
const FADE = 'linear-gradient(to right, transparent, rgba(0,0,0,.6) 25%, #000 50%)';

/** `faint` is for small cards, where the text goes across the picture */
export default function EventArt({ board, faint }: { board: Pick<RunBoard, 'id' | 'mode'>; faint?: boolean }) {
  const [loaded, setLoaded] = useState<string | null>(null);
  if (board.mode !== 'event') return null;
  return (
    <img
      key={board.id}
      src={`/images/events/${board.id}.webp`}
      alt=""
      draggable={false}
      onLoad={() => setLoaded(board.id)}
      className={cn(
        'pointer-events-none absolute inset-y-0 right-0 -z-10 h-full w-full select-none object-cover transition-opacity duration-500 sm:w-3/5',
        // Also fainter on phones, for the same reason. Hidden until it loads, and if there is none.
        loaded !== board.id ? 'opacity-0' : faint ? 'opacity-35' : 'opacity-45 sm:opacity-80'
      )}
      style={{ maskImage: FADE, WebkitMaskImage: FADE }}
    />
  );
}
