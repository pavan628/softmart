import { GitCompareArrows, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCompare } from '../../features/compare/CompareContext';
import { Button } from '../ui/Button';

export function CompareBar() {
  const { slugs, clearCompare } = useCompare();

  if (slugs.length === 0) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-sm">
          <GitCompareArrows className="h-4 w-4 text-brand-400" />
          <span>
            <strong>{slugs.length}</strong> of 4 products selected for comparison
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="text-slate-300 hover:bg-slate-800 hover:text-white"
            onClick={clearCompare}
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </Button>
          <Link to={`/compare?slugs=${encodeURIComponent(slugs.join(','))}`}>
            <Button size="sm">Compare Now</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
