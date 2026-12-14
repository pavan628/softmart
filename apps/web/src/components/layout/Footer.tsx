import { SOFTMART_OWNER } from '@softmart/contracts';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div>
          <p className="font-semibold text-slate-700">SoftMart B2B SaaS Marketplace</p>
          <p className="mt-1">
            Owned and operated by {SOFTMART_OWNER} · Built for Indian Manufacturing Enterprises.
          </p>
        </div>
        <p>© {new Date().getFullYear()} {SOFTMART_OWNER}. All rights reserved.</p>
      </div>
    </footer>
  );
}
