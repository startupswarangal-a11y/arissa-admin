import type {
  AdminOrder,
  AdminPayment,
  Coupon,
  DashboardData,
  Paginated,
  Product,
} from './types';
import { API_BASE_URL } from './config';

let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  if (!authToken) throw new ApiError(401, 'Not signed in.');
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${authToken}`,
      ...(init?.body && !(init.body instanceof FormData)
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.error?.message) message = body.error.message;
      else if (typeof body?.error === 'string') message = body.error;
      else if (body?.message) message = body.message;
    } catch {
      // keep default message
    }
    throw new ApiError(res.status, message);
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

function qs(params: Record<string, unknown>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : '';
}

// ---- Pagination helpers: accept whatever shape the API returns ----

function asRecord(v: unknown): Record<string, unknown> | null {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}

function pickArray<T>(body: unknown, keys: string[]): T[] {
  for (const k of keys) {
    if (Array.isArray(body)) return body as T[];
    const rec = asRecord(body);
    if (rec && Array.isArray(rec[k])) return rec[k] as T[];
  }
  return [];
}

function pickNumber(...vals: unknown[]): number {
  for (const v of vals) {
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return Number(v);
  }
  return 0;
}

function normalizePagination<T>(
  body: unknown,
  arrayKeys: string[],
  page: number,
  pageSize: number
): Paginated<T> {
  const items = pickArray<T>(body, arrayKeys);
  const rec = asRecord(body);
  const meta = (rec?.pagination ?? rec?.meta ?? rec) as Record<string, unknown> | undefined;
  const total = pickNumber(meta?.total, meta?.count, meta?.totalCount, rec?.total, rec?.count);
  const returnedPage = pickNumber(meta?.page, rec?.page) || page;
  const size = pickNumber(meta?.pageSize, meta?.limit, rec?.pageSize, rec?.limit) || pageSize;
  const totalPagesFromMeta = pickNumber(meta?.totalPages, rec?.totalPages, rec?.totalPage);
  const totalPages = totalPagesFromMeta || (total > 0 ? Math.ceil(total / size) : 0);
  const hasMore =
    typeof meta?.hasMore === 'boolean'
      ? meta.hasMore
      : typeof rec?.hasMore === 'boolean'
        ? (rec.hasMore as boolean)
        : items.length === pageSize;
  return { items, total, page: returnedPage, pageSize: size, totalPages, hasMore };
}

// ---- Auth ----

export async function requestCode(email: string): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/admin/auth/request-code`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  if (!res.ok && res.status !== 202) {
    throw new ApiError(res.status, 'Could not send a code right now. Try again.');
  }
}

export async function verifyCode(email: string, code: string): Promise<string> {
  const res = await fetch(`${API_BASE_URL}/admin/auth/verify-code`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, code }),
  });
  if (!res.ok) {
    const message =
      res.status === 401 || res.status === 400
        ? 'That code is not valid. Check it and try again.'
        : 'Could not verify the code. Try again.';
    throw new ApiError(res.status, message);
  }
  const body = (await res.json()) as { customToken?: string };
  if (!body.customToken) throw new ApiError(500, 'Sign-in did not return a token.');
  return body.customToken;
}

// ---- Dashboard ----

export async function getDashboard(page = 1): Promise<DashboardData> {
  const body = await request<unknown>(`/admin/dashboard${qs({ page })}`);
  const rec = asRecord(body) ?? {};
  const summaryRec = (asRecord(rec.summary) ?? {}) as Record<string, unknown>;
  const summary = {
    totalIncome: pickNumber(summaryRec.totalIncome, rec.totalIncome),
    totalProducts: pickNumber(summaryRec.totalProducts, rec.totalProducts),
    newOrders: pickNumber(summaryRec.newOrders, rec.newOrders),
    pendingOrders: pickNumber(summaryRec.pendingOrders, rec.pendingOrders),
    dispatchedOrders: pickNumber(summaryRec.dispatchedOrders, rec.dispatchedOrders),
  };
  const graph = pickArray<DashboardData['weeklyGraph'][number]>(rec.weeklyGraph, ['weeklyGraph']);
  const recentOrdersRaw = asRecord(rec.recentOrders) ?? {};
  const recentTransactionsRaw = asRecord(rec.recentTransactions) ?? {};
  return {
    summary,
    weeklyGraph: graph,
    recentOrders: normalizePagination(recentOrdersRaw, ['items', 'data', 'orders'], page, 5),
    recentTransactions: normalizePagination(
      recentTransactionsRaw,
      ['items', 'data', 'transactions'],
      page,
      5
    ),
  };
}

