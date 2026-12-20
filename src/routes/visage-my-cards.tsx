// My Cards: the hunter's own saved Visage cards. Browser-only, never
// pre-rendered, hidden from search engines (like Settings).
import MyVisageCardsPage from '../pages/investigation-notes/MyVisageCardsPage';
import { buildMeta } from '../seo/meta';

export function meta() {
  return buildMeta({ title: 'My Visage Cards', noindex: true });
}

export default function Route() {
  return (
    <div className="px-1 sm:px-6 pb-6 pt-2 sm:pt-3 lg:px-8 lg:pb-8 lg:pt-4 min-h-full">
      <MyVisageCardsPage />
    </div>
  );
}
