import { ProductDetailItem } from '@softmart/contracts';
import { CheckCircle2, Star, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { StatusBanner } from '../components/ui/StatusBanner';
import { useCompare } from '../features/compare/CompareContext';
import { apiRequest } from '../lib/api-client';
import { formatBillingCycle, formatInr } from '../lib/format';

export function ComparePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { slugs: contextSlugs, removeCompare, clearCompare } = useCompare();

  const querySlugs = (searchParams.get('slugs') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const effectiveSlugs = querySlugs.length > 0 ? querySlugs : contextSlugs;

  const [products, setProducts] = useState<ProductDetailItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (effectiveSlugs.length === 0) {
      setProducts([]);
      return;
    }

    let active = true;
    setLoading(true);
    apiRequest<ProductDetailItem[]>(
      `/products/compare?slugs=${encodeURIComponent(effectiveSlugs.join(','))}`,
    )
      .then((res) => {
        if (active) {
          setProducts(res);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to compare products.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [effectiveSlugs.join(',')]);

  function handleRemove(slug: string) {
    removeCompare(slug);
    const remaining = effectiveSlugs.filter((s) => s !== slug);
    if (remaining.length > 0) {
      setSearchParams({ slugs: remaining.join(',') });
    } else {
      setSearchParams({});
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <Badge tone="brand">Side-by-Side Evaluation</Badge>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">Product Comparison Matrix</h1>
          <p className="mt-1 text-sm text-slate-600">
            Evaluate up to 4 Indian manufacturing SaaS products across deployment, GST readiness,
            pricing, and shop-floor capabilities.
          </p>
        </div>

        <div className="flex gap-2">
          <Link to="/catalogue">
            <Button variant="outline" size="sm">
              Add More Products
            </Button>
          </Link>
          {products.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                clearCompare();
                setSearchParams({});
              }}
            >
              Clear All
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <Card className="h-64 animate-pulse bg-slate-100" />
      ) : error ? (
        <StatusBanner status="error" title="Comparison failed" description={error} />
      ) : products.length === 0 ? (
        <Card className="space-y-3 py-12 text-center">
          <p className="text-base font-semibold text-slate-900">
            No products selected for comparison
          </p>
          <p className="text-sm text-slate-600">
            Click &ldquo;Compare&rdquo; on any product card in the catalogue to compare features and
            INR pricing side-by-side.
          </p>
          <div>
            <Link to="/catalogue">
              <Button size="sm">Browse Catalogue</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="w-48 px-4 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Criteria
                </th>
                {products.map((product) => (
                  <th key={product.id} className="min-w-[220px] px-4 py-4 align-top">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          to={`/products/${product.slug}`}
                          className="text-base font-bold text-slate-900 hover:text-brand-600"
                        >
                          {product.name}
                        </Link>
                        <p className="text-xs font-normal text-slate-500">
                          by {product.vendor.displayName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemove(product.slug)}
                        className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                        aria-label={`Remove ${product.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr>
                <td className="px-4 py-3 font-medium text-slate-600">Category</td>
                {products.map((p) => (
                  <td key={p.id} className="px-4 py-3">
                    <Badge tone="brand">{p.category.name}</Badge>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-slate-600">Starting Price</td>
                {products.map((p) => (
                  <td key={p.id} className="px-4 py-3 font-bold text-slate-900">
                    {formatInr(p.startingPriceInr)}
                    <span className="text-xs font-normal text-slate-500">
                      {formatBillingCycle(p.startingBillingCycle)}
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-slate-600">Deployment Model</td>
                {products.map((p) => (
                  <td key={p.id} className="px-4 py-3 text-slate-700">
                    {p.deploymentModel}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-slate-600">GST Compliance</td>
                {products.map((p) => (
                  <td key={p.id} className="px-4 py-3">
                    <Badge tone={p.gstCompliant ? 'success' : 'neutral'}>
                      {p.gstCompliant ? 'GST Ready' : 'Standard'}
                    </Badge>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-slate-600">Target Segment</td>
                {products.map((p) => (
                  <td key={p.id} className="px-4 py-3 text-slate-700">
                    {p.targetSegment}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-slate-600">Rating</td>
                {products.map((p) => (
                  <td key={p.id} className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                      {p.averageRating.toFixed(1)} ({p.reviewCount})
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3 align-top font-medium text-slate-600">Key Features</td>
                {products.map((p) => (
                  <td key={p.id} className="px-4 py-3 align-top">
                    <ul className="space-y-1.5">
                      {p.features.map((f) => (
                        <li key={f.id} className="flex items-start gap-1.5 text-xs text-slate-700">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          <span>{f.title}</span>
                        </li>
                      ))}
                    </ul>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-4 font-medium text-slate-600">Action</td>
                {products.map((p) => (
                  <td key={p.id} className="px-4 py-4">
                    <Link to={`/products/${p.slug}`}>
                      <Button size="sm" className="w-full">
                        View &amp; Request Demo
                      </Button>
                    </Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
