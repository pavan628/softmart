import { CustomerReviewItem, NotificationsListResponse } from '@softmart/contracts';
import { Star } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { StatusBanner } from '../../components/ui/StatusBanner';
import { useAuth } from '../../features/auth/AuthContext';
import { apiRequest } from '../../lib/api-client';
import { CustomerPortalLayout } from './CustomerPortalLayout';

export function CustomerReviewsPage() {
  const { getIdToken } = useAuth();
  const [reviews, setReviews] = useState<CustomerReviewItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationsListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const token = await getIdToken();
    if (!token) return;
    setLoading(true);
    try {
      const [revRes, notifRes] = await Promise.all([
        apiRequest<CustomerReviewItem[]>('/reviews/my', { token }),
        apiRequest<NotificationsListResponse>('/notifications', { token }),
      ]);
      setReviews(revRes);
      setNotifications(notifRes);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load reviews & notifications.');
    } finally {
      setLoading(false);
    }
  }, [getIdToken]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleMarkAllRead() {
    const token = await getIdToken();
    if (!token) return;
    await apiRequest('/notifications/read-all', { method: 'POST', token });
    await loadData();
  }

  return (
    <CustomerPortalLayout>
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold text-slate-900">Your Product Reviews</h1>
            <Badge tone="neutral">{reviews.length}</Badge>
          </div>

          {loading ? (
            <Card className="h-40 animate-pulse bg-slate-100" />
          ) : error ? (
            <StatusBanner status="error" title="Unavailable" description={error} />
          ) : reviews.length === 0 ? (
            <Card className="py-8 text-center text-sm text-slate-600">
              No reviews submitted by your company yet.
            </Card>
          ) : (
            <div className="space-y-3">
              {reviews.map((review) => (
                <Card key={review.id} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Link
                      to={`/products/${review.productSlug}`}
                      className="text-sm font-bold text-slate-900 hover:text-brand-600"
                    >
                      {review.productName}
                    </Link>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {review.rating}/5
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-800">{review.title}</p>
                  <p className="text-xs text-slate-600">{review.body}</p>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">Notifications</h2>
            {notifications && notifications.unreadCount > 0 && (
              <Button variant="outline" size="sm" onClick={() => void handleMarkAllRead()}>
                Mark All Read ({notifications.unreadCount})
              </Button>
            )}
          </div>

          {loading ? (
            <Card className="h-40 animate-pulse bg-slate-100" />
          ) : !notifications || notifications.items.length === 0 ? (
            <Card className="py-8 text-center text-sm text-slate-600">
              You have no notifications yet.
            </Card>
          ) : (
            <div className="space-y-3">
              {notifications.items.map((item) => (
                <Card key={item.id} className={item.isRead ? 'opacity-75' : 'border-brand-200'}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                    <Badge tone={item.isRead ? 'neutral' : 'brand'}>
                      {item.isRead ? 'Read' : 'New'}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{item.body}</p>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </CustomerPortalLayout>
  );
}
