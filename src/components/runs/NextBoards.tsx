// ─────────────────────────────────────────────────────────────
// NextBoards — what comes next on a mode, so hunters can prepare. It is a
// spoiler: hunters who turned spoilers on can open it, and everyone else gets a
// link to that setting. Nothing is named until it is opened.
// ─────────────────────────────────────────────────────────────
import { Link } from '../../i18n/router';
import { AlertTriangle, ChevronDown, EyeOff } from 'lucide-react';
import type { RunAdventurer } from '../../hooks/useRuns';
import { useAuthStore } from '../../store/authStore';
import { MODES, weekLabel, type RunBoard } from '../../lib/runs';
import { AdventurerIcon, MonsterName } from './parts';
import { useT } from '../../i18n/useT';

export default function NextBoards({ boards, adventurers }: { boards: RunBoard[]; adventurers: Map<string, RunAdventurer> }) {
  const t = useT();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  // Until a signed-in hunter's profile arrives, their choice isn't known
  if (!boards.length || (user && !profile)) return null;
  if (!user || !profile?.show_spoilers) {
    return (
      <p className="mho-panel flex items-center gap-3 p-3 text-sm text-mh-slate-300 sm:px-4">
        <EyeOff size={18} className="shrink-0 text-mh-slate-400" />
        <span>
          {t('What’s coming next is hidden because it’s a spoiler. To see it,')}{' '}
          <Link to="/settings" className="font-semibold text-[var(--theme-accent)] hover:underline">
            {user ? t('turn on Show Spoilers in your profile') : t('sign in and turn on Show Spoilers in your profile')}
          </Link>
          .
        </span>
      </p>
    );
  }
  const mode = MODES[boards[0].mode];
  const typeOf = (b: RunBoard) => (b.mode === 'event' ? b.title : mode.variants.length > 1 ? mode.variants.find((v) => v.id === b.variant)?.label : null);

  return (
    <details className="mho-panel group">
      <summary className="flex cursor-pointer list-none items-center gap-3 p-3 text-sm hover:bg-white/5 sm:px-4 [&::-webkit-details-marker]:hidden">
        <AlertTriangle size={18} className="shrink-0 text-amber-300" />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-amber-300">{t('Spoiler warning')}</span>
          <span className="text-mh-slate-200">{mode.period === 'week' ? t('Next week') : t('Coming next')}, {t(weekLabel(boards[0]))}</span>
        </span>
        <span className="text-xs font-semibold text-mh-slate-300">
          <span className="group-open:hidden">{t('Show')}</span>
          <span className="hidden group-open:inline">{t('Hide')}</span>
        </span>
        <ChevronDown size={18} className="shrink-0 text-mh-slate-300 transition-transform group-open:rotate-180" />
      </summary>
      <div className="flex flex-col gap-4 border-t border-white/10 p-3 sm:p-4">
        <ul className="grid gap-4 md:grid-cols-2">
          {boards.map((b) => (
            <li key={b.id} className="flex flex-col gap-2.5">
              {typeOf(b) && <h3 className="text-xs font-semibold text-mh-slate-300">{t(typeOf(b))}</h3>}
              <MonsterName monster={b.monster} />
              <MonsterName monster={b.monster_2} />
              {b.adventurer_ids.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-mh-slate-200">
                  <span className="text-mh-slate-400">{b.mode === 'radiant' ? t('Bonus coins') : t('Play as')}</span>
                  {b.adventurer_ids.map((id) => (
                    <span key={id} className="inline-flex items-center gap-1.5">
                      <AdventurerIcon adventurer={adventurers.get(id)} size={24} /> {t(adventurers.get(id)?.name)}
                    </span>
                  ))}
                </div>
              )}
              {b.note && <p className="text-xs text-mh-slate-300">{t(b.note)}</p>}
            </li>
          ))}
        </ul>
        <p className="text-xs text-mh-slate-400">{t(boards[0].mode === 'event' ? 'The dates could still change.' : 'This comes from the game’s files, so it could still change.')}</p>
      </div>
    </details>
  );
}
