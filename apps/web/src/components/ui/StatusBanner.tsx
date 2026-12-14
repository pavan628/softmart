import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

export function StatusBanner({
  status,
  title,
  description,
}: {
  status: 'loading' | 'ok' | 'degraded' | 'error';
  title: string;
  description: string;
}) {
  const styles =
    status === 'ok'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
      : status === 'loading'
        ? 'border-slate-200 bg-white text-slate-700'
        : status === 'degraded'
          ? 'border-amber-200 bg-amber-50 text-amber-900'
          : 'border-rose-200 bg-rose-50 text-rose-900';

  return (
    <div className={`flex items-start gap-3 rounded-xl border p-4 ${styles}`} role="status">
      <div className="mt-0.5 shrink-0">
        {status === 'loading' && <Loader2 className="h-5 w-5 animate-spin text-brand-600" />}
        {status === 'ok' && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}
        {(status === 'degraded' || status === 'error') && (
          <AlertCircle className="h-5 w-5 text-amber-600" />
        )}
      </div>
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-0.5 text-xs opacity-90">{description}</p>
      </div>
    </div>
  );
}
