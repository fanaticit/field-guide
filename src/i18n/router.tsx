// ─────────────────────────────────────────────────────────────
// router.tsx — React Router, language-aware.
//
// The app imports router things from here instead of 'react-router'.
// Everything is passed straight through, except:
//   • Link, NavLink, Navigate and useNavigate put absolute paths in
//     the current language: <Link to="/monsters/"> on a Japanese page
//     goes to /ja/monsters/.
//   • useLocation returns the path WITHOUT the language prefix, so
//     code like pathname.startsWith('/gallery') works in every language.
//     (useRealLocation gives the address as it is.)
// ─────────────────────────────────────────────────────────────
import { forwardRef, useCallback } from 'react';
import {
  Link as RouterLink,
  NavLink as RouterNavLink,
  Navigate as RouterNavigate,
  useLocation as useRouterLocation,
  useNavigate as useRouterNavigate,
  type LinkProps,
  type NavLinkProps,
  type NavigateFunction,
  type NavigateOptions,
  type NavigateProps,
  type To,
} from 'react-router';
import { localeFromPath, stripLocale, withLocale, type Locale } from './locales';

export * from 'react-router';

/** Puts a Link/navigate target in a language (only absolute paths change). */
export function localizeTo(to: To, locale: Locale): To {
  if (locale === 'en' && typeof to === 'string' && localeFromPath(to) === 'en') return to;
  if (typeof to === 'string') return to.startsWith('/') ? withLocale(to, locale) : to;
  if (to && typeof to === 'object' && typeof to.pathname === 'string' && to.pathname.startsWith('/')) {
    return { ...to, pathname: withLocale(to.pathname, locale) };
  }
  return to;
}

function useCurrentLocale(): Locale {
  return localeFromPath(useRouterLocation().pathname);
}

/** The address as it is, including any language prefix. */
export const useRealLocation = useRouterLocation;

/** The current location, with the language prefix taken off the pathname. */
export function useLocation(): ReturnType<typeof useRouterLocation> {
  const location = useRouterLocation();
  const pathname = stripLocale(location.pathname);
  return pathname === location.pathname ? location : { ...location, pathname };
}

export const Link = forwardRef<HTMLAnchorElement, LinkProps & { keepLocale?: boolean }>(function Link(
  { to, keepLocale = true, ...rest },
  ref,
) {
  const locale = useCurrentLocale();
  return <RouterLink ref={ref} to={keepLocale ? localizeTo(to, locale) : to} {...rest} />;
});

export const NavLink = forwardRef<HTMLAnchorElement, NavLinkProps>(function NavLink({ to, ...rest }, ref) {
  const locale = useCurrentLocale();
  return <RouterNavLink ref={ref} to={localizeTo(to, locale)} {...rest} />;
});

export function Navigate({ to, ...rest }: NavigateProps) {
  const locale = useCurrentLocale();
  return <RouterNavigate to={localizeTo(to, locale)} {...rest} />;
}

export function useNavigate(): NavigateFunction {
  const navigate = useRouterNavigate();
  const locale = useCurrentLocale();
  return useCallback(
    ((to: To | number, options?: NavigateOptions) => {
      if (typeof to === 'number') return navigate(to);
      return navigate(localizeTo(to, locale), options);
    }) as NavigateFunction,
    [navigate, locale],
  );
}
