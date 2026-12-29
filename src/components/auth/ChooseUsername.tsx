// ─────────────────────────────────────────────────────────────
// ChooseUsername — the last step of registering with Google. Google sign-in
// skips the registration form, so new hunters choose their username here, once.
// Hunters who registered earlier are not asked.
// ─────────────────────────────────────────────────────────────
import { useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import UsernameForm from '../profile/UsernameForm';
import { useT } from '../../i18n/useT';

const NEW_ACCOUNT_MS = 24 * 60 * 60 * 1000;
const doneKey = (userId: string) => `fg-username-chosen-${userId}`;

function wasAsked(userId: string): boolean {
  try {
    return localStorage.getItem(doneKey(userId)) === '1';
  } catch {
    return true; // storage blocked: don't ask on every page load
  }
}

export default function ChooseUsername() {
  const t = useT();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const [closedFor, setClosedFor] = useState<string | null>(null);

  if (!user || !profile || closedFor === user.id) return null;
  const isNewGoogleAccount =
    user.app_metadata?.provider === 'google' && Date.now() - Date.parse(user.created_at) < NEW_ACCOUNT_MS;
  if (!isNewGoogleAccount || wasAsked(user.id)) return null;

  const close = () => {
    try {
      localStorage.setItem(doneKey(user.id), '1');
    } catch {
      /* storage blocked */
    }
    setClosedFor(user.id);
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="choose-username-title"
        className="flex w-full max-w-sm flex-col gap-4 rounded-2xl border border-mh-slate-700 bg-mh-slate-900 p-7 shadow-2xl"
      >
        <div>
          <h2 id="choose-username-title" className="font-display text-xl font-bold text-mh-slate-100">
            {t('Choose your username')}
          </h2>
          <p className="mt-1 text-sm text-mh-slate-400">
            {t('Other hunters see it on the builds and sets you share. You can change it later.')}
          </p>
        </div>
        <UsernameForm cancelLabel={t('Keep “{username}”', { username: profile.username })} onSaved={close} onCancel={close} />
      </div>
    </div>
  );
}
