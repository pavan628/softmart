import { CustomerDashboardSummary } from '@softmart/contracts';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { StatusBanner } from '../../components/ui/StatusBanner';
import { useAuth } from '../../features/auth/AuthContext';
import { apiRequest } from '../../lib/api-client';
import { formatInr } from '../../lib/format';
import { CustomerPortalLayout } from './CustomerPortalLayout';

export function CustomerDashboardPage() {
  const { getIdToken, principal } = useAuth();
  const [summary, setSummary] = useState<CustomerDashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const token = await getIdToken();
      if (!token) return;
      try {
        const res = await apiRequest<CustomerDashboardSummary>('/customer-portal/dashboard', {
          token,
        });
        if (active) {
          setSummary(res);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load buyer dashboard.');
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
    <CustomerPortalLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge tone="brand">Buyer Company Workspace</Badge>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">
              {summary ? summary.companyName : 'Customer Dashboard'}
            </h1>
            <p className="text-sm text-slate-600">
              {summary
                ? `${summary.city}, ${summary.state} · Manage SaaS subscriptions, demo evaluations, and plant team members.`
                : 'Manage active SaaS subscriptions, demo evaluations, and team access.'}
            </p>
          </div>
          <Link to="/catalogue">
            <Button size="sm">Explore Software Catalogue</Button>
          </Link>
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
            title="Buyer metrics unavailable"
            description={`${error}. Ensure Docker PostgreSQL is running and seeded, or complete company onboarding.`}
          />
        ) : summary ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <p className="text-xs font-medium text-slate-500">Active Subscriptions</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {summary.metrics.activeSubscriptions}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {formatInr(summary.metrics.totalContractValueInr)} contract spend
                </p>
              </Card>

              <Card>
                <p className="text-xs font-medium text-slate-500">Open Demo Requests</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {summary.metrics.openDemoRequests}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {summary.metrics.totalDemoRequests} total evaluations
                </p>
              </Card>

              <Card>
                <p className="text-xs font-medium text-slate-500">Company Team Members</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {summary.metrics.teamMemberCount}
                </p>
                <p className="mt-1 text-xs text-slate-500">Procurement &amp; IT users</p>
              </Card>

              <Card>
                <p className="text-xs font-medium text-slate-500">Unread Alerts</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {summary.metrics.unreadNotifications}
                </p>
                <p className="mt-1 text-xs text-slate-500">Demo &amp; subscription updates</p>
              </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Card className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Track Demo Evaluations
                  </h2>
                  <p className="text-xs text-slate-600">
                    Review scheduled walkthroughs and vendor notes for your plants.
                  </p>
                </div>
                <Link to="/customer/demos">
                  <Button variant="outline" size="sm">
                    View Demos
                  </Button>
                </Link>
              </Card>

              <Card className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Manage Plant Team</h2>
                  <p className="text-xs text-slate-600">
                    Invite plant IT managers and procurement leads to collaborate.
                  </p>
                </div>
                <Link to="/customer/team">
                  <Button variant="outline" size="sm">
                    Manage Team
                  </Button>
                </Link>
              </Card>
            </div>
          </>
        ) : null}
      </div>
    </CustomerPortalLayout>
  );
}
