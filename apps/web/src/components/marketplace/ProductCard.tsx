import { ProductCardItem } from '@softmart/contracts';
import { Check, CheckCircle2, GitCompareArrows, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCompare } from '../../features/compare/CompareContext';
import { formatBillingCycle, formatInr } from '../../lib/format';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

export function ProductCard({ product }: { product: ProductCardItem }) {
  const { isComparing, toggleCompare, slugs } = useCompare();
  const comparing = isComparing(product.slug);
  const compareFull = !comparing && slugs.length >= 4;

  return (
    <Card className="flex h-full flex-col justify-between transition-shadow hover:shadow-md">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone="brand">{product.category.name}</Badge>
          <div className="flex items-center gap-1.5">
            {product.gstCompliant && <Badge tone="success">GST Ready</Badge>}
            <Badge tone="neutral">{product.deploymentModel}</Badge>
          </div>
        </div>

        <div>
          <Link
            to={`/products/${product.slug}`}
            className="text-lg font-bold text-slate-900 hover:text-brand-600"
          >
            {product.name}
          </Link>
          <p className="mt-0.5 text-xs text-slate-500">
            by{' '}
            <Link
              to={`/vendors/${product.vendor.slug}`}
              className="font-medium text-slate-700 hover:text-brand-600 hover:underline"
            >
              {product.vendor.displayName}
            </Link>
            {product.vendor.headquartersCity ? ` · ${product.vendor.headquartersCity}` : ''}
          </p>
        </div>

        <p className="text-sm text-slate-600">{product.tagline}</p>

        {product.highlights.length > 0 && (
          <ul className="space-y-1.5 pt-1">
            {product.highlights.map((item) => (
              <li key={item} className="flex items-start gap-2 text-xs text-slate-700">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] uppercase tracking-wide text-slate-500">Starting at</span>
            <p className="text-base font-bold text-slate-900">
              {formatInr(product.startingPriceInr)}
              <span className="text-xs font-normal text-slate-500">
                {formatBillingCycle(product.startingBillingCycle)}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-1 text-xs font-semibold text-slate-800">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            <span>{product.averageRating.toFixed(1)}</span>
            <span className="font-normal text-slate-500">({product.reviewCount})</span>
          </div>
        </div>

        <div className="flex gap-2">
          <Link to={`/products/${product.slug}`} className="flex-1">
            <Button className="w-full" size="sm">
              View Details
            </Button>
          </Link>
          <Button
            variant={comparing ? 'secondary' : 'outline'}
            size="sm"
            disabled={compareFull}
            onClick={() => toggleCompare(product.slug)}
            title={compareFull ? 'Maximum 4 products can be compared' : 'Toggle product comparison'}
          >
            {comparing ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Added
              </>
            ) : (
              <>
                <GitCompareArrows className="h-3.5 w-3.5" />
                Compare
              </>
            )}
          </Button>
        </div>
      </div>
    </Card>
  );
}
