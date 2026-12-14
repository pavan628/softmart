import { UserRole } from '@softmart/contracts';
import { Bell, CalendarClock, CreditCard, LayoutDashboard, Users } from 'lucide-react';
import { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { StatusBanner } from '../../components/ui/StatusBanner';
import { useAuth } from '../../features/auth/AuthContext';

const CUSTOMER_NAV = [
  { to: '/customer', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/customer/subscriptions', label: 'Subscriptions', icon: CreditCard, end: false },
  { to: '/customer/demos', label: 'Demo History', icon: CalendarClock, end: false },
  { to: '/customer/team', label: 'Company Team', icon: Users, end: false },
  { to: '/customer/reviews', label: 'Reviews & Alerts', icon: Bell, end: false },
];

export function CustomerPortalLayout({ children }: { children: ReactNode }) {
  const { principal } = useAuth();

  if (!principal) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Card className="space-y-4">
          <h1 className="text-xl font-bold text-slate-900">Buyer Sign-In Required</h1>
          <p className="text-sm text-slate-600">
            Sign in with a manufacturing buyer account (`CUSTOMER_ADMIN` or `CUSTOMER_MEMBER`) to
            access your Customer Portal.
          </p>
          <Link to="/login">
            <Button>Go to Sign In</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const isCustomerRole =
    principal.role === UserRole.CUSTOMER_ADMIN || principal.role === UserRole.CUSTOMER_MEMBER;

  if (!isCustomerRole) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Card className="space-y-4">
          <StatusBanner
            status="degraded"
            title="Customer workspace required"
            description={`Your current role is ${principal.role}. Sign in as a manufacturing buyer persona or register a company.`}
          />
          <Link to="/account">
            <Button variant="outline" size="sm">
              Back to Account Console
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  if (!principal.companyId && !principal.role.startsWith('CUSTOMER_')) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Card className="space-y-4">
          <StatusBanner
            status="degraded"
            title="Buyer company onboarding required"
            description="Complete manufacturing company registration to manage subscriptions and demos."
          />
          <Link to="/onboarding">
            <Button size="sm">Register Buyer Company</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center gap-2 border-b border-slate-200 pb-4">
        {CUSTOMER_NAV.map((item) => {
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
