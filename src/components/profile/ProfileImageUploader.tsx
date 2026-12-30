// ─────────────────────────────────────────────────────────────
// ProfileImageUploader — Settings › Profile Image.
// The hunter picks a screenshot of their in-game Profile screen, checks the
// crop (moving it if their screen has another shape) and saves the result.
// ─────────────────────────────────────────────────────────────
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { Link } from '../../i18n/router';
import { AlertCircle, CheckCircle2, ExternalLink, IdCard, LogIn, Loader2, RotateCcw, Trash2, Upload } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useProfileImage, useSaveProfileImage } from '../../hooks/useProfileImage';
import { profilePath } from '../../lib/hunterId';
import {
  clampBox,
  clampIcon,
  DEFAULT_ICON,
  defaultBox,
  drawCard,
  drawIcon,
  iconBox,
  isKnownShape,
  readScreenshot,
  type CardBox,
  type IconPos,
} from '../../lib/profileImage';
import { useT } from '../../i18n/useT';

const secondaryButton =
  'inline-flex items-center gap-2 rounded-lg border border-mh-slate-700 bg-mh-slate-800 px-3.5 py-2 text-xs font-semibold text-mh-slate-300 transition-colors hover:bg-mh-slate-700 disabled:opacity-50';
const primaryButton =
  'inline-flex items-center gap-2 rounded-lg bg-mh-gold-500 px-4 py-2 text-xs font-bold text-mh-slate-950 transition-colors hover:bg-mh-gold-400 disabled:opacity-50';

interface Shot {
  bmp: ImageBitmap;
  url: string;
}

function closeShot(shot: Shot | null) {
  if (!shot) return;
  shot.bmp.close();
  URL.revokeObjectURL(shot.url);
}

/** Pointer handlers for dragging something. `move` gets the value from when the drag began and the distance in CSS pixels. */
function useDrag<T>(value: T, move: (start: T, dx: number, dy: number) => void) {
  const drag = useRef<{ px: number; py: number; start: T } | null>(null);
  const end = () => {
    drag.current = null;
  };
  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      e.stopPropagation(); // the icon sits inside the frame: only move what was grabbed
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { px: e.clientX, py: e.clientY, start: value };
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const d = drag.current;
      if (d) move(d.start, e.clientX - d.px, e.clientY - d.py);
    },
    onPointerUp: end,
    onPointerCancel: end,
  };
}

/** Arrow keys as a direction; Shift moves further. */
function arrowStep(e: KeyboardEvent, step: number): [number, number] | null {
  const n = e.shiftKey ? step * 5 : step;
  const steps: Record<string, [number, number]> = { ArrowLeft: [-n, 0], ArrowRight: [n, 0], ArrowUp: [0, -n], ArrowDown: [0, n] };
  const found = steps[e.key] ?? null;
  if (found) e.preventDefault();
  return found;
}

interface CropProps {
  shot: Shot;
  box: CardBox;
  icon: IconPos;
  onIcon: (icon: IconPos) => void;
}

