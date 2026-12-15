// ─────────────────────────────────────────────────────────────
// SpoilerIndicator — a small chip that says whether spoilers are being shown.
//  • Spoilers on and some shown: "Spoilers on · 5 unreleased shown" + Hide
//  • Spoilers off and some hidden: "5 spoilers hidden" + Show (or Log in to show)
//  • Nothing to show either way: renders nothing.
// Turning spoilers on/off saves the profile's "Show Spoilers" setting.
// ─────────────────────────────────────────────────────────────
import { useState } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { cn } from '../../lib/utils';
import LoginModal from '../auth/LoginModal';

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
  const user = useAuthStore((s) => s.user);
  const spoilersOn = useAuthStore((s) => Boolean(s.profile?.show_spoilers));
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const [saving, setSaving] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);

  const count = spoilersOn ? shown : hidden;
  if (count <= 0) return null;

  const toggle = async () => {
    if (!user) {
      setLoginOpen(true);
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ show_spoilers: !spoilersOn });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div
        className={cn(
          'inline-flex items-center gap-2 rounded-xl border px-2.5 py-1 text-[11px] font-semibold',
          spoilersOn
            ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
            : 'border-white/15 bg-black/40 text-mh-slate-300',
          className,
        )}
      >
        {spoilersOn ? <Eye size={13} className="text-amber-300" /> : <EyeOff size={13} className="text-mh-slate-400" />}
        <span>
          {spoilersOn ? (
            compact ? (
              <span className="font-bold">Showing spoilers</span>
            ) : (
              <>
                <span className="font-bold">Spoilers on</span>
                {' · '}
                {`${count} ${noun} shown`}
              </>
            )
          ) : compact ? (
            'Spoilers hidden'
          ) : (
            `${count} ${noun} hidden`
          )}
        </span>
        <button
          type="button"
          onClick={toggle}
          disabled={saving}
          className={cn(
            'flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold transition-colors disabled:opacity-50',
            spoilersOn
              ? 'bg-amber-500/25 text-amber-100 hover:bg-amber-500/40'
              : 'bg-mh-gold-500 text-slate-950 hover:bg-mh-gold-400',
          )}
          title={user ? 'Changes your "Show Spoilers" setting' : 'Spoilers are for logged-in hunters'}
        >
          {saving && <Loader2 size={10} className="animate-spin" />}
          {spoilersOn ? 'Hide' : user ? 'Show spoilers' : 'Log in to show'}
        </button>
      </div>
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </>
  );
}
