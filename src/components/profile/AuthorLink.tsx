// ─────────────────────────────────────────────────────────────
// AuthorLink — a hunter's username that opens their profile (/profile/<user id>).
// ─────────────────────────────────────────────────────────────
import type { MouseEvent, KeyboardEvent } from 'react';
import { Link, useNavigate } from '../../i18n/router';
import { profilePath } from '../../lib/hunterId';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

interface AuthorLinkProps {
  userId?: string | null;
  name: string;
  className?: string;
  /** Set when the name sits inside a card that is itself a link: HTML doesn't allow a link in a link. */
  insideLink?: boolean;
}

export default function AuthorLink({ userId, name, className, insideLink = false }: AuthorLinkProps) {
  const t = useT();
  const navigate = useNavigate();
  if (!userId) return <span className={className}>{t(name)}</span>;

  const to = profilePath(userId);
  const shared = {
    title: `View ${name}’s profile`,
    'data-author': userId,
    className: cn('cursor-pointer underline-offset-2 hover:text-mh-gold-400 hover:underline focus-visible:underline', className),
  };

  if (!insideLink) {
    return (
      <Link to={to} {...shared} onClick={(e) => e.stopPropagation()}>
        {t(name)}
      </Link>
    );
  }

  const open = (e: MouseEvent | KeyboardEvent, newTab: boolean) => {
    // Keep the click from also opening the card around the name
    e.preventDefault();
    e.stopPropagation();
    if (newTab) window.open(to, '_blank', 'noopener');
    else navigate(to);
  };
  return (
    <span
      role="link"
      tabIndex={0}
      {...shared}
      onClick={(e) => open(e, e.ctrlKey || e.metaKey || e.shiftKey)}
      onAuxClick={(e) => {
        if (e.button === 1) open(e, true);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') open(e, false);
      }}
    >
      {t(name)}
    </span>
  );
}
