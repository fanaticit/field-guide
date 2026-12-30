// ─────────────────────────────────────────────────────────────
// SiteRating — "Rate the Field Guide" stars in the site footer.
// One rating per visitor (changeable later). A rating under 5 stars asks
// "What would make it 5 stars?" and sends the answer through the normal
// feedback system (site_feedback), so it shows up in Admin → Feedback and
// signed-in users see the reply under My Reports.
// The average only shows once there are enough ratings (MIN_PUBLIC_RATINGS).
// ─────────────────────────────────────────────────────────────
import { useEffect, useId, useState } from 'react';
import { useLocation } from '../../i18n/router';
import { CheckCircle2, Loader2, Star } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';
import { getLocalRating, useRateSite, useSiteRatingSummary } from '../../hooks/useSiteRating';
import { submitFeedback } from '../../hooks/useAdminFeedback';
import { isRatingPublic } from '../../lib/siteRating';
import HumanCheck, { useHumanCheck } from '../auth/HumanCheck';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';
import { msg } from '../../i18n/translate';

const FEEDBACK_SENT_KEY = 'fg_site_rating_feedback';
const LABELS = ['', 'Poor', 'Needs work', 'OK', msg('Good'), 'Excellent'];

/** Star colour by rating, so low and high ratings look different at a glance. */
function tone(n: number) {
  if (n <= 2) return { star: 'fill-red-400 text-red-400', text: 'text-red-300', button: 'bg-red-500 hover:bg-red-400 text-white' };
  if (n === 3) return { star: 'fill-amber-400 text-amber-400', text: 'text-amber-300', button: 'bg-amber-500 hover:bg-amber-400 text-mh-slate-950' };
  return { star: 'fill-mh-gold-400 text-mh-gold-400', text: 'text-mh-gold-300', button: 'bg-mh-gold-500 hover:bg-mh-gold-400 text-mh-slate-950' };
}

function readFeedbackSent(): number | null {
  try {
    const n = Number(window.localStorage.getItem(FEEDBACK_SENT_KEY));
    return n >= 1 && n <= 5 ? n : null;
  } catch {
    return null;
  }
}
function writeFeedbackSent(rating: number) {
  try {
    window.localStorage.setItem(FEEDBACK_SENT_KEY, String(rating));
  } catch {
    /* storage blocked: the form will just show again next time */
  }
}

type Stage = 'ask' | 'feedback' | 'sent' | 'done';

