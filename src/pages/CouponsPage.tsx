import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  BadgePercent,
  CalendarClock,
  CheckCircle2,
  CircleSlash,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  createCoupon,
  deleteCoupon,
  listCoupons,
  updateCoupon,
  type CouponInput,
} from '@/lib/api';
import { formatDate, formatINR } from '@/lib/format';
import type { Coupon, DiscountType } from '@/lib/types';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Field,
  inputClass,
  Modal,
  PageHeader,
  Pagination,
} from '@/components/ui';
import { useToast } from '@/components/Toast';

const PAGE_SIZE = 20;

export function CouponsPage() {
  const toast = useToast();
  const [items, setItems] = useState<Coupon[]>([]);
  const [offset, setOffset] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [deleting, setDeleting] = useState<Coupon | null>(null);

  const load = useCallback(async (off: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await listCoupons(PAGE_SIZE, off);
      setItems(res.items);
      setTotal(res.total);
      setOffset(off);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load coupons.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(0);
  }, [load]);

  async function handleSaved() {
    setEditorOpen(false);
    toast('success', editing ? 'Coupon updated.' : 'Coupon created.');
    await load(offset);
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      await deleteCoupon(deleting.id);
      toast('success', 'Coupon deleted.');
      setDeleting(null);
      await load(offset);
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not delete the coupon.');
    }
  }

  function toggleActive(c: Coupon) {
    const input = toInput(c);
    updateCoupon(c.id, { ...input, isActive: !c.isActive })
      .then(() => {
        toast('success', `Coupon ${c.code} ${c.isActive ? 'deactivated' : 'activated'}.`);
        load(offset);
      })
      .catch((err: unknown) =>
        toast('error', err instanceof Error ? err.message : 'Could not update the coupon.')
      );
  }

  return (
    <div>
      <PageHeader
        title="Coupons"
        subtitle={total > 0 ? `${total} coupon${total === 1 ? '' : 's'}` : 'Discounts for your store'}
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setEditorOpen(true);
            }}
          >
            <Plus size={16} />
            Add coupon
          </Button>
        }
      />

      <Card>
        {error && !loading ? (
          <ErrorState message={error} onRetry={() => load(offset)} />
        ) : loading && items.length === 0 ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="skeleton h-11 w-36 rounded-lg" />
                <div className="flex-1">
                  <div className="skeleton h-4 w-32" />
                  <div className="skeleton mt-2 h-3 w-44" />
                </div>
                <div className="skeleton h-6 w-20 rounded-full" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<BadgePercent size={20} />}
            title="No coupons yet"
            message="Create a discount code to run your first promotion."
            action={
              <Button size="sm" onClick={() => setEditorOpen(true)}>
                <Plus size={14} />
                Add coupon
              </Button>
            }
          />
        ) : (
          <>
            <ul className="divide-y divide-ink-100">
              {items.map((c) => (
                <li key={c.id} className="group flex flex-wrap items-center gap-4 px-5 py-4 transition-colors hover:bg-ink-50/60">
                  {/* Code chip */}
                  <div className="relative flex min-w-[150px] items-center overflow-hidden rounded-lg border border-dashed border-brand-300 bg-brand-50/60 px-3.5 py-2">
                    <span className="font-display text-sm font-700 tracking-[0.08em] text-brand-800">
                      {c.code}
                    </span>
                    <span className="absolute -right-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-white ring-1 ring-brand-200" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-600 text-ink-900">
                      {c.discountType === 'percentage'
                        ? `${c.discountValue}% off`
                        : `${formatINR(c.discountValue)} off`}
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-ink-400">
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock size={11} />
                        {c.startsAt ? formatDate(c.startsAt) : 'No start'} →{' '}
                        {c.expiresAt ? formatDate(c.expiresAt) : 'No expiry'}
                      </span>
                      <span>·</span>
                      <span>
                        {c.usageLimit === null ? 'Unlimited use' : `Limit ${c.usageLimit}`}
                      </span>
                    </p>
                  </div>

                  <button
                    onClick={() => toggleActive(c)}
                    className="focus-ring"
                    title={c.isActive ? 'Click to deactivate' : 'Click to activate'}
                  >
                    {c.isActive ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200 transition-colors hover:bg-emerald-100">
                        <CheckCircle2 size={12} />
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-ink-100 px-2.5 py-0.5 text-xs font-medium text-ink-500 ring-1 ring-inset ring-ink-200 transition-colors hover:bg-ink-200/70">
                        <CircleSlash size={12} />
                        Inactive
                      </span>
                    )}
                  </button>

                  <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                    <button
                      onClick={() => {
                        setEditing(c);
                        setEditorOpen(true);
                      }}
                      className="focus-ring rounded-lg p-2 text-ink-400 hover:bg-ink-100 hover:text-ink-700"
                      aria-label={`Edit ${c.code}`}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      onClick={() => setDeleting(c)}
                      className="focus-ring rounded-lg p-2 text-ink-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Delete ${c.code}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <Pagination
              page={Math.floor(offset / PAGE_SIZE) + 1}
              hasMore={offset + items.length < total}
              onChange={(p) => load((p - 1) * PAGE_SIZE)}
              label="Coupons"
            />
          </>
        )}
      </Card>

      {editorOpen && (
        <CouponEditor
          coupon={editing}
          onClose={() => setEditorOpen(false)}
          onSaved={handleSaved}
        />
      )}

      <Modal open={deleting !== null} onClose={() => setDeleting(null)} title="Delete coupon" width="max-w-md">
        <p className="text-sm leading-6 text-ink-600">
          Delete <span className="font-600 text-ink-900">{deleting?.code}</span>? Customers will no
          longer be able to use it. This cannot be undone.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setDeleting(null)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDelete}>
            <Trash2 size={15} />
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function toInput(c: Coupon): CouponInput {
  return {
    code: c.code,
    discountType: c.discountType,
    discountValue: c.discountValue,
    startsAt: c.startsAt,
    expiresAt: c.expiresAt,
    usageLimit: c.usageLimit,
    isActive: c.isActive,
  };
}

