import { PublicVendorProfile } from '@softmart/contracts';
import { ExternalLink, MapPin, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ProductCard } from '../components/marketplace/ProductCard';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { StatusBanner } from '../components/ui/StatusBanner';
import { apiRequest } from '../lib/api-client';

export function VendorProfilePage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const [vendor, setVendor] = useState<PublicVendorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest<PublicVendorProfile>(`/vendors/public/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (active) {
          setVendor(res);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load vendor profile.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <Card className="h-56 animate-pulse bg-slate-100" />
      </div>
    );
  }

  if (error || !vendor) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-12 sm:px-6">
        <StatusBanner
          status="error"
          title="Vendor profile unavailable"
          description={error ?? 'Vendor not found.'}
        />
        <Link to="/catalogue">
          <Button variant="outline" size="sm">
            Back to Catalogue
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <Badge tone="success">
              <ShieldCheck className="mr-1 h-3.5 w-3.5" />
              Verified SoftMart Vendor
            </Badge>
            <h1 className="text-3xl font-bold text-slate-900">{vendor.displayName}</h1>
            <p className="text-xs text-slate-500">Legal Entity: {vendor.legalName}</p>
          </div>

          <a href={vendor.websiteUrl} target="_blank" rel="noopener noreferrer">
            <Button variant="outline" size="sm">
              Vendor Website
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </a>
        </div>

        {vendor.description && (
          <p className="max-w-3xl text-sm leading-relaxed text-slate-700">{vendor.description}</p>
        )}

        <div className="flex flex-wrap gap-6 border-t border-slate-100 pt-3 text-xs text-slate-600">
          {(vendor.headquartersCity || vendor.headquartersState) && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-slate-400" />
              {[vendor.headquartersCity, vendor.headquartersState].filter(Boolean).join(', ')}
            </span>
          )}
          <span>Support: {vendor.supportEmail}</span>
        </div>
      </Card>

      <div className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">
          Published Software ({vendor.products.length})
        </h2>
        {vendor.products.length === 0 ? (
          <Card className="py-8 text-center text-sm text-slate-600">
            No published software products listed yet.
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {vendor.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
