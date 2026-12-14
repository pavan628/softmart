import { CustomerDemoItem, PaginationMeta } from '@softmart/contracts';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { StatusBanner } from '../../components/ui/StatusBanner';
import { useAuth } from '../../features/auth/AuthContext';
import { apiRequest } from '../../lib/api-client';
import { CustomerPortalLayout } from './CustomerPortalLayout';

export function CustomerDemosPage() {
  const { getIdToken } = useAuth();
  const [demos, setDemos] = useState<CustomerDemoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const token = await getIdToken();
      if (!token) return;
      try {
        const res = await apiRequest<{ items: CustomerDemoItem[]; meta: PaginationMeta }>(
          '/customer-portal/demos',
          { token },
        );
        if (active) {
          setDemos(res.items);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load demo history.');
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
          <h1 className="text-2xl font-bold text-slate-900">Demo Request History</h1>
          <p className="text-sm text-slate-600">
            Track product walkthroughs requested by your company across SoftMart vendors.
          </p>
        </div>

        {loading ? (
          <Card className="h-48 animate-pulse bg-slate-100" />
        ) : error ? (
          <StatusBanner status="error" title="Could not load demos" description={error} />
        ) : demos.length === 0 ? (
          <Card className="space-y-3 py-10 text-center">
            <p className="text-sm font-semibold text-slate-900">No demo requests submitted yet</p>
            <Link to="/catalogue">
              <Button size="sm">Browse Software &amp; Request Demo</Button>
            </Link>
          </Card>
        ) : (
          <div className="space-y-4">
            {demos.map((demo) => (
              <Card key={demo.id} className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <Link
                      to={`/products/${demo.productSlug}`}
                      className="text-base font-bold text-slate-900 hover:text-brand-600"
                    >
                      {demo.productName}
                    </Link>
                    <p className="text-xs text-slate-500">
                      Vendor: {demo.vendorName} · Contact: {demo.contactName}
                    </p>
                  </div>
                  <Badge tone={demo.status === 'COMPLETED' ? 'success' : 'brand'}>
                    {demo.status}
                  </Badge>
                </div>
                <p className="text-xs text-slate-600">
                  Preferred Slot: {demo.preferredSlot ?? 'Flexible'} · Plants:{' '}
                  {demo.plantCount ?? 1}
                </p>
                {demo.vendorNotes && (
                  <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                    Vendor notes: {demo.vendorNotes}
                  </p>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </CustomerPortalLayout>
  );
}