// ---- Products ----

export async function listProducts(limit = 50, offset = 0): Promise<Paginated<Product>> {
  const body = await request<unknown>(`/admin/products${qs({ limit, offset })}`);
  return normalizePagination<Product>(body, ['items', 'data', 'products'], 1, limit);
}

export async function getProduct(id: string): Promise<Product> {
  return request<Product>(`/admin/products/${encodeURIComponent(id)}`);
}

export async function createProduct(input: ProductInput): Promise<Product> {
  if (input.imageFiles.length > 0) {
    const form = new FormData();
    form.append('name', input.name);
    form.append('amount', input.amount);
    form.append('description', input.description);
    form.append('category', input.category);
    form.append('quantity', String(input.quantity));
    for (const f of input.imageFiles) form.append('images', f);
    return request<Product>('/admin/products', { method: 'POST', body: form });
  }
  return request<Product>('/admin/products', {
    method: 'POST',
    body: JSON.stringify({
      name: input.name,
      amount: input.amount,
      description: input.description,
      category: input.category,
      quantity: input.quantity,
    }),
  });
}

export async function updateProduct(
  id: string,
  patch: ProductInput & { clearImages?: boolean }
): Promise<Product> {
  const hasImages = patch.imageFiles.length > 0;
  if (hasImages || patch.clearImages) {
    const form = new FormData();
    form.append('name', patch.name);
    form.append('amount', patch.amount);
    form.append('description', patch.description);
    form.append('category', patch.category);
    form.append('quantity', String(patch.quantity));
    if (patch.clearImages && !hasImages) form.append('clearImages', 'true');
    for (const f of patch.imageFiles) form.append('images', f);
    return request<Product>(`/admin/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: form,
    });
  }
  return request<Product>(`/admin/products/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({
      name: patch.name,
      amount: patch.amount,
      description: patch.description,
      category: patch.category,
      quantity: patch.quantity,
    }),
  });
}

export async function deleteProduct(id: string): Promise<void> {
  await request<void>(`/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export interface ProductInput {
  name: string;
  amount: string;
  description: string;
  category: string;
  quantity: number;
  imageFiles: File[];
}

// ---- Coupons ----

export async function listCoupons(limit = 50, offset = 0): Promise<Paginated<Coupon>> {
  const body = await request<unknown>(`/admin/coupons${qs({ limit, offset })}`);
  return normalizePagination<Coupon>(body, ['items', 'data', 'coupons'], 1, limit);
}

export interface CouponInput {
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  startsAt: string | null;
  expiresAt: string | null;
  usageLimit: number | null;
  isActive: boolean;
}

export async function createCoupon(input: CouponInput): Promise<Coupon> {
  return request<Coupon>('/admin/coupons', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updateCoupon(id: string, patch: CouponInput): Promise<Coupon> {
  return request<Coupon>(`/admin/coupons/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deleteCoupon(id: string): Promise<void> {
  await request<void>(`/admin/coupons/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

// ---- Orders ----

export interface OrderListParams {
  filter?: string;
  status?: string;
  paymentStatus?: string;
  paymentMode?: string;
  page: number;
  limit: number;
}

export async function listOrders(params: OrderListParams): Promise<Paginated<AdminOrder>> {
  const body = await request<unknown>(
    `/admin/orders${qs({ ...params })}`
  );
  return normalizePagination<AdminOrder>(body, ['items', 'data', 'orders'], params.page, params.limit);
}

// ---- Payments ----

export async function listPayments(params: {
  status?: string;
  page: number;
  limit: number;
}): Promise<Paginated<AdminPayment>> {
  const body = await request<unknown>(`/admin/payments${qs(params)}`);
  return normalizePagination<AdminPayment>(body, ['items', 'data', 'payments'], params.page, params.limit);
}
