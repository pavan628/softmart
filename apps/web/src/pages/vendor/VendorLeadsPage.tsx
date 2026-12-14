import { DemoRequestStatus, PaginationMeta, VendorLeadItem } from '@softmart/contracts';
import { useCallback, useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { StatusBanner } from '../../components/ui/StatusBanner';
import { useAuth } from '../../features/auth/AuthContext';
import { apiRequest } from '../../lib/api-client';
import { VendorPortalLayout } from './VendorPortalLayout';

export function VendorLeadsPage() {
  const { getIdToken } = useAuth();
  const [leads, setLeads] = useState<VendorLeadItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<DemoRequestStatus | ''>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLeads = useCallback(async () => {
    const token = await getIdToken();
    if (!token) return;
    setLoading(true);
    try {
      const query = statusFilter ? `?status=${statusFilter}` : '';
      const res = await apiRequest<{ items: VendorLeadItem[]; meta: PaginationMeta }>(
        `/vendor-portal/leads${query}`,
        { token },
      );
      setLeads(res.items);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load leads.');
    } finally {
      setLoading(false);
    }
  }, [getIdToken, statusFilter]);

  useEffect(() => {
    void loadLeads();
  }, [loadLeads]);

  async function updateLeadStatus(leadId: string, status: DemoRequestStatus) {
    try {
      const token = await getIdToken();
      await apiRequest(`/vendor-portal/leads/${leadId}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status }),
      });
      await loadLeads();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update lead.');
    }
  }

  return (
    <VendorPortalLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Lead Management</h1>
            <p className="text-sm text-slate-600">
              Track demo requests from Indian manufacturing companies and schedule walkthroughs.
            </p>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as DemoRequestStatus | '')}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="REQUESTED">Requested</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>

        {loading ? (
          <Card className="h-48 animate-pulse bg-slate-100" />
        ) : error ? (
          <StatusBanner status="error" title="Could not load leads" description={error} />
        ) : leads.length === 0 ? (
          <Card className="py-10 text-center text-sm text-slate-600">
            No demo request leads match this filter yet.
          </Card>
        ) : (
          <div className="space-y-4">
            {leads.map((lead) => (
              <Card key={lead.id} className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-slate-900">{lead.companyName}</h2>
                      <Badge tone={lead.status === 'COMPLETED' ? 'success' : 'brand'}>
                        {lead.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500">
                      Product: {lead.productName} · {lead.companyCity}, {lead.companyState}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {lead.status === 'REQUESTED' && (
                      <Button
                        size="sm"
                        onClick={() => void updateLeadStatus(lead.id, 'SCHEDULED')}
                      >
                        Mark Scheduled
                      </Button>
                    )}
                    {lead.status !== 'COMPLETED' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void updateLeadStatus(lead.id, 'COMPLETED')}
                      >
                        Mark Completed
                      </Button>
                    )}
                  </div>
                </div>
                <div className="text-xs text-slate-700">
                  Contact: <strong>{lead.contactName}</strong> ({lead.contactEmail}
                  {lead.contactPhone ? `, ${lead.contactPhone}` : ''}) · Plants:{' '}
                  {lead.plantCount ?? 1} · Preferred: {lead.preferredSlot ?? 'Flexible'}
                </div>
                {lead.requirements && (
                  <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                    {lead.requirements}
                  </p>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </VendorPortalLayout>
  );
}
