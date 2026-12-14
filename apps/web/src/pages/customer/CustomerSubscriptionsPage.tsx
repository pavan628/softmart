import { CustomerSubscriptionsResponse } from '@softmart/contracts';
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

export function CustomerSubscriptionsPage() {
  const { getIdToken } = useAuth();
  const [data, setData] = useState<CustomerSubscriptionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const token = await getIdToken();
      if (!token) return;
      try {
        const res = await apiRequest<CustomerSubscriptionsResponse>(
          '/customer-portal/subscriptions',
          { token },
        );
        if (active) {
          setData(res);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load subscriptions.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [getIdToken]);

  return (
    <CustomerPortalLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Company SaaS Subscriptions</h1>
          <p className="text-sm text-slate-600">
            Active and historical software subscriptions linked to your manufacturing company.
          </p>
        </div>

        {loading ? (
          <Card className="h-48 animate-pulse bg-slate-100" />
        ) : error ? (
          <StatusBanner status="error" title="Could not load subscriptions" description={error} />
        ) : !data || data.items.length === 0 ? (
          <Card className="space-y-3 py-10 text-center">
            <p className="text-sm font-semibold text-slate-900">No active SaaS subscriptions yet</p>
            <p className="text-xs text-slate-600">
              Explore manufacturing software, request demos, or complete vendor checkout via
              SoftMart.
            </p>
            <div>
              <Link to="/catalogue">
                <Button size="sm">Browse Catalogue</Button>
              </Link>
            </div>
          </Card>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                <tr>
                  <th className="px-4 py-3">Software / Vendor</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Seats</th>
                  <th className="px-4 py-3">Contract Value</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {data.items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3">
                      <Link
                        to={`/products/${item.productSlug}`}
                        className="font-semibold text-slate-900 hover:text-brand-600"
                      >
                        {item.productName}
                      </Link>
                      <p className="text-xs text-slate-500">{item.vendorName}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{item.planName}</td>
                    <td className="px-4 py-3 text-slate-700">{item.seatCount}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {formatInr(item.contractValueInr)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={item.status === 'ACTIVE' ? 'success' : 'neutral'}>
                        {item.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </CustomerPortalLayout>
  );
}
