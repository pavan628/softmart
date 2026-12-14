import {
  CategorySummary,
  DEFAULT_COMMISSION_RATE_BPS,
  ProductCatalogueResponse,
} from '@softmart/contracts';
import {
  ArrowRight,
  BarChart3,
  Boxes,
  BrainCircuit,
  Briefcase,
  CheckCircle2,
  Cpu,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ProductCard } from '../components/marketplace/ProductCard';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { StatusBanner } from '../components/ui/StatusBanner';
import { useSystemHealth } from '../features/health/useSystemHealth';
import { apiRequest } from '../lib/api-client';

const CATEGORY_ICON_BY_SLUG: Record<string, typeof Cpu> = {
  'manufacturing-erp': Cpu,
  'inventory-wms': Boxes,
  'hr-payroll': Users,
  'b2b-crm': Briefcase,
  'quality-management': ShieldCheck,
  'plant-analytics': BarChart3,
  'ai-automation': BrainCircuit,
};

const FALLBACK_CATEGORIES: CategorySummary[] = [
  {
    id: 'cat-erp',
    name: 'Manufacturing ERP',
    slug: 'manufacturing-erp',
    description: 'BOM, MRP, GST billing, and multi-plant shop-floor control.',
    displayOrder: 1,
    productCount: 0,
  },
  {
    id: 'cat-wms',
    name: 'Inventory & WMS',
    slug: 'inventory-wms',
    description: 'Batch traceability, barcode scanning, and raw material planning.',
    displayOrder: 2,
    productCount: 0,
  },
  {
    id: 'cat-hr',
    name: 'HR & Payroll',
    slug: 'hr-payroll',
    description: 'Factory shift rosters, biometric sync, and PF/ESIC compliance.',
    displayOrder: 3,
    productCount: 0,
  },
  {
    id: 'cat-crm',
    name: 'B2B CRM',
    slug: 'b2b-crm',
    description: 'Distributor portals, OEM RFQs, and industrial quote pipelines.',
    displayOrder: 4,
    productCount: 0,
  },
  {
    id: 'cat-qms',
    name: 'Quality Management',
    slug: 'quality-management',
    description: 'ISO 9001 / IATF 16949 inspection, CAPA, and calibration logs.',
    displayOrder: 5,
    productCount: 0,
  },
  {
    id: 'cat-bi',
    name: 'Plant Analytics',
    slug: 'plant-analytics',
    description: 'Real-time OEE, downtime tracking, and executive unit economics.',
    displayOrder: 6,
    productCount: 0,
  },
  {
    id: 'cat-ai',
    name: 'AI Automation',
    slug: 'ai-automation',
    description: 'Predictive maintenance, vision QC, and demand forecasting.',
    displayOrder: 7,
    productCount: 0,
  },
];

