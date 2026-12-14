import { UserRole } from '@softmart/contracts';
import { BarChart3, IndianRupee, LayoutDashboard, Package, Users } from 'lucide-react';
import { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { StatusBanner } from '../../components/ui/StatusBanner';
import { useAuth } from '../../features/auth/AuthContext';

const VENDOR_NAV = [
  { to: '/vendor', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/vendor/products', label: 'Products & Plans', icon: Package, end: false },
  { to: '/vendor/leads', label: 'Demo Leads', icon: Users, end: false },
  { to: '/vendor/subscriptions', label: 'Subscriptions', icon: BarChart3, end: false },
  { to: '/vendor/commissions', label: 'Commissions', icon: IndianRupee, end: false },
];

export function VendorPortalLayout({ children }: { children: ReactNode }) {
  const { principal } = useAuth();

  if (!principal) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Card className="space-y-4">
          <h1 className="text-xl font-bold text-slate-900">Vendor Sign-In Required</h1>
          <p className="text-sm text-slate-600">
            Sign in with a vendor account (`VENDOR_ADMIN` or `VENDOR_MEMBER`) to access the Vendor
            Portal.
          </p>
          <Link to="/login">
            <Button>Go to Sign In</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const isVendorRole =
    principal.role === UserRole.VENDOR_ADMIN || principal.role === UserRole.VENDOR_MEMBER;

  if (!isVendorRole) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Card className="space-y-4">
          <StatusBanner
            status="degraded"
            title="Vendor workspace required"
            description={`Your current role is ${principal.role}. Register a SaaS vendor workspace or sign in as a vendor persona.`}
          />
          <div className="flex gap-3">
            {!principal.companyId && (
              <Link to="/onboarding">
                <Button size="sm">Register as Vendor</Button>
              </Link>
            )}
            <Link to="/account">
              <Button variant="outline" size="sm">
                Account Console
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center gap-2 border-b border-slate-200 pb-4">
        {VENDOR_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-600 text-white'
                    : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          );
        })}
      </div>

      {children}
    </div>
  );
}