/** The screenshot with a frame around the part that is kept and a circle on the icon. Both can be dragged. */
function CropStage({ shot, box, icon, onBox, onIcon }: CropProps & { onBox: (box: CardBox) => void }) {
  const t = useT();
  const { width: W, height: H } = shot.bmp;
  const stage = useRef<HTMLDivElement>(null);
  const circle = iconBox(box, icon);
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  /** Screenshot pixels per CSS pixel */
  const scale = () => W / (stage.current?.clientWidth || W);

  const frameDrag = useDrag(box, (start, dx, dy) =>
    onBox(clampBox({ ...start, x: start.x + dx * scale(), y: start.y + dy * scale() }, W, H)),
  );
  const iconDrag = useDrag(icon, (start, dx, dy) => {
    const k = scale() / box.width;
    onIcon(clampIcon({ x: start.x + dx * k, y: start.y + dy * k }));
  });

  return (
    <div ref={stage} className="relative w-full select-none overflow-hidden rounded-lg border border-mh-slate-700">
      <img src={shot.url} alt={t('Your screenshot')} draggable={false} className="block w-full" />
      <div
        role="group"
        tabIndex={0}
        aria-label={t('Part of the screenshot that is kept. Drag it or use the arrow keys to move it.')}
        data-testid="profile-crop"
        {...frameDrag}
        onKeyDown={(e) => {
          const by = arrowStep(e, 4);
          if (by) onBox(clampBox({ ...box, x: box.x + by[0], y: box.y + by[1] }, W, H));
        }}
        className="absolute cursor-move touch-none outline-2 outline-mh-gold-400 focus-visible:outline-4"
        style={{
          left: pct(box.x, W),
          top: pct(box.y, H),
          width: pct(box.width, W),
          height: pct(box.width / 2, H),
          boxShadow: '0 0 0 9999px rgb(0 0 0 / 0.65)',
        }}
      >
        <span
          aria-hidden
          data-testid="profile-icon-circle"
          {...iconDrag}
          className="absolute cursor-move touch-none rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.6)]"
          style={{
            left: pct(circle.x - box.x, box.width),
            top: pct(circle.y - box.y, box.width / 2),
            width: pct(circle.size, box.width),
            height: pct(circle.size, box.width / 2),
          }}
        />
      </div>
    </div>
  );
}

/** A large, exact preview of the avatar. Dragging moves the picture inside the circle. */
function IconStage({ shot, box, icon, onIcon }: CropProps) {
  const t = useT();
  const canvas = useRef<HTMLCanvasElement>(null);
  useCanvas(canvas, (el) => drawIcon(el, shot.bmp, box, icon));
  // The picture moves with the pointer, so the crop moves the other way
  const moveBy = (start: IconPos, dx: number, dy: number) => {
    const k = iconBox(box, icon).size / (canvas.current?.clientWidth || 1) / box.width;
    onIcon(clampIcon({ x: start.x - dx * k, y: start.y - dy * k }));
  };
  const drag = useDrag(icon, moveBy);

  return (
    <canvas
      ref={canvas}
      role="group"
      tabIndex={0}
      aria-label={t('Avatar. Drag the picture or use the arrow keys to line it up.')}
      data-testid="profile-icon"
      {...drag}
      onKeyDown={(e) => {
        const by = arrowStep(e, 2);
        if (by) moveBy(icon, by[0], by[1]);
      }}
      className="h-44 w-44 cursor-grab touch-none rounded-full border-2 border-mh-gold-400 outline-mh-gold-400 focus-visible:outline-4 active:cursor-grabbing"
    />
  );
}

/** Redraw a canvas after every render, so it always shows exactly what will be saved. */
function useCanvas(ref: RefObject<HTMLCanvasElement | null>, draw: (el: HTMLCanvasElement) => void) {
  useEffect(() => {
    if (ref.current) draw(ref.current);
  });
}

function CardPreview({ shot, box }: Pick<CropProps, 'shot' | 'box'>) {
  const t = useT();
  const canvas = useRef<HTMLCanvasElement>(null);
  useCanvas(canvas, (el) => drawCard(el, shot.bmp, box));
  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label={t('Profile image preview')}
      className="w-full rounded-lg border border-mh-slate-700"
    />
  );
}

