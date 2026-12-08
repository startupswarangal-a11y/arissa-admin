import { useCallback, useEffect, useState } from 'react';
import { Banknote, Inbox } from 'lucide-react';
import { listPayments } from '@/lib/api';
import {
  customerName,
  formatDateTime,
  formatINR,
  paymentModeLabel,
  paymentStateMeta,
} from '@/lib/format';
import type { AdminPayment } from '@/lib/types';
import { Badge, Card, EmptyState, ErrorState, PageHeader, Pagination } from '@/components/ui';

const PAGE_SIZE = 20;

const TABS = [
  { value: '', label: 'All' },
  { value: 'paid', label: 'Paid' },
  { value: 'unpaid', label: 'Unpaid' },
] as const;

export function PaymentsPage() {
  const [items, setItems] = useState<AdminPayment[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState('');

  const load = useCallback(
    async (p: number) => {
      setLoading(true);
      setError(null);
      try {
        const res = await listPayments({
          page: p,
          limit: PAGE_SIZE,
          status: status || undefined,
        });
        setItems(res.items);
        setTotal(res.total);
        setHasMore(res.hasMore);
        setPage(p);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load payments.');
      } finally {
        setLoading(false);
      }
    },
    [status]
  );

  useEffect(() => {
    load(1);
  }, [load]);

  const paidTotal = items
    .filter((t) => t.paymentState === 'paid')
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

  return (
    <div>
      <PageHeader
        title="Payments"
        subtitle={total > 0 ? `${total} payment record${total === 1 ? '' : 's'}` : 'Payment records'}
      />

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 px-5 py-3">
          <div className="flex gap-1.5">
            {TABS.map((t) => (
              <button
                key={t.value}
                onClick={() => setStatus(t.value)}
                className={`focus-ring rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-all ${
                  status === t.value
                    ? 'bg-brand-600 text-white shadow-soft'
                    : 'bg-ink-100 text-ink-600 hover:bg-ink-200/70'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          {status === 'paid' && paidTotal > 0 && (
            <p className="tabular text-[13px] text-ink-500">
              On this page:{' '}
              <span className="font-600 text-emerald-700">{formatINR(paidTotal)}</span>
            </p>
          )}
        </div>

        {error && !loading ? (
          <ErrorState message={error} onRetry={() => load(page)} />
        ) : loading && items.length === 0 ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="skeleton h-9 w-9 rounded-full" />
                <div className="flex-1">
                  <div className="skeleton h-4 w-36" />
                  <div className="skeleton mt-2 h-3 w-24" />
                </div>
                <div className="skeleton h-4 w-16" />
                <div className="skeleton h-6 w-20 rounded-full" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Banknote size={20} />}
            title="No payment records"
            message={
              status
                ? `No ${status} payments right now.`
                : 'Payments will appear here as orders come in.'
            }
          />
        ) : (
          <>
            <ul className="divide-y divide-ink-100">
              {items.map((t) => {
                const meta = paymentStateMeta(t.paymentState);
                const paid = t.paymentState === 'paid';
                return (
                  <li
                    key={t.id}
                    className="flex flex-wrap items-center gap-4 px-5 py-4 transition-colors hover:bg-ink-50/60"
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                        paid ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                      }`}
                    >
                      <Banknote size={17} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-600 text-ink-900">
                        {customerName(t)}
                      </p>
                      <p className="text-xs text-ink-400">
                        Order {t.orderId ?? t.order?.id ?? '—'} ·{' '}
                        {formatDateTime(t.paidAt ?? t.createdAt)}
                      </p>
                    </div>
                    <div className="hidden text-right sm:block">
                      <p className="text-xs text-ink-400">Method</p>
                      <p className="text-[13px] font-medium text-ink-700">
                        {paymentModeLabel(t.paymentMode)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="tabular text-[14px] font-600 text-ink-900">
                        {formatINR(t.amount)}
                        {t.currency && (
                          <span className="ml-1 text-[11px] font-normal text-ink-400">
                            {t.currency}
                          </span>
                        )}
                      </p>
                    </div>
                    <Badge tone={meta.tone} dot={paid}>
                      {meta.label}
                    </Badge>
                  </li>
                );
              })}
            </ul>
            <Pagination page={page} hasMore={hasMore} onChange={load} label="Page" />
          </>
        )}
      </Card>
    </div>
  );
}
