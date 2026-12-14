import {
  BillingCycle,
  CategorySummary,
  DeploymentModel,
  PaginationMeta,
  ProductStatus,
  VendorProductItem,
} from '@softmart/contracts';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { StatusBanner } from '../../components/ui/StatusBanner';
import { useAuth } from '../../features/auth/AuthContext';
import { apiRequest } from '../../lib/api-client';
import { formatInr } from '../../lib/format';
import { VendorPortalLayout } from './VendorPortalLayout';

export function VendorProductsPage() {
  const { getIdToken } = useAuth();
  const [products, setProducts] = useState<VendorProductItem[]>([]);
  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const [categoryId, setCategoryId] = useState('');
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [deploymentModel, setDeploymentModel] = useState<DeploymentModel>('CLOUD');
  const [targetSegment, setTargetSegment] = useState('MSME & Mid-Market');
  const [gstCompliant, setGstCompliant] = useState(true);
  const [checkoutUrl, setCheckoutUrl] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    const token = await getIdToken();
    if (!token) return;
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        apiRequest<{ items: VendorProductItem[]; meta: PaginationMeta }>(
          '/vendor-portal/products',
          { token },
        ),
        apiRequest<CategorySummary[]>('/categories'),
      ]);
      setProducts(prodRes.items);
      setCategories(catRes);
      if (catRes[0]) setCategoryId((prev) => prev || catRes[0]!.id);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  }, [getIdToken]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  async function handleCreateProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError(null);
    setActionSuccess(null);
    try {
      const token = await getIdToken();
      await apiRequest<VendorProductItem>('/vendor-portal/products', {
        method: 'POST',
        token,
        body: JSON.stringify({
          categoryId,
          name,
          slug,
          tagline,
          description,
          deploymentModel,
          targetSegment,
          gstCompliant,
          vendorCheckoutUrl: checkoutUrl,
        }),
      });
      setName('');
      setSlug('');
      setTagline('');
      setDescription('');
      setCheckoutUrl('');
      setShowCreate(false);
      setActionSuccess('Draft product created. Add a subscription plan and submit for review.');
      await loadProducts();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to create product.');
    }
  }

  async function handleQuickAddPlan(productId: string) {
    setActionError(null);
    setActionSuccess(null);
    try {
      const token = await getIdToken();
      await apiRequest(`/vendor-portal/products/${productId}/plans`, {
        method: 'POST',
        token,
        body: JSON.stringify({
          name: 'Standard Annual Plan',
          code: 'standard-annual',
          billingCycle: BillingCycle.ANNUAL,
          priceInr: 72000,
          minSeats: 5,
          maxSeats: 25,
          trialDays: 14,
          featuresSummary: ['Core Manufacturing Workflows', 'Email & Phone Support'],
        }),
      });
      setActionSuccess('Added Standard Annual Plan (₹72,000/yr).');
      await loadProducts();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not save plan.');
    }
  }

  async function handleSubmitForReview(productId: string) {
    setActionError(null);
    setActionSuccess(null);
    try {
      const token = await getIdToken();
      await apiRequest(`/vendor-portal/products/${productId}/submit`, {
        method: 'POST',
        token,
      });
      setActionSuccess('Product submitted for Platform Admin review.');
      await loadProducts();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Submission failed.');
    }
  }

  return (
    <VendorPortalLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Product &amp; Plan Management</h1>
            <p className="text-sm text-slate-600">
              Create listings, attach INR subscription plans, and submit products for SoftMart
              approval.
            </p>
          </div>
          <Button size="sm" onClick={() => setShowCreate((v) => !v)}>
            {showCreate ? 'Close Form' : 'New Product'}
          </Button>
        </div>

        {actionSuccess && (
          <StatusBanner status="ok" title="Updated" description={actionSuccess} />
        )}
        {actionError && (
          <StatusBanner status="error" title="Action failed" description={actionError} />
        )}

        {showCreate && (
          <Card>
            <h2 className="mb-4 text-lg font-semibold text-slate-900">Create Draft Product</h2>
            <form onSubmit={(e) => void handleCreateProduct(e)} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Category *</label>
                  <select
                    required
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Deployment Model *
                  </label>
                  <select
                    value={deploymentModel}
                    onChange={(e) => setDeploymentModel(e.target.value as DeploymentModel)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="CLOUD">Cloud SaaS</option>
                    <option value="HYBRID">Hybrid</option>
                    <option value="ON_PREMISE">On-Premise</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Product Name *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">URL Slug *</label>
                  <input
                    required
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="my-manufacturing-erp"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Tagline *</label>
                <input
                  required
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Description *</label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Vendor Checkout URL *
                  </label>
                  <input
                    required
                    type="url"
                    value={checkoutUrl}
                    onChange={(e) => setCheckoutUrl(e.target.value)}
                    placeholder="https://vendor.in/checkout"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Target Segment *
                  </label>
                  <input
                    required
                    value={targetSegment}
                    onChange={(e) => setTargetSegment(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={gstCompliant}
                  onChange={(e) => setGstCompliant(e.target.checked)}
                />
                GST e-Invoicing / Indian Statutory Compliant
              </label>

              <Button type="submit">Create Draft Product</Button>
            </form>
          </Card>
        )}

        {loading ? (
          <Card className="h-48 animate-pulse bg-slate-100" />
        ) : error ? (
          <StatusBanner status="error" title="Could not load products" description={error} />
        ) : products.length === 0 ? (
          <Card className="py-10 text-center text-sm text-slate-600">
            No products created yet. Click &ldquo;New Product&rdquo; to publish your first listing.
          </Card>
        ) : (
          <div className="space-y-4">
            {products.map((product) => (
              <Card key={product.id} className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900">{product.name}</h2>
                    <Badge
                      tone={
                        product.status === ProductStatus.PUBLISHED
                          ? 'success'
                          : product.status === ProductStatus.PENDING_REVIEW
                            ? 'warning'
                            : 'neutral'
                      }
                    >
                      {product.status}
                    </Badge>
                    <Badge tone="brand">{product.categoryName}</Badge>
                  </div>
                  <p className="text-xs text-slate-600">{product.tagline}</p>
                  <p className="text-xs text-slate-500">
                    Plans: {product.planCount} · Features: {product.featureCount} · Starting:{' '}
                    {formatInr(product.startingPriceInr)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handleQuickAddPlan(product.id)}
                  >
                    + Save INR Plan
                  </Button>
                  {product.status === ProductStatus.DRAFT && (
                    <Button size="sm" onClick={() => void handleSubmitForReview(product.id)}>
                      Submit for Review
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </VendorPortalLayout>
  );
}
