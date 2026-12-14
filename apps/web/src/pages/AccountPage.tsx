import { CompanyMemberSummary, CompanySummary, VendorMemberSummary, VendorSummary } from '@softmart/contracts';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { StatusBanner } from '../components/ui/StatusBanner';
import { useAuth } from '../features/auth/AuthContext';
import { apiRequest } from '../lib/api-client';

export function AccountPage() {
  const { principal, onboardingRequired, getIdToken, signOut } = useAuth();
  const [company, setCompany] = useState<CompanySummary | null>(null);
  const [vendor, setVendor] = useState<VendorSummary | null>(null);
  const [members, setMembers] = useState<Array<CompanyMemberSummary | VendorMemberSummary>>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadTenantContext() {
      if (!principal) return;
      const token = await getIdToken();
      if (!token) return;

      try {
        if (principal.companyId) {
          const [comp, compMembers] = await Promise.all([
            apiRequest<CompanySummary>('/companies/my', { token }),
            apiRequest<CompanyMemberSummary[]>(`/companies/${principal.companyId}/members`, {
              token,
            }),
          ]);
          if (active) {
            setCompany(comp);
            setMembers(compMembers);
          }
        } else if (principal.vendorId) {
          const [vend, vendMembers] = await Promise.all([
            apiRequest<VendorSummary>('/vendors/my', { token }),
            apiRequest<VendorMemberSummary[]>(`/vendors/${principal.vendorId}/members`, { token }),
          ]);
          if (active) {
            setVendor(vend);
            setMembers(vendMembers);
          }
        }
      } catch (err) {
        if (active) {
          setLoadError(err instanceof Error ? err.message : 'Could not load tenant details');
        }
      }
    }

    void loadTenantContext();
    return () => {
      active = false;
    };
  }, [principal, getIdToken]);

  if (!principal) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Card className="space-y-4">
          <h1 className="text-xl font-bold text-slate-900">Sign in to view your account</h1>
          <p className="text-sm text-slate-600">
            Authenticate to inspect your RBAC role, tenant isolation scope, and team members.
          </p>
          <Link to="/login">
            <Button>Sign In</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-12 sm:px-6">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand">{principal.role}</Badge>
              <Badge tone="neutral">{principal.tenantType}</Badge>
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">{principal.fullName}</h1>
            <p className="text-sm text-slate-600">{principal.email}</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => void signOut()}>
            Sign out
          </Button>
        </div>

        <div className="grid gap-3 rounded-lg bg-slate-50 p-4 text-xs text-slate-700 sm:grid-cols-3">
          <div>
            <span className="block font-semibold text-slate-500">User ID</span>
            <span className="break-all font-mono">{principal.userId}</span>
          </div>
          <div>
            <span className="block font-semibold text-slate-500">Company Tenant ID</span>
            <span className="break-all font-mono">{principal.companyId ?? 'None'}</span>
          </div>
          <div>
            <span className="block font-semibold text-slate-500">Vendor Tenant ID</span>
            <span className="break-all font-mono">{principal.vendorId ?? 'None'}</span>
          </div>
        </div>
      </Card>

      {onboardingRequired && (
        <StatusBanner
          status="degraded"
          title="Organization onboarding pending"
          description="Register your manufacturing buyer company or SaaS vendor workspace to unlock tenant portals."
        />
      )}

      {onboardingRequired && (
        <div>
          <Link to="/onboarding">
            <Button>Register Company or Vendor Workspace</Button>
          </Link>
        </div>
      )}

      {loadError && (
        <StatusBanner
          status="error"
          title="Database tenant lookup unavailable"
          description={`${loadError}. Start Docker PostgreSQL and run migrations + seed to inspect live tenant records.`}
        />
      )}

      {company && (
        <Card className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">Manufacturing Buyer Company</h2>
          <p className="text-sm text-slate-700">
            {company.legalName} · {company.city}, {company.state}
          </p>
          <p className="text-xs text-slate-500">
            Sector: {company.industrySector} · GSTIN: {company.gstin ?? 'Not provided'}
          </p>
        </Card>
      )}

      {vendor && (
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Vendor Workspace</h2>
            <Badge tone={vendor.approvalStatus === 'APPROVED' ? 'success' : 'warning'}>
              {vendor.approvalStatus}
            </Badge>
          </div>
          <p className="text-sm text-slate-700">
            {vendor.displayName} ({vendor.legalName})
          </p>
          <p className="text-xs text-slate-500">
            Slug: {vendor.slug} · Default Commission: {(vendor.defaultCommissionRateBps / 100).toFixed(2)}%
          </p>
        </Card>
      )}

      {members.length > 0 && (
        <Card className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">Tenant Team Members</h2>
          <div className="divide-y divide-slate-200">
            {members.map((member) => (
              <div key={member.id} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <p className="font-medium text-slate-900">{member.fullName}</p>
                  <p className="text-xs text-slate-500">
                    {member.email} · {member.jobTitle ?? 'Team Member'}
                  </p>
                </div>
                <Badge tone="neutral">{member.role}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