export default function SiteRating() {
  const tx = useT();
  const { pathname } = useLocation();
  const { user, profile } = useAuthStore();
  const defaultGame = useUIStore((s) => s.defaultGame);

  // Browser storage is read after mount (the footer is pre-rendered).
  const [rating, setRating] = useState<number | null>(null);
  const [stage, setStage] = useState<Stage>('ask');
  // The star the visitor has picked but not yet submitted.
  const [picked, setPicked] = useState<number | null>(null);
  useEffect(() => {
    const saved = getLocalRating();
    if (saved) {
      setRating(saved);
      setStage('done');
    }
  }, []);

  const { data: summary } = useSiteRatingSummary();
  const rate = useRateSite();

  const choose = (n: number) => {
    rate.mutate(n, {
      onSuccess: () => {
        setRating(n);
        // Ask for feedback below 5 stars, unless they already told us for this rating.
        setStage(n < 5 && readFeedbackSent() !== n ? 'feedback' : 'done');
      },
    });
  };

  const changeRating = () => {
    setPicked(rating);
    setStage('ask');
  };

  return (
    <section
      aria-label={tx('Rate the Field Guide')}
      className="w-full max-w-md rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-center"
    >
      {stage === 'done' || stage === 'sent' ? (
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-mh-slate-400" aria-live="polite">
          <CheckCircle2 size={14} className="text-emerald-400" aria-hidden="true" />
          <span>
            {stage === 'sent'
              ? tx('Thanks — your feedback has been sent to the site team.')
              : rating === 5
                ? tx('Thanks for rating the Field Guide 5 stars!')
                : tx('You rated the Field Guide {rating}/5.', { rating })}
          </span>
          <button
            type="button"
            onClick={changeRating}
            className="font-semibold text-mh-gold-400 underline-offset-2 hover:underline"
          >
            {tx('Change rating')}
          </button>
        </div>
      ) : (
        <>
          <p className="text-xs font-semibold text-mh-slate-300">
            {stage === 'feedback' ? tx('You rated it {rating}/5. What would make it 5 stars?', { rating }) : tx('How useful is the Field Guide?')}
          </p>
          {stage === 'ask' && (
            <StarPicker
              picked={picked}
              onPick={setPicked}
              saving={rate.isPending}
              onSubmit={() => picked && choose(picked)}
            />
          )}
          {rate.isError && <p className="mt-1 text-[11px] text-red-300">{tx('Couldn’t save your rating — please try again.')}</p>}
          {stage === 'feedback' && rating && (
            <RatingFeedbackForm
              rating={rating}
              onSkip={() => setStage('done')}
              onSent={() => {
                writeFeedbackSent(rating);
                setStage('sent');
              }}
              submit={(text, contact) =>
                submitFeedback({
                  user_id: user?.id ?? null,
                  user_display_name: profile?.display_name ?? profile?.username ?? (user ? 'Member' : 'Guest'),
                  contact_info: contact || null,
                  feedback_type: 'general',
                  title: `Site rating ${rating}/5: ${text.replace(/\s+/g, ' ').slice(0, 70)}${text.length > 70 ? '…' : ''}`,
                  description: `Rated the Field Guide ${rating}/5 and said what would make it 5 stars:\n\n${text}`,
                  page_url: pathname,
                  game_context: defaultGame,
                  device_info: `${window.innerWidth}x${window.innerHeight} (${navigator.userAgent.includes('Mobile') ? 'Mobile' : 'Desktop'})`,
                })
              }
              signedIn={Boolean(user)}
            />
          )}
        </>
      )}

      {isRatingPublic(summary) && (
        <p className="mt-1.5 text-[11px] text-mh-slate-500">
          <span className="text-mh-gold-400">★</span> {tx(summary.value.toFixed(1))}{' '}{tx('out of 5 from')}{' '}{tx(summary.count.toLocaleString('en-GB'))}{' '}{tx('hunter ratings')}
        </p>
      )}
    </section>
  );
}

/**
 * Pick-then-submit stars. Each star is numbered, the ends are labelled
 * (1 = not useful, 5 = very useful), the stars are coloured by how good the
 * rating is, and nothing is saved until the visitor presses Submit, so a
 * mis-tap (or tapping the wrong end) is easy to spot and fix.
 */
