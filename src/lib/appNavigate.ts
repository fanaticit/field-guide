// Lets non-React code (e.g. the auth store) navigate using the router.
// The root component registers React Router's navigate function here
// (the language-aware one, so paths stay in the page's language).
import { currentBrowserLocale, withLocale } from '../i18n/locales';

type NavigateFn = (to: string, options?: { replace?: boolean }) => void;

let navigateFn: NavigateFn | null = null;

export function setAppNavigate(fn: NavigateFn | null) {
  navigateFn = fn;
}

export function appNavigate(to: string, options?: { replace?: boolean }) {
  if (navigateFn) navigateFn(to, options);
  else if (typeof window !== 'undefined') window.location.assign(withLocale(to, currentBrowserLocale()));
}
