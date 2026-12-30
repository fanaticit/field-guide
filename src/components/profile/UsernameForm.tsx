// A one-field form that changes the signed-in hunter's username.
import { useId, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { useChangeUsername } from '../../hooks/useChangeUsername';
import { USERNAME_HINT, USERNAME_MAX } from '../../lib/username';
import { useT } from '../../i18n/useT';

interface UsernameFormProps {
  initial?: string;
  cancelLabel: string;
  onSaved: () => void;
  onCancel: () => void;
}

export default function UsernameForm({ initial = '', cancelLabel, onSaved, onCancel }: UsernameFormProps) {
  const t = useT();
  const id = useId();
  const changeUsername = useChangeUsername();
  const [name, setName] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const problem = await changeUsername(name);
    setSaving(false);
    setError(problem);
    if (!problem) onSaved();
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-2">
      <label htmlFor={id} className="text-xs font-semibold text-mh-slate-300">
        {t('Username')}
      </label>
      <input
        id={id}
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={USERNAME_MAX}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        autoFocus
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-help`}
        className="w-full rounded-lg border border-mh-slate-700 bg-mh-slate-800 px-3 py-2.5 text-sm text-mh-slate-100 outline-none transition-colors focus:border-mh-gold-500/60 focus:ring-1 focus:ring-mh-gold-500/30"
      />
      <p id={`${id}-help`} role={error ? 'alert' : undefined} className={`text-xs ${error ? 'text-red-400' : 'text-mh-slate-400'}`}>
        {t(error ?? USERNAME_HINT)}
      </p>
      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-mh-gold-500 px-4 py-2 text-xs font-bold text-mh-slate-950 transition-colors hover:bg-mh-gold-400 disabled:opacity-50"
        >
          {saving && <Loader2 size={14} className="animate-spin" />}
          {t('Save username')}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="max-w-full truncate rounded-lg border border-mh-slate-700 bg-mh-slate-800 px-3.5 py-2 text-xs font-semibold text-mh-slate-300 transition-colors hover:bg-mh-slate-700 disabled:opacity-50"
        >
          {t(cancelLabel)}
        </button>
      </div>
    </form>
  );
}
