import { CompanyMemberSummary, UserRole } from '@softmart/contracts';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { StatusBanner } from '../../components/ui/StatusBanner';
import { useAuth } from '../../features/auth/AuthContext';
import { apiRequest } from '../../lib/api-client';
import { CustomerPortalLayout } from './CustomerPortalLayout';

export function CustomerTeamPage() {
  const { principal, getIdToken } = useAuth();
  const [members, setMembers] = useState<CompanyMemberSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [role, setRole] = useState<UserRole.CUSTOMER_ADMIN | UserRole.CUSTOMER_MEMBER>(
    UserRole.CUSTOMER_MEMBER,
  );
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const loadMembers = useCallback(async () => {
    if (!principal?.companyId) {
      setLoading(false);
      return;
    }
    const token = await getIdToken();
    if (!token) return;
    setLoading(true);
    try {
      const res = await apiRequest<CompanyMemberSummary[]>(
        `/companies/${principal.companyId}/members`,
        { token },
      );
      setMembers(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load company members.');
    } finally {
      setLoading(false);
    }
  }, [getIdToken, principal?.companyId]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  async function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!principal?.companyId) return;
    setError(null);
    setActionMessage(null);
    try {
      const token = await getIdToken();
      await apiRequest(`/companies/${principal.companyId}/members`, {
        method: 'POST',
        token,
        body: JSON.stringify({
          email,
          fullName,
          jobTitle: jobTitle || undefined,
          role,
        }),
      });
      setEmail('');
      setFullName('');
      setJobTitle('');
      setActionMessage('Company member invited and linked.');
      await loadMembers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not invite member.');
    }
  }

  return (
    <CustomerPortalLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Company Team &amp; Access</h1>
          <p className="text-sm text-slate-600">
            Manage manufacturing plant stakeholders who can evaluate software and track subscriptions.
          </p>
        </div>

        {actionMessage && (
          <StatusBanner status="ok" title="Team updated" description={actionMessage} />
        )}
        {error && <StatusBanner status="error" title="Error" description={error} />}

        {principal?.role === UserRole.CUSTOMER_ADMIN && principal.companyId && (
          <Card>
            <h2 className="mb-4 text-base font-semibold text-slate-900">Invite Team Member</h2>
            <form onSubmit={(e) => void handleInvite(e)} className="grid gap-3 sm:grid-cols-4">
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="plant.it@company.in"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="Job Title (optional)"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
                <select
                  value={role}
                  onChange={(e) =>
                    setRole(
                      e.target.value as UserRole.CUSTOMER_ADMIN | UserRole.CUSTOMER_MEMBER,
                    )
                  }
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs"
                >
                  <option value={UserRole.CUSTOMER_MEMBER}>Member</option>
                  <option value={UserRole.CUSTOMER_ADMIN}>Admin</option>
                </select>
                <Button type="submit" size="sm">
                  Invite
                </Button>
              </div>
            </form>
          </Card>
        )}

        {loading ? (
          <Card className="h-40 animate-pulse bg-slate-100" />
        ) : (
          <Card className="divide-y divide-slate-200 p-0">
            {members.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-600">No members loaded.</p>
            ) : (
              members.map((member) => (
                <div key={member.id} className="flex items-center justify-between px-6 py-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{member.fullName}</p>
                    <p className="text-xs text-slate-500">
                      {member.email} · {member.jobTitle ?? 'Team Member'}
                    </p>
                  </div>
                  <Badge tone="brand">{member.role}</Badge>
                </div>
              ))
            )}
          </Card>
        )}
      </div>
    </CustomerPortalLayout>
  );
}
