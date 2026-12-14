import { VendorCommissionsReportResponse } from '@softmart/contracts';
import { useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { StatusBanner } from '../../components/ui/StatusBanner';
import { useAuth } from '../../features/auth/AuthContext';
import { apiRequest } from '../../lib/api-client';
import { formatInr } from '../../lib/format';
import { VendorPortalLayout } from './VendorPortalLayout';

export function VendorCommissionsPage() {
  const { getIdToken } = useAuth();
  const [report, setReport] = useState<VendorCommissionsReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const token = await getIdToken();
      if (!token) return;
      try {
        const res = await apiRequest<VendorCommissionsReportResponse>(
          '/vendor-portal/reports/commissions',
          { token },
        );
        if (active) {
          setReport(res);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load commission reports.');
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
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Commission Reports</h1>
            <p className="text-sm text-slate-600">
              Verified SoftMart referral commissions, pending invoices, and settlement ledger.
            </p>
          </div>
          {report && (
            <Badge tone="brand">
              Active Agreement Rate: {(report.summary.activeRateBps / 100).toFixed(2)}%
            </Badge>
          )}
        </div>

        {loading ? (
          <Card className="h-48 animate-pulse bg-slate-100" />
        ) : error ? (
          <StatusBanner status="error" title="Could not load report" description={error} />
        ) : report ? (
          <>
            <div className="grid gap-4 sm:grid-cols-4">
              <Card>
                <p className="text-xs font-medium text-slate-500">Gross Attributed Revenue</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {formatInr(report.summary.totalGrossInr)}
                </p>
              </Card>
              <Card>
                <p className="text-xs font-medium text-slate-500">Total Commission</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {formatInr(report.summary.totalCommissionInr)}
                </p>
              </Card>
              <Card>
                <p className="text-xs font-medium text-slate-500">Pending Approval</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {formatInr(report.summary.pendingCommissionInr)}
                </p>
              </Card>
              <Card>
                <p className="text-xs font-medium text-slate-500">Settled</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {formatInr(report.summary.settledCommissionInr)}
                </p>
              </Card>
            </div>

            {report.items.length === 0 ? (
              <Card className="py-10 text-center text-sm text-slate-600">
                No verified commission ledger entries yet.
              </Card>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Customer Company</th>
                      <th className="px-4 py-3">Gross Payment</th>
                      <th className="px-4 py-3">Rate</th>
                      <th className="px-4 py-3">Commission</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {report.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-3 font-medium text-slate-900">{item.companyName}</td>
                        <td className="px-4 py-3 text-slate-700">
                          {formatInr(item.grossAmountInr)}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {(item.commissionRateBps / 100).toFixed(2)}%
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {formatInr(item.commissionAmountInr)}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={item.status === 'SETTLED' ? 'success' : 'warning'}>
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
