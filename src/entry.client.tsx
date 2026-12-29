// Browser entry: the same as React Router's default, except that a page in
// Chinese or Japanese first downloads its dictionary, so the first render
// in the browser matches the pre-rendered page.
import { startTransition, StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { HydratedRouter } from 'react-router/dom';
import { currentBrowserLocale } from './i18n/locales';
import { loadMessages } from './i18n/translate';

loadMessages(currentBrowserLocale()).finally(() => {
  startTransition(() => {
    hydrateRoot(
      document,
      <StrictMode>
        <HydratedRouter />
      </StrictMode>,
    );
  });
});
