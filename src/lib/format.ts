import type { OrderStatus, PaymentStatus } from './types';

export function formatINR(value: number | string | undefined | null): string {
  const n = typeof value === 'string' ? Number(value) : (value ?? 0);
  if (!Number.isFinite(n)) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: n % 1 === 0 ? 0 : 2,
  }).format(n);
}

export function formatNumber(value: number | undefined | null): string {
  if (value === undefined || value === null || !Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-IN').format(value);
}

export function formatDate(iso: string | undefined | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateTime(iso: string | undefined | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function shortDay(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 5);
  return d.toLocaleDateString('en-IN', { weekday: 'short' });
}

export function timeAgo(iso: string | undefined | null): string {
  if (!iso) return '—';
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '—';
  const diff = Date.now() - then;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(iso);
}

export const orderStatusMeta: Record<
  string,
  { label: string; tone: 'blue' | 'green' | 'amber' | 'red' | 'gray' | 'violet' }
> = {
  new: { label: 'New', tone: 'blue' },
  payment_pending: { label: 'Payment pending', tone: 'amber' },
  dispatched: { label: 'Dispatched', tone: 'green' },
  cancelled: { label: 'Cancelled', tone: 'red' },
  expired: { label: 'Expired', tone: 'gray' },
};

export const paymentStatusMeta: Record<
  string,
  { label: string; tone: 'blue' | 'green' | 'amber' | 'red' | 'gray' | 'violet' }
> = {
  creating: { label: 'Creating', tone: 'gray' },
  pending: { label: 'Pending', tone: 'amber' },
  paid: { label: 'Paid', tone: 'green' },
  not_required: { label: 'Not required', tone: 'violet' },
  expired: { label: 'Expired', tone: 'red' },
  cancelled: { label: 'Cancelled', tone: 'red' },
  refunded: { label: 'Refunded', tone: 'blue' },
};

export function paymentStateMeta(
  state: string | undefined
): { label: string; tone: 'blue' | 'green' | 'amber' | 'red' | 'gray' | 'violet' } {
  if (state === 'paid') return paymentStatusMeta.paid;
  if (state === 'refunded') return paymentStatusMeta.refunded;
  if (state === 'not_required') return paymentStatusMeta.not_required;
  return { label: 'Unpaid', tone: 'amber' };
}

export function paymentModeLabel(mode: string | null | undefined): string {
  if (!mode) return '—';
  const map: Record<string, string> = {
    upi: 'UPI',
    card: 'Card',
    cod: 'Cash on delivery',
    netbanking: 'Net banking',
    wallet: 'Wallet',
  };
  return map[mode.toLowerCase()] ?? mode.toUpperCase();
}

export function customerName(
  record: { customerName?: string; customer?: { name?: string } }
): string {
  return record.customerName ?? record.customer?.name ?? 'Unknown customer';
}

export function isStatus(s: string): s is OrderStatus {
  return s in orderStatusMeta;
}
export function isPaymentStatus(s: string): s is PaymentStatus {
  return s in paymentStatusMeta;
}
