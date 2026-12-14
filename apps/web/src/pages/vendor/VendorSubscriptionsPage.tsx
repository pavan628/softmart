import { VendorSubscriptionsReportResponse } from '@softmart/contracts';
import { useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { StatusBanner } from '../../components/ui/StatusBanner';
import { useAuth } from '../../features/auth/AuthContext';
import { apiRequest } from '../../lib/api-client';
import { formatInr } from '../../lib/format';
import { VendorPortalLayout } from './VendorPortalLayout';

export function VendorSubscriptionsPage() {
  const { getIdToken } = useAuth();
  const [report, setReport] = useState<VendorSubscriptionsReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const token = await getIdToken();
      if (!token) return;
      try {
        const res = await apiRequest<VendorSubscriptionsReportResponse>(
          '/vendor-portal/reports/subscriptions',
          { token },
        );
        if (active) {
          setReport(res);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load subscription reports.');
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
    <VendorPortalLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Subscription Reports</h1>
          <p className="text-sm text-slate-600">
            Active and trial customer subscriptions attributed to SoftMart referrals.
          </p>
        </div>

        {loading ? (
          <Card className="h-48 animate-pulse bg-slate-100" />
        ) : error ? (
          <StatusBanner status="error" title="Could not load report" description={error} />
        ) : report ? (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Card>
                <p className="text-xs font-medium text-slate-500">Active Subscriptions</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {report.summary.activeCount}
                </p>
              </Card>
              <Card>
                <p className="text-xs font-medium text-slate-500">Trials in Progress</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {report.summary.trialCount}
                </p>
              </Card>
              <Card>
                <p className="text-xs font-medium text-slate-500">Total Contract Value</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {formatInr(report.summary.totalContractValueInr)}
                </p>
              </Card>
            </div>

            {report.items.length === 0 ? (
              <Card className="py-10 text-center text-sm text-slate-600">
                No verified subscriptions recorded yet.
              </Card>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Company</th>
                      <th className="px-4 py-3">Product / Plan</th>
                      <th className="px-4 py-3">Seats</th>
                      <th className="px-4 py-3">Value</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {report.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-3 font-medium text-slate-900">{item.companyName}</td>
                        <td className="px-4 py-3 text-slate-700">
                          {item.productName} · {item.planName}
                        </td>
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
          </>
        ) : null}
      </div>
    </VendorPortalLayout>
  );
}