export default function ProfileImageUploader({ onSignIn }: { onSignIn: () => void }) {
  const t = useT();
  const user = useAuthStore((s) => s.user);
  const { cardUrl, isLoading, isError } = useProfileImage(user?.id);
  const { save, remove } = useSaveProfileImage();

  const section = useRef<HTMLElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const openShot = useRef<Shot | null>(null);

  const [shot, setShot] = useState<Shot | null>(null);
  const [box, setBox] = useState<CardBox>({ x: 0, y: 0, width: 0 });
  const [icon, setIcon] = useState<IconPos>(DEFAULT_ICON);
  const [busy, setBusy] = useState<'open' | 'save' | 'remove' | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const replaceShot = (next: Shot | null) => {
    closeShot(openShot.current);
    openShot.current = next;
    setShot(next);
  };

  // Free the screenshot's memory when leaving the page
  useEffect(
    () => () => {
      closeShot(openShot.current);
      openShot.current = null;
    },
    [],
  );

  const resetFrame = (bmp: ImageBitmap) => {
    setBox(defaultBox(bmp.width, bmp.height));
    setIcon(DEFAULT_ICON);
  };

  const run = async (kind: 'open' | 'save' | 'remove', work: () => Promise<string | null>) => {
    setBusy(kind);
    setMessage(null);
    try {
      const text = await work();
      if (text) setMessage({ ok: true, text });
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : 'Something went wrong. Please try again.' });
    } finally {
      setBusy(null);
    }
  };

  const openFile = (file: File) =>
    run('open', async () => {
      const bmp = await readScreenshot(file);
      replaceShot({ bmp, url: URL.createObjectURL(file) });
      resetFrame(bmp);
      setConfirmRemove(false);
      return null;
    });

  const handleSave = () =>
    run('save', async () => {
      if (!shot) return null;
      await save(shot.bmp, box, icon);
      replaceShot(null);
      // The section gets much shorter: bring the result back into view
      requestAnimationFrame(() => section.current?.scrollIntoView({ block: 'start' }));
      return 'Profile image and avatar saved.';
    });

  const handleRemove = () =>
    run('remove', async () => {
      await remove();
      setConfirmRemove(false);
      return 'Profile image removed.';
    });

  const maxWidth = shot ? Math.min(shot.bmp.width, shot.bmp.height * 2) : 1;
  const setWidth = (width: number) => {
    if (!shot) return;
    // Resize around the middle of the frame
    const next = { width, x: box.x + (box.width - width) / 2, y: box.y + (box.width - width) / 4 };
    setBox(clampBox(next, shot.bmp.width, shot.bmp.height));
  };

  return (
    <section ref={section} className="mh-card flex scroll-mt-24 flex-col gap-5" aria-labelledby="profile-image-heading">
      <div className="flex items-center gap-2.5 border-b border-mh-slate-700/80 pb-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-mh-gold-500/10 text-mh-gold-400">
          <IdCard size={18} />
        </div>
        <div>
          <h2 id="profile-image-heading" className="text-base font-bold text-mh-slate-100">
            {t('Profile Image')}
          </h2>
          <p className="text-xs text-mh-slate-500">{t('Made from a screenshot of your in-game Profile screen')}</p>
        </div>
        {user && (
          <Link to={profilePath(user.id)} className={`${secondaryButton} ml-auto shrink-0`}>
            <ExternalLink size={14} />{' '}{t('View profile')}
          </Link>
        )}
      </div>

      {!user ? (
        <div className="flex flex-col items-start gap-3 text-sm text-mh-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>{t('Sign in to add your in-game profile and use its icon as your avatar.')}</p>
          <button type="button" onClick={onSignIn} className={secondaryButton}>
            <LogIn size={14} />{' '}{t('Sign in')}
          </button>
        </div>
      ) : (
        <>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="hidden"
            data-testid="profile-image-file"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = ''; // so the same file can be chosen again
              if (file) void openFile(file);
            }}
          />

          {shot ? (
            <div className="flex flex-col gap-4">
              <p className="text-sm text-mh-slate-300">
                {isKnownShape(shot.bmp.width, shot.bmp.height)
                  ? t('Check that the frame holds all your profile panels.')
                  : t('Your screen has a different shape, so the frame may be off. Drag it over your profile panels and change its size to fit.')}
              </p>
              <CropStage shot={shot} box={box} icon={icon} onBox={setBox} onIcon={setIcon} />
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex min-w-56 flex-1 items-center gap-3 text-xs font-semibold text-mh-slate-300">
                  {t('Frame size')}
                  <input
                    type="range"
                    min={Math.round(maxWidth * 0.3)}
                    max={Math.round(maxWidth)}
                    value={Math.round(box.width)}
                    onChange={(e) => setWidth(Number(e.target.value))}
                    className="flex-1 accent-[var(--accent-gold)]"
                  />
                </label>
                <button type="button" onClick={() => resetFrame(shot.bmp)} className={secondaryButton}>
                  <RotateCcw size={14} />{' '}{t('Reset frame')}
                </button>
              </div>

              <div className="flex flex-col gap-5 sm:flex-row">
                <div className="flex shrink-0 flex-col items-center gap-2 sm:w-48">
                  <h3 className="text-xs font-semibold text-mh-slate-300">{t('Avatar')}</h3>
                  <IconStage shot={shot} box={box} icon={icon} onIcon={setIcon} />
                  <p className="text-center text-[11px] text-mh-slate-500">{t('Drag the picture to line it up')}</p>
                </div>
                <div className="flex min-w-0 max-w-2xl flex-1 flex-col gap-2">
                  <h3 className="text-xs font-semibold text-mh-slate-300">{t('Profile image')}</h3>
                  <CardPreview shot={shot} box={box} />
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button type="button" onClick={handleSave} disabled={busy !== null} className={primaryButton}>
                  {busy === 'save' ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                  {busy === 'save' ? t('Saving…') : t('Save profile image')}
                </button>
                <button type="button" onClick={() => fileInput.current?.click()} disabled={busy !== null} className={secondaryButton}>
                  {t('Choose another')}
                </button>
                <button type="button" onClick={() => replaceShot(null)} disabled={busy !== null} className={secondaryButton}>
                  {t('Cancel')}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {cardUrl ? (
                <img src={cardUrl} alt={t('Your in-game profile')} width={1200} height={600} className="h-auto w-full max-w-3xl rounded-lg border border-mh-slate-700" />
              ) : (
                <p className="text-sm text-mh-slate-300">
                  {t('In the game, open your Profile and take a screenshot. We’ll cut out the middle panels and use your in-game icon as your avatar.')}
                </p>
              )}
              {isError && <p className="text-xs text-red-400">{t('Your saved profile image couldn’t be loaded. Refresh the page to try again.')}</p>}
              <div className="flex flex-wrap items-center gap-2.5">
                <button type="button" onClick={() => fileInput.current?.click()} disabled={busy !== null || isLoading || isError} className={primaryButton}>
                  {busy === 'open' ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                  {cardUrl ? t('Replace screenshot') : t('Choose screenshot')}
                </button>
                {cardUrl && !confirmRemove && (
                  <button type="button" onClick={() => setConfirmRemove(true)} disabled={busy !== null} className={secondaryButton}>
                    <Trash2 size={14} />{' '}{t('Remove')}
                  </button>
                )}
                {confirmRemove && (
                  <>
                    <button type="button" onClick={handleRemove} disabled={busy !== null} className={secondaryButton}>
                      <Trash2 size={14} /> {busy === 'remove' ? t('Removing…') : t('Yes, remove it')}
                    </button>
                    <button type="button" onClick={() => setConfirmRemove(false)} disabled={busy !== null} className={secondaryButton}>
                      {t('Keep it')}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          <p className="text-[11px] text-mh-slate-500">
            {t('Other hunters will be able to see this image. Only the part inside the frame is uploaded, so keep your player ID outside it.')}
          </p>
        </>
      )}

      {message && (
        <p role="status" className={`flex items-center gap-2 text-sm ${message.ok ? 'text-green-400' : 'text-red-400'}`}>
          {message.ok ? <CheckCircle2 size={16} className="shrink-0" /> : <AlertCircle size={16} className="shrink-0" />}
          {t(message.text)}
        </p>
      )}
    </section>
  );
}
