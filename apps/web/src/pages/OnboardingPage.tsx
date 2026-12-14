import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { StatusBanner } from '../components/ui/StatusBanner';
import { useAuth } from '../features/auth/AuthContext';
import { apiRequest } from '../lib/api-client';

export function OnboardingPage() {
  const navigate = useNavigate();
  const { principal, getIdToken, refreshSession } = useAuth();
  const [accountType, setAccountType] = useState<'company' | 'vendor'>('company');
  const [legalName, setLegalName] = useState('');
  const [displayNameOrTrade, setDisplayNameOrTrade] = useState('');
  const [slug, setSlug] = useState('');
  const [gstin, setGstin] = useState('');
  const [industryOrSupportEmail, setIndustryOrSupportEmail] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!principal) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Card className="space-y-4">
          <h1 className="text-xl font-bold text-slate-900">Sign in required</h1>
          <p className="text-sm text-slate-600">
            Please sign in before registering a manufacturing company or SaaS vendor workspace.
          </p>
          <Link to="/login">
            <Button>Go to Sign In</Button>
          </Link>
        </Card>
      </div>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const token = await getIdToken();
      if (accountType === 'company') {
        await apiRequest('/companies', {
          method: 'POST',
          token,
          body: JSON.stringify({
            legalName,
            tradeName: displayNameOrTrade || undefined,
            gstin: gstin || undefined,
            industrySector: industryOrSupportEmail,
            city,
            state,
            websiteUrl: websiteUrl || undefined,
          }),
        });
      } else {
        await apiRequest('/vendors/register', {
          method: 'POST',
          token,
          body: JSON.stringify({
            legalName,
            displayName: displayNameOrTrade,
            slug,
            gstin: gstin || undefined,
            supportEmail: industryOrSupportEmail,
            websiteUrl,
            headquartersCity: city || undefined,
            headquartersState: state || undefined,
          }),
        });
      }
      await refreshSession();
      navigate('/account');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <Card className="space-y-6">
        <div>
          <Badge tone="brand">Tenant Onboarding</Badge>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Complete Your Organization Setup
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Choose whether you are registering an Indian manufacturing buyer company or applying as
            a SaaS vendor.
          </p>
        </div>

        {(principal.companyId || principal.vendorId) && (
          <StatusBanner
            status="ok"
            title="Organization already linked"
            description={`Your account is already linked to a ${principal.tenantType} workspace.`}
          />
        )}

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setAccountType('company')}
            className={`rounded-lg border p-3 text-left text-sm font-medium transition-colors ${
              accountType === 'company'
                ? 'border-brand-600 bg-brand-50 text-brand-700'
                : 'border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            Manufacturing Buyer Company
          </button>
          <button
            type="button"
            onClick={() => setAccountType('vendor')}
            className={`rounded-lg border p-3 text-left text-sm font-medium transition-colors ${
              accountType === 'vendor'
                ? 'border-brand-600 bg-brand-50 text-brand-700'
                : 'border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            SaaS Vendor Workspace
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Legal Entity Name *</label>
              <input
                required
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                placeholder={
                  accountType === 'company'
                    ? 'Bharat Forging Works Pvt. Ltd.'
                    : 'YantraERP Solutions Pvt. Ltd.'
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                {accountType === 'company' ? 'Trade Name' : 'Display Brand Name *'}
              </label>
              <input
                required={accountType === 'vendor'}
                value={displayNameOrTrade}
                onChange={(e) => setDisplayNameOrTrade(e.target.value)}
                placeholder={accountType === 'company' ? 'Bharat Forging' : 'YantraERP'}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {accountType === 'vendor' && (
            <div>
              <label className="block text-xs font-medium text-slate-700">Vendor URL Slug *</label>
              <input
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="yantra-erp-solutions"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                {accountType === 'company' ? 'Industry Sector *' : 'Support Email *'}
              </label>
              <input
                required
                type={accountType === 'vendor' ? 'email' : 'text'}
                value={industryOrSupportEmail}
                onChange={(e) => setIndustryOrSupportEmail(e.target.value)}
                placeholder={
                  accountType === 'company' ? 'Automotive & Forging' : 'support@yantraerp.in'
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">GSTIN (Optional)</label>
              <input
                value={gstin}
                onChange={(e) => setGstin(e.target.value.toUpperCase())}
                placeholder="27AABCB1234F1Z5"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">City *</label>
              <input
                required={accountType === 'company'}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Pune"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">State *</label>
              <input
                required={accountType === 'company'}
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="Maharashtra"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Website URL {accountType === 'vendor' ? '*' : '(Optional)'}
            </label>
            <input
              type="url"
              required={accountType === 'vendor'}
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://example.in"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? 'Submitting...' : 'Complete Registration'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