export function HomePage() {
  const navigate = useNavigate();
  const health = useSystemHealth();
  const [searchTerm, setSearchTerm] = useState('');
  const [categories, setCategories] = useState<CategorySummary[]>(FALLBACK_CATEGORIES);
  const [featuredProducts, setFeaturedProducts] = useState<ProductCatalogueResponse['items']>([]);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const commissionPercent = (DEFAULT_COMMISSION_RATE_BPS / 100).toFixed(0);

  useEffect(() => {
    let active = true;

    apiRequest<CategorySummary[]>('/categories')
      .then((items) => {
        if (active && items.length > 0) {
          setCategories(items);
        }
      })
      .catch(() => {
        // Keep static category cards visible if DB is offline
      });

    apiRequest<ProductCatalogueResponse>('/products?limit=3&sortBy=averageRating&sortOrder=desc')
      .then((res) => {
        if (active) {
          setFeaturedProducts(res.items);
          setCatalogError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setCatalogError(
            err instanceof Error ? err.message : 'Unable to load featured products.',
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = searchTerm.trim();
    navigate(query ? `/catalogue?search=${encodeURIComponent(query)}` : '/catalogue');
  }

  return (
    <div className="space-y-16 pb-16">
      <section className="border-b border-slate-200 bg-gradient-to-br from-slate-900 via-industrial-slate to-brand-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-3xl space-y-6">
            <Badge tone="brand">Built for Indian Manufacturing Enterprises</Badge>
            <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
              Discover Verified B2B Software for Indian Factories &amp; Plants
            </h1>
            <p className="text-base text-slate-300 sm:text-lg">
              SoftMart connects Indian discrete and process manufacturers with vetted SaaS vendors
              across ERP, Inventory, HR/Payroll, B2B CRM, Quality Management, Plant Analytics, and
              AI Automation.
            </p>

            <form
              onSubmit={handleSearchSubmit}
              className="flex flex-col gap-2 rounded-xl bg-white/10 p-2 backdrop-blur sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-300" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search ERP, IATF QMS, GST e-invoicing, OEE, biometric payroll..."
                  className="w-full rounded-lg bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none"
                />
              </div>
              <Button type="submit" size="md">
                Search Catalogue
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="flex flex-wrap gap-6 pt-2 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Side-by-side feature &amp; INR pricing comparison
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                {commissionPercent}% transparent vendor referral model
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Direct manufacturer demo requests
              </span>
            </div>
          </div>
        </div>
      </section>

      <section id="categories" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Manufacturing Software Categories</h2>
            <p className="mt-1 text-sm text-slate-600">
              Browse curated enterprise verticals tailored for GST compliance, shop-floor workflows,
              and plant scale.
            </p>
          </div>
          <Link to="/catalogue">
            <Button variant="outline" size="sm">
              Browse Full Catalogue
            </Button>
          </Link>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => {
            const Icon = CATEGORY_ICON_BY_SLUG[category.slug] ?? Cpu;
            return (
              <Link key={category.slug} to={`/categories/${category.slug}`}>
                <Card className="h-full transition-all hover:border-brand-300 hover:shadow-md">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                      <Icon className="h-5 w-5" />
                    </div>
                    {category.productCount > 0 && (
                      <Badge tone="neutral">{category.productCount} listed</Badge>
                    )}
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900">{category.name}</h3>
                  <p className="mt-1.5 text-sm text-slate-600">{category.description}</p>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Top-Rated Manufacturing SaaS</h2>
            <p className="mt-1 text-sm text-slate-600">
              Verified software products from approved Indian industrial SaaS vendors.
            </p>
          </div>
          <Link to="/compare">
            <Button variant="ghost" size="sm">
              Open Comparison Matrix
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        {catalogError ? (
          <StatusBanner
            status="degraded"
            title="Live product catalogue waiting for PostgreSQL"
            description={`${catalogError}. Start Docker Desktop and run pnpm db:up, pnpm db:migrate:deploy, and pnpm db:seed to populate live products.`}
          />
        ) : featuredProducts.length === 0 ? (
          <StatusBanner
            status="loading"
            title="Loading featured manufacturing software..."
            description="Querying published products from SoftMart API."
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      <section id="architecture" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Platform Infrastructure Status
              </h2>
              <p className="text-sm text-slate-600">
                Live connectivity check against NestJS `/api/v1/health`, PostgreSQL, and Firebase
                Admin.
              </p>
            </div>
            <Badge tone={health.data?.status === 'ok' ? 'success' : 'warning'}>
              {health.loading
                ? 'Checking...'
                : health.data
                  ? `API: ${health.data.status.toUpperCase()}`
                  : 'API Offline'}
            </Badge>
          </div>

          <div className="mt-4">
            {health.loading ? (
              <StatusBanner
                status="loading"
                title="Connecting to SoftMart API..."
                description="Checking PostgreSQL and Firebase Admin readiness."
              />
            ) : health.error ? (
              <StatusBanner
                status="error"
                title="Backend API not reachable"
                description={`${health.error}. Start PostgreSQL and run pnpm dev:api to connect.`}
              />
            ) : health.data ? (
              <StatusBanner
                status={health.data.status === 'ok' ? 'ok' : 'degraded'}
                title={`API ${health.data.version} (${health.data.environment})`}
                description={`PostgreSQL: ${health.data.checks.database.status} (${
                  health.data.checks.database.latencyMs ?? 0
                }ms) · Firebase Admin: ${health.data.checks.firebase.mode}`}
              />
            ) : null}
          </div>
        </Card>
      </section>
    </div>
  );
}