function toDatetimeLocal(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromDatetimeLocal(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

function CouponEditor({
  coupon,
  onClose,
  onSaved,
}: {
  coupon: Coupon | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [code, setCode] = useState(coupon?.code ?? '');
  const [discountType, setDiscountType] = useState<DiscountType>(
    coupon?.discountType ?? 'percentage'
  );
  const [discountValue, setDiscountValue] = useState(
    coupon ? String(coupon.discountValue) : ''
  );
  const [startsAt, setStartsAt] = useState(toDatetimeLocal(coupon?.startsAt ?? null));
  const [expiresAt, setExpiresAt] = useState(toDatetimeLocal(coupon?.expiresAt ?? null));
  const [usageLimit, setUsageLimit] = useState(
    coupon?.usageLimit !== undefined && coupon?.usageLimit !== null
      ? String(coupon.usageLimit)
      : ''
  );
  const [isActive, setIsActive] = useState(coupon?.isActive ?? true);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const value = Number(discountValue);
    if (!code.trim()) {
      setFormError('Enter a coupon code.');
      return;
    }
    if (!Number.isFinite(value) || value <= 0) {
      setFormError('Discount must be a positive number.');
      return;
    }
    if (discountType === 'percentage' && value > 100) {
      setFormError('A percentage discount cannot exceed 100.');
      return;
    }
    let limit: number | null = null;
    if (usageLimit.trim() !== '') {
      const n = Number(usageLimit);
      if (!Number.isInteger(n) || n <= 0) {
        setFormError('Usage limit must be a positive whole number, or leave it empty for unlimited.');
        return;
      }
      limit = n;
    }
    if (startsAt && expiresAt && new Date(startsAt) >= new Date(expiresAt)) {
      setFormError('The start date must be before the expiry date.');
      return;
    }
    setBusy(true);
    const input: CouponInput = {
      code: code.trim().toUpperCase(),
      discountType,
      discountValue: value,
      startsAt: fromDatetimeLocal(startsAt),
      expiresAt: fromDatetimeLocal(expiresAt),
      usageLimit: limit,
      isActive,
    };
    try {
      if (coupon) await updateCoupon(coupon.id, input);
      else await createCoupon(input);
      onSaved();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save the coupon.');
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={coupon ? `Edit ${coupon.code}` : 'Add coupon'} width="max-w-lg">
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Code" hint="Saved in capitals">
            <input
              className={`${inputClass} font-mono text-sm font-600 tracking-[0.08em] uppercase`}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s+/g, ''))}
              placeholder="SAVE10"
              required
            />
          </Field>
          <Field label="Discount type">
            <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-ink-200 bg-ink-50 p-1">
              {(['percentage', 'fixed'] as DiscountType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setDiscountType(t)}
                  className={`focus-ring rounded-md px-3 py-1.5 text-[13px] font-medium transition-all ${
                    discountType === t
                      ? 'bg-white text-ink-900 shadow-soft ring-1 ring-ink-200'
                      : 'text-ink-500 hover:text-ink-700'
                  }`}
                >
                  {t === 'percentage' ? 'Percentage' : 'Fixed amount'}
                </button>
              ))}
            </div>
          </Field>
        </div>

        <Field
          label={discountType === 'percentage' ? 'Percent off' : 'Amount off (INR)'}
          hint={discountType === 'percentage' ? 'Max 100' : undefined}
        >
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-400">
              {discountType === 'percentage' ? '%' : '₹'}
            </span>
            <input
              className={`${inputClass} tabular pl-8`}
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              inputMode="decimal"
              placeholder={discountType === 'percentage' ? '10' : '200'}
              required
            />
          </div>
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Starts at" hint="Optional">
            <input
              type="datetime-local"
              className={inputClass}
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
            />
          </Field>
          <Field label="Expires at" hint="Optional">
            <input
              type="datetime-local"
              className={inputClass}
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Usage limit" hint="Empty = unlimited">
            <input
              className={`${inputClass} tabular`}
              value={usageLimit}
              onChange={(e) => setUsageLimit(e.target.value.replace(/\D/g, ''))}
              inputMode="numeric"
              placeholder="100"
            />
          </Field>
          <Field label="Status">
            <button
              type="button"
              onClick={() => setIsActive((a) => !a)}
              className={`focus-ring flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-ink-200 bg-ink-50 text-ink-500'
              }`}
            >
              {isActive ? 'Active' : 'Inactive'}
              <span
                className={`relative h-5 w-9 rounded-full transition-colors ${
                  isActive ? 'bg-emerald-500' : 'bg-ink-300'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
                    isActive ? 'left-[18px]' : 'left-0.5'
                  }`}
                />
              </span>
            </button>
          </Field>
        </div>

        {formError && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-[13px] text-rose-700 ring-1 ring-inset ring-rose-200">
            {formError}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy && <Loader2 size={15} className="animate-spin" />}
            {coupon ? 'Save changes' : 'Create coupon'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
