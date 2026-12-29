// A short note, in the page's language, on pages that are only in English
// (the Privacy Policy and Terms of Service: legal text is not machine-translated).
import { Languages } from 'lucide-react';
import { useLocale, useT } from '../../i18n/useT';

export default function EnglishOnlyNotice() {
  const locale = useLocale();
  const t = useT();
  if (locale === 'en') return null;
  return (
    <p className="mb-6 flex items-start gap-2 rounded-lg border border-mh-gold-500/30 bg-mh-gold-500/5 px-3 py-2 text-sm text-mh-slate-200" data-testid="english-only-notice">
      <Languages size={16} className="mt-0.5 shrink-0 text-mh-gold-400" aria-hidden="true" />
      {t('This page is only available in English. The English text below is the version that applies.')}
    </p>
  );
}