function StarPicker({
  picked,
  onPick,
  saving,
  onSubmit,
}: {
  picked: number | null;
  onPick: (n: number) => void;
  saving: boolean;
  onSubmit: () => void;
}) {
  const tx = useT();
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? picked;
  const t = shown ? tone(shown) : null;

  // Arrow keys move the selection (and focus), like other radio groups.
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const forward = e.key === 'ArrowRight' || e.key === 'ArrowUp';
    const back = e.key === 'ArrowLeft' || e.key === 'ArrowDown';
    if (!forward && !back) return;
    e.preventDefault();
    const n = forward ? Math.min(5, (picked ?? 0) + 1) : Math.max(1, (picked ?? 2) - 1);
    onPick(n);
    e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')[n - 1]?.focus();
  };

  return (
    <div className="mt-2">
      <div className="mx-auto w-fit">
        <div
          role="radiogroup"
          aria-label={tx('Your rating, 1 (not useful) to 5 (very useful)')}
          className="flex items-end justify-center gap-1.5"
          onMouseLeave={() => setHover(null)}
          onKeyDown={onKeyDown}
        >
          {[1, 2, 3, 4, 5].map((n) => {
            const on = Boolean(shown && n <= shown);
            const isPicked = picked === n;
            return (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={isPicked}
                tabIndex={isPicked || (!picked && n === 1) ? 0 : -1}
                disabled={saving}
                onClick={() => onPick(n)}
                onMouseEnter={() => setHover(n)}
                aria-label={tx('{n} out of 5 – {value}', { n, value: LABELS[n] })}
                className={cn(
                  'flex flex-col items-center gap-0.5 rounded-lg px-1.5 pb-1 pt-1.5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-mh-gold-400 disabled:opacity-50',
                  isPicked ? 'bg-white/10 ring-1 ring-white/25' : 'hover:bg-white/5',
                )}
              >
                <Star size={26} className={cn('transition-colors', on && t ? t.star : 'text-mh-slate-600')} aria-hidden="true" />
                <span className={cn('text-[10px] font-bold tabular-nums', isPicked ? 'text-white' : 'text-mh-slate-500')}>{n}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-0.5 flex justify-between px-1 text-[10px] text-mh-slate-500" aria-hidden="true">
          <span>{tx('← Not useful')}</span>
          <span>{tx('Very useful →')}</span>
        </div>
      </div>

      {/* What the current star means, in words */}
      <p className={cn('mt-1.5 h-4 text-xs font-semibold', t ? t.text : 'text-mh-slate-500')} aria-live="polite">
        {shown ? tx('{shown} out of 5 – {value}', { shown, value: LABELS[shown] }) : tx('Tap a star, then submit')}
      </p>

      {picked && (
        <button
          type="button"
          onClick={onSubmit}
          disabled={saving}
          className={cn(
            'mt-2 inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold shadow-md transition-colors disabled:opacity-60',
            tone(picked).button,
          )}
        >
          {saving && <Loader2 size={12} className="animate-spin" />}
          {tx('Submit')}{' '}{picked}{tx('-star rating')}
        </button>
      )}
    </div>
  );
}

function RatingFeedbackForm({
  rating,
  onSkip,
  onSent,
  submit,
  signedIn,
}: {
  rating: number;
  onSkip: () => void;
  onSent: () => void;
  submit: (text: string, contact: string) => Promise<void>;
  signedIn: boolean;
}) {
  const tx = useT();
  const textId = useId();
  const contactId = useId();
  const [text, setText] = useState('');
  const [contact, setContact] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const humanCheck = useHumanCheck();

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!text.trim()) return;
    if (!humanCheck.verify()) {
      setError("That answer wasn't right — please solve the new question.");
      return;
    }
    setSending(true);
    try {
      await submit(text.trim(), contact.trim());
      onSent();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Couldn’t send your feedback — please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={send} className="mt-2 space-y-2 text-left">
      <label htmlFor={textId} className="sr-only">
        {tx('What would make the Field Guide 5 stars?')}
      </label>
      <textarea
        id={textId}
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={2000}
        placeholder={rating <= 2 ? tx('What went wrong, or what was missing?') : tx('A missing feature, a bug, wrong data…')}
        className="w-full rounded-lg border border-mh-slate-700 bg-mh-slate-950 p-2.5 text-xs text-white placeholder-mh-slate-500 focus:border-mh-gold-500 focus:outline-none focus:ring-1 focus:ring-mh-gold-500"
      />
      {!signedIn && (
        <>
          <label htmlFor={contactId} className="sr-only">
            {tx('Contact info (optional)')}
          </label>
          <input
            id={contactId}
            type="text"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder={tx('Contact (optional) — Discord or email if you’d like a reply')}
            className="w-full rounded-lg border border-mh-slate-700 bg-mh-slate-950 px-2.5 py-1.5 text-xs text-white placeholder-mh-slate-500 focus:border-mh-gold-500 focus:outline-none focus:ring-1 focus:ring-mh-gold-500"
          />
        </>
      )}
      {text.trim() && (
        <HumanCheck
          id="rating-human-check"
          question={humanCheck.challenge.question}
          value={humanCheck.answer}
          onChange={humanCheck.setAnswer}
          onRefresh={humanCheck.reset}
        />
      )}
      {error && <p className="text-[11px] text-red-300">{tx(error)}</p>}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] text-mh-slate-500">
          {signedIn ? tx('You’ll see our reply under Feedback → My Reports.') : tx('Goes straight to the site team.')}
        </span>
        <span className="flex shrink-0 gap-1.5">
          <button
            type="button"
            onClick={onSkip}
            className="rounded-lg px-3 py-1.5 text-xs font-semibold text-mh-slate-400 hover:bg-mh-slate-800 hover:text-white"
          >
            {tx('No thanks')}
          </button>
          <button
            type="submit"
            disabled={sending || !text.trim() || !humanCheck.answer.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-mh-gold-500 px-3 py-1.5 text-xs font-bold text-mh-slate-950 hover:bg-mh-gold-400 disabled:pointer-events-none disabled:opacity-50"
          >
            {sending && <Loader2 size={12} className="animate-spin" />}
            {tx('Send')}
          </button>
        </span>
      </div>
    </form>
  );
}
