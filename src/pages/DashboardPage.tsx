import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  ChevronLeft,
  ChevronRight,
  Clock,
  Inbox,
  Loader2,
  Package,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { getDashboard } from '@/lib/api';
import { ApiError } from '@/lib/api';
import {
  customerName,
  formatDateTime,
  formatINR,
  formatNumber,
  orderStatusMeta,
  paymentStateMeta,
  paymentModeLabel,
  paymentStatusMeta,
  timeAgo,
} from '@/lib/format';
import type { DashboardData } from '@/lib/types';
import { Badge, Card, ErrorState, PageHeader } from '@/components/ui';
import { WeeklyChart } from '@/components/WeeklyChart';

export function DashboardPage({ email }: { email: string | null }) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (p: number, silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const d = await getDashboard(p);
        setData(d);
      } catch (err) {
        setError(
          err instanceof ApiError && err.status === 403
            ? 'This account does not have admin access.'
            : err instanceof Error
              ? err.message
              : 'Could not load the dashboard.'
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    load(page);
  }, [load, page]);

  const s = data?.summary;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div>
      <PageHeader
        title={`${greeting}${email ? ', ' + email.split('@')[0] : ''}`}
        subtitle="Here's how the store is doing today."
        actions={
          <button
            onClick={() => load(page)}
            className="focus-ring inline-flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[13px] font-medium text-ink-600 shadow-soft transition-colors hover:bg-ink-50"
          >
            <Clock size={14} />
            Refresh
          </button>
        }
      />

      {error && !loading ? (
        <Card>
          <ErrorState message={error} onRetry={() => load(page)} />
        </Card>
      ) : loading && !data ? (
        <LoadingSkeleton />
      ) : data ? (
        <div className="space-y-6">
          {/* Summary cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              icon={Banknote}
              label="Total income"
              value={formatINR(s?.totalIncome)}
              tone="brand"
              hint="Paid orders only"
            />
            <SummaryCard
              icon={Package}
              label="Products"
              value={formatNumber(s?.totalProducts)}
              tone="sky"
            />
            <SummaryCard
              icon={ShoppingBag}
              label="New orders"
              value={formatNumber(s?.newOrders)}
              tone="amber"
            />
            <div className="grid grid-cols-2 gap-4 sm:col-span-2 xl:col-span-1">
              <SummaryCard
                icon={Clock}
                label="Pending"
                value={formatNumber(s?.pendingOrders)}
                tone="rose"
                compact
              />
              <SummaryCard
                icon={Truck}
                label="Dispatched"
                value={formatNumber(s?.dispatchedOrders)}
                tone="emerald"
                compact
              />
            </div>
          </div>

          {/* Weekly chart */}
          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-600 text-ink-900">This week</h2>
                <p className="mt-0.5 text-[13px] text-ink-500">
                  Income across the last seven days
                </p>
              </div>
              <Badge tone="green" dot>
                Live
              </Badge>
            </div>
            <WeeklyChart data={data.weeklyGraph} />
          </Card>

          {/* Recent lists */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <RecentOrders
              data={data}
              page={page}
              onPage={setPage}
              loading={loading}
            />
            <RecentTransactions data={data} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

const toneMap: Record<string, { iconBg: string; iconFg: string }> = {
  brand: { iconBg: 'bg-brand-50', iconFg: 'text-brand-600' },
  sky: { iconBg: 'bg-sky-50', iconFg: 'text-sky-600' },
  amber: { iconBg: 'bg-amber-50', iconFg: 'text-amber-600' },
  rose: { iconBg: 'bg-rose-50', iconFg: 'text-rose-600' },
  emerald: { iconBg: 'bg-emerald-50', iconFg: 'text-emerald-600' },
};

function SummaryCard({
  icon: Icon,
  label,
  value,
  tone,
  hint,
  compact = false,
}: {
  icon: typeof Banknote;
  label: string;
  value: string;
  tone: keyof typeof toneMap;
  hint?: string;
  compact?: boolean;
}) {
  const t = toneMap[tone];
  return (
    <Card className="group p-5 transition-shadow duration-200 hover:shadow-pop">
      <div className="flex items-start justify-between gap-3">
        <div className={compact ? 'min-w-0' : ''}>
          <p className="text-[13px] font-medium text-ink-500">{label}</p>
          <p className="tabular mt-1.5 font-display text-2xl font-700 tracking-tight text-ink-900">
            {value}
          </p>
          {hint && <p className="mt-1 text-xs text-ink-400">{hint}</p>}
        </div>
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${t.iconBg} ${t.iconFg} transition-transform duration-200 group-hover:scale-105`}
        >
          <Icon size={18} />
        </span>
      </div>
    </Card>
  );
}

function RecentOrders({
  data,
  page,
  onPage,
  loading,
}: {
  data: DashboardData;
  page: number;
  onPage: (p: number) => void;
  loading: boolean;
}) {
  const orders = data.recentOrders.items ?? [];
  const hasMore = data.recentOrders.hasMore ?? false;
  return (
    <Card>
      <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
        <h2 className="text-sm font-600 text-ink-900">Recent orders</h2>
        {loading && <Loader2 size={14} className="animate-spin text-ink-400" />}
      </div>
      {orders.length === 0 ? (
        <EmptyMini icon={Inbox} text="No orders yet." />
      ) : (
        <ul className="divide-y divide-ink-100">
          {orders.map((o) => {
            const meta = o.status ? orderStatusMeta[o.status] : undefined;
            const pay = o.paymentStatus ? paymentStatusMeta[o.paymentStatus] : undefined;
            return (
              <li
                key={o.id}
                className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-ink-50/60"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[11px] font-700 text-brand-700">
                  {initials(customerName(o))}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-ink-800">
                    {customerName(o)}
                  </p>
                  <p className="text-xs text-ink-400">{timeAgo(o.createdAt)}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="tabular text-[13px] font-600 text-ink-900">
                    {formatINR(o.amount ?? (o as { total?: number | string }).total)}
                  </span>
                  <div className="flex gap-1.5">
                    {meta && <Badge tone={meta.tone}>{meta.label}</Badge>}
                    {pay && o.paymentStatus !== 'paid' && (
                      <Badge tone={pay.tone}>{pay.label}</Badge>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {page > 1 && (
        <div className="flex items-center justify-between border-t border-ink-100 px-5 py-2.5">
          <button
            onClick={() => onPage(page - 1)}
            disabled={page <= 1}
            className="focus-ring inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-ink-500 hover:bg-ink-100 disabled:opacity-40"
          >
            <ChevronLeft size={14} /> Newer
          </button>
          <span className="tabular text-xs text-ink-400">Page {page}</span>
          <button
            onClick={() => onPage(page + 1)}
            disabled={!hasMore}
            className="focus-ring inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-ink-500 hover:bg-ink-100 disabled:opacity-40"
          >
            Older <ChevronRight size={14} />
          </button>
        </div>
      )}
    </Card>
  );
}

function RecentTransactions({ data }: { data: DashboardData }) {
  const txs = data.recentTransactions.items ?? [];
  return (
    <Card>
      <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
        <h2 className="text-sm font-600 text-ink-900">Recent transactions</h2>
        <Badge tone="gray">{formatNumber(data.recentTransactions.total)} total</Badge>
      </div>
      {txs.length === 0 ? (
        <EmptyMini icon={Banknote} text="No transactions yet." />
      ) : (
        <ul className="divide-y divide-ink-100">
          {txs.map((t) => {
            const meta = paymentStateMeta(t.paymentState);
            const amount = Number(t.amount ?? 0);
            const positive = t.paymentState === 'paid';
            return (
              <li
                key={t.id}
                className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-ink-50/60"
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                    positive ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                  }`}
                >
                  {positive ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-ink-800">
                    {customerName(t)}
                  </p>
                  <p className="text-xs text-ink-400">
                    {paymentModeLabel(t.paymentMode)} · {formatDateTime(t.createdAt)}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="tabular text-[13px] font-600 text-ink-900">
                    {formatINR(t.amount)}
                  </span>
                  <Badge tone={meta.tone}>{meta.label}</Badge>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function EmptyMini({ icon: Icon, text }: { icon: typeof Inbox; text: string }) {
  return (
    <div className="flex flex-col items-center py-12 text-center">
      <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-ink-100 text-ink-400">
        <Icon size={17} />
      </span>
      <p className="text-[13px] text-ink-500">{text}</p>
    </div>
  );
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="p-5">
            <div className="skeleton h-3.5 w-24" />
            <div className="skeleton mt-3 h-8 w-32" />
          </Card>
        ))}
      </div>
      <Card className="p-6">
        <div className="skeleton h-4 w-28" />
        <div className="skeleton mt-4 h-52 w-full" />
      </Card>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <Card key={i} className="p-5">
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, j) => (
                <div key={j} className="flex items-center gap-3">
                  <div className="skeleton h-9 w-9 rounded-full" />
                  <div className="flex-1">
                    <div className="skeleton h-3.5 w-32" />
                    <div className="skeleton mt-1.5 h-3 w-20" />
                  </div>
                  <div className="skeleton h-3.5 w-16" />
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
