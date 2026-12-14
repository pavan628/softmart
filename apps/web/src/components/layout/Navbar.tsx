import { UserRole } from '@softmart/contracts';
import { Factory, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { useCompare } from '../../features/compare/CompareContext';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

export function Navbar() {
  const { principal, signOut } = useAuth();
  const { slugs } = useCompare();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white">
            <Factory className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-slate-900">SoftMart</span>
            <span className="hidden text-xs text-slate-500 sm:block">
              by Datainseek Technologies
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <Link to="/" className="text-sm font-medium text-slate-600 hover:text-slate-900">
            Home
          </Link>
          <Link
            to="/catalogue"
            className="text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            Catalogue
          </Link>
          <Link
            to="/compare"
            className="text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            Compare{slugs.length > 0 ? ` (${slugs.length})` : ''}
          </Link>
          {principal &&
            (principal.role === UserRole.VENDOR_ADMIN ||
              principal.role === UserRole.VENDOR_MEMBER) && (
              <Link
                to="/vendor"
                className="text-sm font-medium text-brand-600 hover:text-brand-700"
              >
                Vendor Portal
              </Link>
            )}
          {principal &&
            (principal.role === UserRole.CUSTOMER_ADMIN ||
              principal.role === UserRole.CUSTOMER_MEMBER) && (
              <Link
                to="/customer"
                className="text-sm font-medium text-brand-600 hover:text-brand-700"
              >
                Customer Portal
              </Link>
            )}
          {principal && (
            <Link
              to="/account"
              className="text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              Account Console
            </Link>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {principal ? (
            <>
              <Badge tone="brand">{principal.role}</Badge>
              <Link to="/account" className="text-xs font-medium text-slate-700 hover:underline">
                {principal.email}
              </Link>
              <Button variant="outline" size="sm" onClick={() => void signOut()}>
                Sign out
              </Button>
            </>
          ) : (
            <Link to="/login">
              <Button size="sm">Sign in</Button>
            </Link>
          )}
        </div>

        <button
          type="button"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          onClick={() => setMobileOpen((open) => !open)}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="text-sm font-medium text-slate-700"
            >
              Home
            </Link>
            <Link
              to="/catalogue"
              onClick={() => setMobileOpen(false)}
              className="text-sm font-medium text-slate-700"
            >
              Catalogue
            </Link>
            <Link
              to="/compare"
              onClick={() => setMobileOpen(false)}
              className="text-sm font-medium text-slate-700"
            >
              Compare{slugs.length > 0 ? ` (${slugs.length})` : ''}
            </Link>
            {principal && (
              <Link
                to="/account"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-slate-700"
              >
                Account Console
              </Link>
            )}
            <Link to="/login" onClick={() => setMobileOpen(false)}>
              <Button className="w-full" size="sm">
                {principal ? 'Account' : 'Sign in'}
              </Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
