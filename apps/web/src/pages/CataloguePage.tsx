import { CategorySummary, DeploymentModel, ProductCatalogueResponse } from '@softmart/contracts';
import { Filter, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { ProductCard } from '../components/marketplace/ProductCard';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { StatusBanner } from '../components/ui/StatusBanner';
import { apiRequest } from '../lib/api-client';

export function CataloguePage() {
  const { slug: routeCategorySlug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialSearch = searchParams.get('search') ?? '';
  const initialCategory = routeCategorySlug ?? searchParams.get('category') ?? '';

  const [search, setSearch] = useState(initialSearch);
  const [categorySlug, setCategorySlug] = useState(initialCategory);
  const [deploymentModel, setDeploymentModel] = useState<DeploymentModel | ''>('');
  const [gstOnly, setGstOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'averageRating' | 'createdAt' | 'name'>('averageRating');
  const [page, setPage] = useState(1);

  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [data, setData] = useState<ProductCatalogueResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (routeCategorySlug !== undefined) {
      setCategorySlug(routeCategorySlug);
      setPage(1);
    }
  }, [routeCategorySlug]);

  useEffect(() => {
    apiRequest<CategorySummary[]>('/categories')
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);

    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', '9');
    params.set('sortBy', sortBy);
    params.set('sortOrder', sortBy === 'name' ? 'asc' : 'desc');
    if (search.trim()) params.set('search', search.trim());
    if (categorySlug) params.set('categorySlug', categorySlug);
    if (deploymentModel) params.set('deploymentModel', deploymentModel);
    if (gstOnly) params.set('gstCompliant', 'true');

    apiRequest<ProductCatalogueResponse>(`/products?${params.toString()}`)
      .then((res) => {
        if (active) {
          setData(res);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load catalogue.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, search, categorySlug, deploymentModel, gstOnly, sortBy]);

  const activeCategory = categories.find((c) => c.slug === categorySlug);

  function resetFilters() {
    setSearch('');
    setCategorySlug('');
    setDeploymentModel('');
    setGstOnly(false);
    setSortBy('averageRating');
    setPage(1);
    setSearchParams({});
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <Badge tone="brand">
            {activeCategory ? activeCategory.name : 'All Manufacturing Verticals'}
          </Badge>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            {activeCategory ? `${activeCategory.name} Software` : 'Manufacturing SaaS Catalogue'}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            {activeCategory
              ? activeCategory.description
              : 'Compare verified ERP, inventory, HR/payroll, CRM, QMS, analytics, and AI tools built for Indian factories.'}
          </p>
        </div>
        {data && (
          <p className="text-sm font-medium text-slate-600">
            {data.meta.totalItems} product{data.meta.totalItems === 1 ? '' : 's'} found
          </p>
        )}
      </div>

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-5">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by software, BOM, GST, OEE..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>

          <select
            value={categorySlug}
            onChange={(e) => {
              setCategorySlug(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.slug} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={deploymentModel}
            onChange={(e) => {
              setDeploymentModel(e.target.value as DeploymentModel | '');
              setPage(1);
            }}
            aria-label="Filter by deployment model"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Deployments</option>
            <option value="CLOUD">Cloud SaaS</option>
            <option value="HYBRID">Hybrid (Cloud + Edge)</option>
            <option value="ON_PREMISE">On-Premise</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as 'averageRating' | 'createdAt' | 'name');
              setPage(1);
            }}
            aria-label="Sort products"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="averageRating">Highest Rated</option>
            <option value="createdAt">Newest Listed</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={gstOnly}
              onChange={(e) => {
                setGstOnly(e.target.checked);
                setPage(1);
              }}
              className="rounded border-slate-300 text-brand-600"
            />
            GST e-Invoice / Indian Statutory Ready Only
          </label>

          <Button variant="ghost" size="sm" onClick={resetFilters}>
            <Filter className="h-3.5 w-3.5" />
            Reset Filters
          </Button>
        </div>
      </Card>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((idx) => (
            <Card key={idx} className="h-72 animate-pulse bg-slate-100" />
          ))}
        </div>
      ) : error ? (
        <StatusBanner
          status="error"
          title="Could not load product catalogue"
          description={`${error}. Ensure PostgreSQL is running and seeded (pnpm db:up && pnpm db:migrate:deploy && pnpm db:seed).`}
        />
      ) : !data || data.items.length === 0 ? (
        <Card className="space-y-3 py-12 text-center">
          <p className="text-base font-semibold text-slate-900">
            No manufacturing software matched your filters
          </p>
          <p className="text-sm text-slate-600">
            Try clearing search terms or broadening your deployment model filter.
          </p>
          <div>
            <Button variant="outline" size="sm" onClick={resetFilters}>
              Clear All Filters
            </Button>
          </div>
        </Card>
      ) : (
        <>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {data.items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {data.meta.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <span className="text-sm text-slate-600">
                Page {data.meta.page} of {data.meta.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= data.meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
