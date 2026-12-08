import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, Inbox, Loader2, ShoppingBag } from 'lucide-react';
import { listOrders } from '@/lib/api';
import {
  customerName,
  formatDateTime,
  formatINR,
  orderStatusMeta,
  paymentModeLabel,
  paymentStatusMeta,
} from '@/lib/format';
import type { AdminOrder } from '@/lib/types';
import { Badge, Card, EmptyState, ErrorState, PageHeader, Pagination } from '@/components/ui';

const PAGE_SIZE = 20;

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'fulfilled', label: 'Fulfilled' },
  { value: 'paid', label: 'Paid' },
  { value: 'created', label: 'Creating' },
  { value: 'old', label: 'Older than 30 days' },
  { value: 'cod', label: 'COD' },
] as const;

const STATUSES = ['new', 'payment_pending', 'dispatched', 'cancelled', 'expired'] as const;
const PAYMENT_STATUSES = [
  'creating',
  'pending',
  'paid',
  'not_required',
  'expired',
  'cancelled',
  'refunded',
] as const;

export function OrdersPage() {
  const [items, setItems] = useState<AdminOrder[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const [status, setStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [paymentMode, setPaymentMode] = useState('');
  const [selected, setSelected] = useState<AdminOrder | null>(null);

  const load = useCallback(
    async (p: number, silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const res = await listOrders({
          page: p,
          limit: PAGE_SIZE,
          filter: filter || undefined,
          status: status || undefined,
          paymentStatus: paymentStatus || undefined,
          paymentMode: paymentMode || undefined,
        });
        setItems(res.items);
        setTotal(res.total);
        setHasMore(res.hasMore);
        setPage(p);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load orders.');
      } finally {
        setLoading(false);
      }
    },
    [filter, status, paymentStatus, paymentMode]
  );

  useEffect(() => {
    load(1);
  }, [load]);

  const activeFilterCount =
    (filter ? 1 : 0) + (status ? 1 : 0) + (paymentStatus ? 1 : 0) + (paymentMode ? 1 : 0);

  return (
    <div>
      <PageHeader
        title="Orders"
        subtitle={total > 0 ? `${total} order${total === 1 ? '' : 's'}` : 'Customer orders'}
      />

      <Card className="relative">
        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 border-b border-ink-100 px-5 py-3">
          <div className="flex flex-wrap gap-1.5">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                onClick={() => setFilter(f.value)}
                className={`focus-ring rounded-full px-3 py-1.5 text-[12px] font-medium transition-all ${
                  filter === f.value
                    ? 'bg-brand-600 text-white shadow-soft'
                    : 'bg-ink-100 text-ink-600 hover:bg-ink-200/70'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Select
              value={status}
              onChange={setStatus}
              placeholder="Status"
              options={STATUSES.map((s) => ({
                value: s,
                label: orderStatusMeta[s]?.label ?? s,
              }))}
            />
            <Select
              value={paymentStatus}
              onChange={setPaymentStatus}
              placeholder="Payment"
              options={PAYMENT_STATUSES.map((s) => ({
                value: s,
                label: paymentStatusMeta[s]?.label ?? s,
              }))}
            />
            <input
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value)}
              placeholder="Payment method"
              className="focus-ring w-36 rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-[12px] placeholder-ink-400 hover:border-ink-300 focus:border-brand-500"
            />
            {activeFilterCount > 0 && (
              <button
                onClick={() => {
                  setFilter('');
                  setStatus('');
                  setPaymentStatus('');
                  setPaymentMode('');
                }}
                className="focus-ring rounded-lg px-2 py-1 text-[12px] font-medium text-brand-700 hover:bg-brand-50"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {error && !loading ? (
          <ErrorState message={error} onRetry={() => load(page)} />
        ) : loading && items.length === 0 ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="skeleton h-4 w-24" />
                <div className="skeleton h-4 w-36" />
                <div className="skeleton ml-auto h-4 w-16" />
                <div className="skeleton h-6 w-24 rounded-full" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Inbox size={20} />}
            title="No orders found"
            message={
              activeFilterCount > 0
                ? 'No orders match these filters. Try widening them.'
                : 'Orders will appear here once customers start checking out.'
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
                <thead>
                  <tr className="border-b border-ink-100 text-[11px] font-600 uppercase tracking-wide text-ink-400">
                    <th className="px-5 py-2.5">Order</th>
                    <th className="px-4 py-2.5">Customer</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                    <th className="px-4 py-2.5">Payment</th>
                    <th className="px-5 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {items.map((o) => {
                    const oMeta = o.status ? orderStatusMeta[o.status] : undefined;
                    const pMeta = o.paymentStatus ? paymentStatusMeta[o.paymentStatus] : undefined;
                    return (
                      <tr
                        key={o.id}
                        onClick={() => setSelected(o)}
                        className="cursor-pointer transition-colors hover:bg-ink-50/70"
                      >
                        <td className="px-5 py-3">
                          <p className="font-mono text-[12px] font-600 text-ink-900">
                            #{shortId(o.id)}
                          </p>
                          <p className="text-xs text-ink-400">{formatDateTime(o.createdAt)}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-[13px] font-medium text-ink-800">
                            {customerName(o)}
                          </p>
                          <p className="text-xs text-ink-400">
                            {o.email ?? o.customer?.email ?? paymentModeLabel(o.paymentMode)}
                          </p>
                        </td>
                        <td className="tabular px-4 py-3 text-right text-[13px] font-600 text-ink-900">
                          {formatINR(o.amount ?? o.total)}
                        </td>
                        <td className="px-4 py-3">
                          {pMeta ? <Badge tone={pMeta.tone}>{pMeta.label}</Badge> : '—'}
                        </td>
                        <td className="px-5 py-3">
                          {oMeta ? <Badge tone={oMeta.tone} dot>{oMeta.label}</Badge> : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination
              page={page}
              hasMore={hasMore}
              onChange={(p) => load(p)}
              label="Page"
            />
          </>
        )}
        {loading && items.length > 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-start justify-center pt-4">
            <span className="flex items-center gap-2 rounded-full bg-ink-900/80 px-3 py-1.5 text-xs text-white">
              <Loader2 size={12} className="animate-spin" />
              Updating
            </span>
          </div>
        )}
      </Card>

      {selected && (
        <OrderDrawer
          order={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}

function Select({
  value,
  onChange,
  placeholder,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`focus-ring appearance-none rounded-lg border bg-white py-1.5 pl-3 pr-8 text-[12px] transition-colors hover:border-ink-300 ${
          value ? 'border-brand-400 bg-brand-50/60 font-medium text-brand-800' : 'border-ink-200 text-ink-600'
        }`}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={13}
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-400"
      />
    </div>
  );
}

function shortId(id: string): string {
  return id.length > 10 ? id.slice(0, 10) : id;
}

function OrderDrawer({ order, onClose }: { order: AdminOrder; onClose: () => void }) {
  const lineItems = order.items ?? order.lineItems ?? [];
  const subtotal = useMemo(() => {
    const amount = order.amount ?? order.total;
    return typeof amount === 'string' ? Number(amount) : (amount ?? 0);
  }, [order]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const oMeta = order.status ? orderStatusMeta[order.status] : undefined;
  const pMeta = order.paymentStatus ? paymentStatusMeta[order.paymentStatus] : undefined;

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-ink-950/40 backdrop-blur-[2px] animate-fade-in" onClick={onClose} />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-pop animate-fade-in sm:border-l sm:border-ink-200">
        <div className="flex items-center justify-between border-b border-ink-100 px-6 py-4">
          <div>
            <h2 className="font-display text-base font-600 text-ink-900">
              Order #{shortId(order.id)}
            </h2>
            <p className="text-xs text-ink-400">{formatDateTime(order.createdAt)}</p>
          </div>
          <button
            onClick={onClose}
            className="focus-ring rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-ink-700"
            aria-label="Close"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <div className="flex flex-wrap gap-2">
            {oMeta && <Badge tone={oMeta.tone} dot>{oMeta.label}</Badge>}
            {pMeta && <Badge tone={pMeta.tone}>{pMeta.label}</Badge>}
            {order.paymentMode && (
              <Badge tone="gray">{paymentModeLabel(order.paymentMode)}</Badge>
            )}
          </div>

          <section className="mt-6">
            <h3 className="text-[11px] font-600 uppercase tracking-wide text-ink-400">Customer</h3>
            <div className="mt-2.5 space-y-1">
              <p className="text-sm font-600 text-ink-900">{customerName(order)}</p>
              {(order.email ?? order.customer?.email) && (
                <p className="text-[13px] text-ink-500">{order.email ?? order.customer?.email}</p>
              )}
              {(order.customer?.phone ?? undefined) && (
                <p className="text-[13px] text-ink-500">{order.customer?.phone}</p>
              )}
            </div>
          </section>

          <section className="mt-6">
            <h3 className="text-[11px] font-600 uppercase tracking-wide text-ink-400">Items</h3>
            {lineItems.length === 0 ? (
              <p className="mt-2.5 text-[13px] text-ink-400">No line items in this record.</p>
            ) : (
              <ul className="mt-2.5 space-y-2.5">
                {lineItems.map((li, i) => (
                  <li key={li.id ?? i} className="flex items-center justify-between gap-3 text-[13px]">
                    <span className="min-w-0 flex-1 truncate text-ink-700">
                      <span className="tabular mr-2 text-ink-400">×{li.quantity ?? 1}</span>
                      {li.name ?? li.productName ?? 'Item'}
                    </span>
                    <span className="tabular font-600 text-ink-900">
                      {formatINR(li.amount ?? li.price)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="border-t border-ink-100 px-6 py-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-ink-500">Order total</span>
            <span className="tabular font-display text-xl font-700 text-ink-900">
              {formatINR(subtotal)}
              {order.currency && (
                <span className="ml-1 text-xs font-normal text-ink-400">{order.currency}</span>
              )}
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}
