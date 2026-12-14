import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { StatusBanner } from '../components/ui/StatusBanner';
import { useAuth } from '../features/auth/AuthContext';

export function LoginPage() {
  const navigate = useNavigate();
  const {
    firebaseReady,
    devMockEnabled,
    devPersonas,
    principal,
    signInWithEmail,
    signUpWithEmail,
    signInWithDevPersona,
    signOut,
  } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'signup') {
        await signUpWithEmail(email, password, fullName);
      } else {
        await signInWithEmail(email, password);
      }
      navigate('/account');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePersonaLogin(token: string) {
    setError(null);
    setSubmitting(true);
    try {
      await signInWithDevPersona(token);
      navigate('/account');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Dev persona sign-in failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-6 px-4 py-12 sm:px-6">
      <Card className="space-y-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={firebaseReady ? 'success' : 'warning'}>
              {firebaseReady ? 'Firebase Auth Ready' : 'Firebase Config Optional in Dev'}
            </Badge>
            {devMockEnabled && <Badge tone="brand">Local Dev Personas Enabled</Badge>}
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            {mode === 'signin' ? 'Sign in to SoftMart' : 'Create your SoftMart account'}
          </h1>
          <p className="text-sm text-slate-600">
            Access your manufacturing buyer company portal, vendor workspace, or platform console.
          </p>
        </div>

        {principal ? (
          <div className="space-y-4">
            <StatusBanner
              status="ok"
              title={`Signed in as ${principal.fullName}`}
              description={`${principal.email} · Role: ${principal.role} · Tenant: ${principal.tenantType}`}
            />
            <div className="flex flex-wrap gap-3">
              <Link to="/account" className="flex-1">
                <Button className="w-full">Open Account &amp; Tenant Console</Button>
              </Link>
              <Button variant="outline" onClick={() => void signOut()}>
                Sign out
              </Button>
            </div>
          </div>
        ) : (
          <>
            {!firebaseReady && (
              <StatusBanner
                status="degraded"
                title="Firebase Web SDK keys not set"
                description={
                  devMockEnabled
                    ? 'Use a Local Dev Persona below to test RBAC and tenant isolation immediately, or set VITE_FIREBASE_* in apps/web/.env.'
                    : 'Populate VITE_FIREBASE_* variables in apps/web/.env to enable interactive Firebase sign-in.'
                }
              />
            )}

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              {mode === 'signup' && (
                <div>
                  <label htmlFor="fullName" className="block text-sm font-medium text-slate-700">
                    Full Name
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Sneha Deshmukh"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
              )}

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                  Work Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="procurement@bharatforging.in"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

              <Button type="submit" className="w-full" disabled={!firebaseReady || submitting}>
                {submitting
                  ? 'Authenticating...'
                  : mode === 'signin'
                    ? 'Sign in with Firebase'
                    : 'Create Account'}
              </Button>

              <button
                type="button"
                onClick={() => setMode((m) => (m === 'signin' ? 'signup' : 'signin'))}
                className="w-full text-center text-xs font-medium text-brand-600 hover:underline"
              >
                {mode === 'signin'
                  ? 'New to SoftMart? Create an account'
                  : 'Already have an account? Sign in'}
              </button>
            </form>
          </>
        )}
      </Card>

      {devMockEnabled && !principal && devPersonas.length > 0 && (
        <Card className="space-y-4 border-brand-200 bg-brand-50/40">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Local Development Quick Sign-In
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Available only in local development (`ALLOW_DEV_MOCK_AUTH=true`). Tests RBAC and
              company/vendor tenant boundaries against `/api/v1`.
            </p>
          </div>
          <div className="space-y-2.5">
            {devPersonas.map((persona) => (
              <div
                key={persona.token}
                className="flex flex-col justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{persona.fullName}</p>
                  <p className="text-xs text-slate-600">
                    {persona.email} · <span className="font-medium">{persona.role}</span>
                  </p>
                  <p className="text-[11px] text-slate-500">{persona.tenantLabel}</p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={submitting}
                  onClick={() => void handlePersonaLogin(persona.token)}
                >
                  Use Persona
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
