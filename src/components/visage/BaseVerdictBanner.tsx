// The base effect verdict as a banner (Check My Card and the Scan a card summary).
import { AlertTriangle, CheckCircle2, Info, Sparkles } from 'lucide-react';
import type { BaseVerdict } from '../../lib/visageBaseVerdict';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

export default function BaseVerdictBanner({ verdict, className }: { verdict: BaseVerdict; className?: string }) {
  const t = useT();
  return (
    <div className={cn('p-3 rounded-xl border flex items-start gap-3 transition-colors', verdict.style, className)}>
      {verdict.kind === 'must_keep' ? (
        <Sparkles size={18} className="text-amber-300 shrink-0 mt-0.5" />
      ) : verdict.kind === 'high' || verdict.kind === 'fixed' ? (
        <CheckCircle2 size={18} className="text-emerald-400 shrink-0 mt-0.5" />
      ) : verdict.kind === 'low' ? (
        <AlertTriangle size={18} className="text-amber-400 shrink-0 mt-0.5" />
      ) : (
        <Info size={18} className="text-blue-400 shrink-0 mt-0.5" />
      )}
      <div className="text-xs space-y-0.5">
        <p className="font-bold">{t(verdict.title)}</p>
        <p className="text-[11px] opacity-90 leading-relaxed">{t(verdict.body)}</p>
      </div>
    </div>
  );
}
