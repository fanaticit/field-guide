// ─────────────────────────────────────────────────────────────
// SpoilerIndicator — a small status pill that says whether spoilers are on
// or off, with a link to Profile & Settings to change the preference
// (matching the Monster page's spoiler indicator — no one-click toggle).
//  • Nothing to show either way: renders nothing.
// ─────────────────────────────────────────────────────────────
import { Link } from '../../i18n/router';
import { Eye, EyeOff } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';
import { msg } from '../../i18n/translate';

interface Props {
  /** Spoiler items currently shown (used when spoilers are on). */
  shown: number;
  /** Spoiler items that exist but are hidden (used when spoilers are off). */
  hidden: number;
  /** What the items are, e.g. "unreleased items", "unreleased insights". */
  noun?: string;
  className?: string;
  compact?: boolean;
}

export default function SpoilerIndicator({ shown, hidden, noun = 'unreleased items', className, compact }: Props) {
  const t = useT();
  const user = useAuthStore((s) => s.user);
  const spoilersOn = useAuthStore((s) => Boolean(s.profile?.show_spoilers));

  const count = spoilersOn ? shown : hidden;
  if (count <= 0) return null;

  return (
    <span
      className={cn(
        'inline-flex flex-wrap items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold',
        spoilersOn
          ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
          : 'border-mh-slate-700 bg-mh-slate-900 text-mh-slate-400',
        className,
      )}
      title={
        spoilersOn
          ? t('Showing {count} {noun}. Change this in your Profile & Settings.', { count, noun })
          : t('{count} {noun} hidden. Change this in your Profile & Settings.', { count, noun })
      }
    >
      {spoilersOn ? <Eye size={11} /> : <EyeOff size={11} />}
      <span>
        {compact
          ? t('Spoilers {value}', { value: spoilersOn ? 'on' : msg('off') })
          : spoilersOn
            ? t('Spoilers on · {count} {noun} shown', { count, noun })
            : t('Spoilers off · {count} {noun} hidden', { count, noun })}
      </span>
      <Link
        to="/settings"
        className="ml-1 text-sky-300 underline decoration-dotted underline-offset-2 hover:text-white"
      >
        {user ? t('Change in profile') : t('Sign in to change')}
      </Link>
    </span>
  );
}
