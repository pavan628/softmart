import { DemoRequestItem, ProductDetailItem } from '@softmart/contracts';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  GitCompareArrows,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { StatusBanner } from '../components/ui/StatusBanner';
import { useAuth } from '../features/auth/AuthContext';
import { useCompare } from '../features/compare/CompareContext';
import { apiRequest } from '../lib/api-client';
import { formatBillingCycle, formatInr } from '../lib/format';

export function ProductDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const { principal, getIdToken } = useAuth();
  const { isComparing, toggleCompare } = useCompare();

  const [product, setProduct] = useState<ProductDetailItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [plantCount, setPlantCount] = useState('1');
  const [preferredSlot, setPreferredSlot] = useState('');
  const [requirements, setRequirements] = useState('');
  const [demoSubmitting, setDemoSubmitting] = useState(false);
  const [demoResult, setDemoResult] = useState<DemoRequestItem | null>(null);
  const [demoError, setDemoError] = useState<string | null>(null);

  useEffect(() => {
    if (principal) {
      setContactName((prev) => prev || principal.fullName);
      setContactEmail((prev) => prev || principal.email);
    }
  }, [principal]);

  useEffect(() => {
    let active = true;
    setLoading(true);

    apiRequest<ProductDetailItem>(`/products/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (active) {
          setProduct(res);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load product details.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  async function handleDemoSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!product) return;

    setDemoSubmitting(true);
    setDemoError(null);
    try {
      const token = await getIdToken();
      const created = await apiRequest<DemoRequestItem>('/demo-requests', {
        method: 'POST',
        token,
        body: JSON.stringify({
          productId: product.id,
          contactName,
          contactEmail,
          contactPhone: contactPhone || undefined,
          plantCount: plantCount ? Number(plantCount) : undefined,
          preferredSlot: preferredSlot || undefined,
          requirements: requirements || undefined,
        }),
      });
      setDemoResult(created);
    } catch (err) {
      setDemoError(err instanceof Error ? err.message : 'Demo request failed');
    } finally {
      setDemoSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <Card className="h-64 animate-pulse bg-slate-100" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-12 sm:px-6">
        <StatusBanner
          status="error"
          title="Product could not be loaded"
          description={error ?? 'Product not found.'}
        />
        <Link to="/catalogue">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Back to Catalogue
          </Button>
        </Link>
      </div>
    );
  }

  const comparing = isComparing(product.slug);

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-slate-900">
          Home
        </Link>
        <span>/</span>
        <Link to={`/categories/${product.category.slug}`} className="hover:text-slate-900">
          {product.category.name}
        </Link>
        <span>/</span>
        <span className="font-medium text-slate-800">{product.name}</span>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <Card className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand">{product.category.name}</Badge>
              <Badge tone="neutral">{product.deploymentModel}</Badge>
              {product.gstCompliant && <Badge tone="success">GST e-Invoice Compliant</Badge>}
            </div>

            <div>
              <h1 className="text-3xl font-bold text-slate-900">{product.name}</h1>
              <p className="mt-1 text-base text-slate-600">{product.tagline}</p>
            </div>

            <div className="flex flex-wrap items-center gap-6 border-y border-slate-100 py-3 text-sm">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                <span>{product.averageRating.toFixed(1)}</span>
                <span className="font-normal text-slate-500">
                  ({product.reviewCount} review{product.reviewCount === 1 ? '' : 's'})
                </span>
              </div>

              <div className="text-slate-600">
                Vendor:{' '}
                <Link
                  to={`/vendors/${product.vendor.slug}`}
                  className="font-semibold text-brand-600 hover:underline"
                >
                  {product.vendor.displayName}
                </Link>
                {product.vendor.headquartersCity ? ` (${product.vendor.headquartersCity})` : ''}
              </div>

              <div className="text-slate-600">Segment: {product.targetSegment}</div>
            </div>

            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {product.description}
            </p>

            <div className="flex flex-wrap gap-3">
              <Button
                variant={comparing ? 'secondary' : 'outline'}
                onClick={() => toggleCompare(product.slug)}
              >
                <GitCompareArrows className="h-4 w-4" />
                {comparing ? 'Added to Comparison' : 'Compare Product'}
              </Button>

              <a
                href={product.vendorCheckoutUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="outline">
                  Visit Vendor Checkout
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </a>
            </div>
          </Card>

          <Card className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">Key Capabilities &amp; Features</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {product.features.map((feature) => (
                <div
                  key={feature.id}
                  className="flex items-start gap-2.5 rounded-lg border border-slate-100 bg-slate-50 p-3"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{feature.title}</p>
                    {feature.categoryTag && (
                      <span className="text-[11px] font-medium text-slate-500">
                        {feature.categoryTag}
                      </span>
                    )}
                    {feature.description && (
                      <p className="mt-1 text-xs text-slate-600">{feature.description}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <div className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">INR Subscription Plans</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {product.plans.map((plan) => (
                <Card key={plan.id} className="flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-bold text-slate-900">{plan.name}</h3>
                      <Badge tone="neutral">{plan.billingCycle}</Badge>
                    </div>
                    <p className="text-2xl font-bold text-slate-900">
                      {formatInr(plan.priceInr)}
                      <span className="text-xs font-normal text-slate-500">
                        {formatBillingCycle(plan.billingCycle)}
                      </span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {plan.minSeats}
                      {plan.maxSeats ? `–${plan.maxSeats}` : '+'} seats · {plan.trialDays}-day
                      trial
                    </p>
                    <ul className="space-y-1.5 pt-2">
                      {plan.featuresSummary.map((feat) => (
                        <li key={feat} className="flex items-center gap-2 text-xs text-slate-700">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          {feat}
                        </li>
                      ))}
                    </ul>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          <Card className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">Verified Buyer Reviews</h2>
            {product.reviews.length === 0 ? (
              <p className="text-sm text-slate-600">
                No verified reviews published yet for this product.
              </p>
            ) : (
              <div className="divide-y divide-slate-200">
                {product.reviews.map((review) => (
                  <div key={review.id} className="space-y-2 py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-sm font-bold text-slate-900">
                          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                          {review.rating}/5
                        </span>
                        <h3 className="text-sm font-semibold text-slate-900">{review.title}</h3>
                      </div>
                      {review.isVerifiedBuyer && (
                        <Badge tone="success">
                          <ShieldCheck className="mr-1 h-3 w-3" />
                          Verified Manufacturer
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-slate-700">{review.body}</p>
                    <p className="text-xs text-slate-500">
                      {review.authorName} · {review.companyName}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card id="demo-request" className="sticky top-24 space-y-4">
            <div>
              <Badge tone="brand">Direct Vendor Demo</Badge>
              <h2 className="mt-2 text-lg font-bold text-slate-900">
                Request a Plant Walkthrough
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Schedule a tailored demo with {product.vendor.displayName} for your manufacturing
                team.
              </p>
            </div>

            {!principal ? (
              <div className="space-y-3">
                <StatusBanner
                  status="degraded"
                  title="Sign in to request a demo"
                  description="Buyer company authentication helps vendors prepare GST, plant count, and BOM scope."
                />
                <Link to="/login">
                  <Button className="w-full" size="sm">
                    Sign In to Request Demo
                  </Button>
                </Link>
              </div>
            ) : !principal.companyId ? (
              <div className="space-y-3">
                <StatusBanner
                  status="degraded"
                  title="Buyer company profile required"
                  description="Complete manufacturing company onboarding before submitting a demo request."
                />
                <Link to="/onboarding">
                  <Button className="w-full" size="sm">
                    Register Buyer Company
                  </Button>
                </Link>
              </div>
            ) : demoResult ? (
              <StatusBanner
                status="ok"
                title="Demo request submitted"
                description={`Reference ${demoResult.id.slice(0, 8)} sent to ${demoResult.vendorName}. Status: ${demoResult.status}.`}
              />
            ) : (
              <form onSubmit={(e) => void handleDemoSubmit(e)} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Contact Name *</label>
                  <input
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Work Email *</label>
                  <input
                    required
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Phone</label>
                    <input
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="+91-98..."
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Plant Count</label>
                    <input
                      type="number"
                      min={1}
                      value={plantCount}
                      onChange={(e) => setPlantCount(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Preferred Slot (IST)
                  </label>
                  <input
                    value={preferredSlot}
                    onChange={(e) => setPreferredSlot(e.target.value)}
                    placeholder="Tue/Thu 3:00 PM IST"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Requirements</label>
                  <textarea
                    rows={3}
                    value={requirements}
                    onChange={(e) => setRequirements(e.target.value)}
                    placeholder="Describe BOM, GST, shift payroll, or machine integration needs..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                {demoError && <p className="text-xs font-medium text-rose-600">{demoError}</p>}

                <Button type="submit" className="w-full" disabled={demoSubmitting}>
                  {demoSubmitting ? 'Submitting...' : 'Submit Demo Request'}
                </Button>
              </form>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
