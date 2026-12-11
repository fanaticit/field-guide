// ─────────────────────────────────────────────────────────────
// SiteRating — "Rate the Field Guide" stars in the site footer.
// One rating per visitor (changeable later). A rating under 5 stars asks
// "What would make it 5 stars?" and sends the answer through the normal
// feedback system (site_feedback), so it shows up in Admin → Feedback and
// signed-in users see the reply under My Reports.
// The average only shows once there are enough ratings (MIN_PUBLIC_RATINGS).
// ─────────────────────────────────────────────────────────────
import { useEffect, useId, useState } from 'react';
import { useLocation } from 'react-router';
import { CheckCircle2, Loader2, Star } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';
import { getLocalRating, useRateSite, useSiteRatingSummary } from '../../hooks/useSiteRating';
import { submitFeedback } from '../../hooks/useAdminFeedback';
import { isRatingPublic } from '../../lib/siteRating';
import HumanCheck, { useHumanCheck } from '../auth/HumanCheck';
import { cn } from '../../lib/utils';

const FEEDBACK_SENT_KEY = 'fg_site_rating_feedback';
const LABELS = ['', 'Poor', 'Needs work', 'OK', 'Good', 'Excellent'];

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
  const { pathname } = useLocation();
  const { user, profile } = useAuthStore();
  const defaultGame = useUIStore((s) => s.defaultGame);

  // Browser storage is read after mount (the footer is pre-rendered).
  const [rating, setRating] = useState<number | null>(null);
  const [stage, setStage] = useState<Stage>('ask');
  const [hover, setHover] = useState<number | null>(null);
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

  const shown = hover ?? (stage === 'ask' ? null : rating);

  return (
    <section
      aria-label="Rate the Field Guide"
      className="w-full max-w-md rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-center"
    >
      {stage === 'done' || stage === 'sent' ? (
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-mh-slate-400" aria-live="polite">
          <CheckCircle2 size={14} className="text-emerald-400" aria-hidden="true" />
          <span>
            {stage === 'sent'
              ? 'Thanks — your feedback has been sent to the site team.'
              : rating === 5
                ? 'Thanks for rating the Field Guide 5 stars!'
                : `You rated the Field Guide ${rating}/5.`}
          </span>
          <button
            type="button"
            onClick={() => setStage('ask')}
            className="font-semibold text-mh-gold-400 underline-offset-2 hover:underline"
          >
            Change rating
          </button>
        </div>
      ) : (
        <>
          <p className="text-xs font-semibold text-mh-slate-300">
            {stage === 'feedback' ? `You rated it ${rating}/5. What would make it 5 stars?` : 'How useful is the Field Guide?'}
          </p>
          {stage === 'ask' && (
            <div className="mt-1.5 flex items-center justify-center gap-1" onMouseLeave={() => setHover(null)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={rate.isPending}
                  onClick={() => choose(n)}
                  onMouseEnter={() => setHover(n)}
                  onFocus={() => setHover(n)}
                  onBlur={() => setHover(null)}
                  aria-label={`Rate ${n} out of 5 (${LABELS[n]})`}
                  className="rounded p-0.5 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-1 focus-visible:ring-mh-gold-400 disabled:opacity-50"
                >
                  <Star
                    size={22}
                    className={cn(shown && n <= shown ? 'fill-mh-gold-400 text-mh-gold-400' : 'text-mh-slate-600')}
                  />
                </button>
              ))}
              <span className="ml-1 w-20 text-left text-[11px] text-mh-slate-500">
                {rate.isPending ? <Loader2 size={13} className="animate-spin" /> : hover ? LABELS[hover] : ''}
              </span>
            </div>
          )}
          {rate.isError && <p className="mt-1 text-[11px] text-red-300">Couldn’t save your rating — please try again.</p>}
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
          <span className="text-mh-gold-400">★</span> {summary.value.toFixed(1)} out of 5 from {summary.count.toLocaleString('en-GB')} hunter ratings
        </p>
      )}
    </section>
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
        What would make the Field Guide 5 stars?
      </label>
      <textarea
        id={textId}
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={2000}
        placeholder={rating <= 2 ? 'What went wrong, or what was missing?' : 'A missing feature, a bug, wrong data…'}
        className="w-full rounded-lg border border-mh-slate-700 bg-mh-slate-950 p-2.5 text-xs text-white placeholder-mh-slate-500 focus:border-mh-gold-500 focus:outline-none focus:ring-1 focus:ring-mh-gold-500"
      />
      {!signedIn && (
        <>
          <label htmlFor={contactId} className="sr-only">
            Contact info (optional)
          </label>
          <input
            id={contactId}
            type="text"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="Contact (optional) — Discord or email if you’d like a reply"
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
      {error && <p className="text-[11px] text-red-300">{error}</p>}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] text-mh-slate-500">
          {signedIn ? 'You’ll see our reply under Feedback → My Reports.' : 'Goes straight to the site team.'}
        </span>
        <span className="flex shrink-0 gap-1.5">
          <button
            type="button"
            onClick={onSkip}
            className="rounded-lg px-3 py-1.5 text-xs font-semibold text-mh-slate-400 hover:bg-mh-slate-800 hover:text-white"
          >
            No thanks
          </button>
          <button
            type="submit"
            disabled={sending || !text.trim() || !humanCheck.answer.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-mh-gold-500 px-3 py-1.5 text-xs font-bold text-mh-slate-950 hover:bg-mh-gold-400 disabled:pointer-events-none disabled:opacity-50"
          >
            {sending && <Loader2 size={12} className="animate-spin" />}
            Send
          </button>
        </span>
      </div>
    </form>
  );
}
