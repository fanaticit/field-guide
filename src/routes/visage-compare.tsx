// Compare Cards: the visitor's own compare list (kept in their browser).
// Browser-only, never pre-rendered, hidden from search engines.
import VisageComparePage from '../pages/investigation-notes/VisageComparePage';
import { buildMeta } from '../seo/meta';

export function meta() {
  return buildMeta({ title: 'Compare Visage Cards', noindex: true });
}

export default function Route() {
  return (
    <div className="px-1 sm:px-6 pb-6 pt-2 sm:pt-3 lg:px-8 lg:pb-8 lg:pt-4 min-h-full">
      <VisageComparePage />
    </div>
  );
}
