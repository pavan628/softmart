import { VendorDashboardSummary } from '@softmart/contracts';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { StatusBanner } from '../../components/ui/StatusBanner';
import { useAuth } from '../../features/auth/AuthContext';
import { apiRequest } from '../../lib/api-client';
import { formatInr } from '../../lib/format';
import { VendorPortalLayout } from './VendorPortalLayout';

export function VendorDashboardPage() {
  const { getIdToken, principal } = useAuth();
  const [summary, setSummary] = useState<VendorDashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const token = await getIdToken();
      if (!token) return;
      try {
        const res = await apiRequest<VendorDashboardSummary>('/vendor-portal/dashboard', { token });
        if (active) {
          setSummary(res);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load vendor dashboard.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    if (principal) void load();
    else setLoading(false);

    return () => {
      active = false;
    };
  }, [getIdToken, principal]);

  return (
    <VendorPortalLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge tone="brand">Vendor Workspace</Badge>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">
              {summary ? summary.vendorName : 'Vendor Dashboard'}
            </h1>
            <p className="text-sm text-slate-600">
              Manage your manufacturing SaaS listings, buyer demo leads, subscriptions, and referral
              commissions.
            </p>
          </div>
          {summary && (
            <Badge tone={summary.approvalStatus === 'APPROVED' ? 'success' : 'warning'}>
              Status: {summary.approvalStatus}
            </Badge>
          )}
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((idx) => (
              <Card key={idx} className="h-28 animate-pulse bg-slate-100" />
            ))}
          </div>
        ) : error ? (
          <StatusBanner
            status="error"
            title="Vendor metrics unavailable"
            description={`${error}. Ensure Docker PostgreSQL is running and seeded.`}
          />
        ) : summary ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <p className="text-xs font-medium text-slate-500">Published Products</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {summary.metrics.publishedProducts}{' '}
                  <span className="text-sm font-normal text-slate-500">
                    / {summary.metrics.totalProducts}
                  </span>
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {summary.metrics.pendingReviewProducts} pending admin review
                </p>
              </Card>

              <Card>
                <p className="text-xs font-medium text-slate-500">Open Demo Leads</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {summary.metrics.openLeads}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {summary.metrics.totalLeads} total inbound requests
                </p>
              </Card>

              <Card>
                <p className="text-xs font-medium text-slate-500">Active Subscriptions</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {summary.metrics.activeSubscriptions}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {formatInr(summary.metrics.totalSubscriptionValueInr)} contract value
                </p>
              </Card>

              <Card>
                <p className="text-xs font-medium text-slate-500">
                  Commission ({(summary.defaultCommissionRateBps / 100).toFixed(2)}%)
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {formatInr(summary.metrics.totalVerifiedCommissionInr)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {formatInr(summary.metrics.pendingCommissionInr)} pending verification
                </p>
              </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Card className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Manage Products &amp; INR Plans
                  </h2>
                  <p className="text-xs text-slate-600">
                    Add new SaaS products, configure INR plans, and submit listings for approval.
                  </p>
                </div>
                <Link to="/vendor/products">
                  <Button size="sm">Open Products</Button>
                </Link>
              </Card>

              <Card className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Respond to Demo Leads</h2>
                  <p className="text-xs text-slate-600">
                    Schedule walkthroughs with Indian manufacturing buyers and log demo notes.
                  </p>
                </div>
                <Link to="/vendor/leads">
                  <Button variant="outline" size="sm">
                    View Leads
                  </Button>
                </Link>
              </Card>
            </div>
          </>
        ) : null}
      </div>
    </VendorPortalLayout>
  );
}
