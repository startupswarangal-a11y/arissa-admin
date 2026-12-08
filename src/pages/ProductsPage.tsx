import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ImagePlus,
  Loader2,
  MoreHorizontal,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  createProduct,
  deleteProduct,
  listProducts,
  updateProduct,
  type ProductInput,
} from '@/lib/api';
import { formatINR } from '@/lib/format';
import type { Product } from '@/lib/types';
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
const MAX_IMAGES = 5;
const MAX_SIZE = 5 * 1024 * 1024;

export function ProductsPage() {
  const toast = useToast();
  const [items, setItems] = useState<Product[]>([]);
  const [offset, setOffset] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);

  const load = useCallback(async (off: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await listProducts(PAGE_SIZE, off);
      setItems(res.items);
      setTotal(res.total);
      setOffset(off);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load products.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(0);
  }, [load]);

  const filtered = items.filter((p) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
  });

  function openCreate() {
    setEditing(null);
    setEditorOpen(true);
  }
  function openEdit(p: Product) {
    setEditing(p);
    setEditorOpen(true);
  }

  async function handleSaved() {
    setEditorOpen(false);
    toast('success', editing ? 'Product updated.' : 'Product created.');
    await load(offset);
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      await deleteProduct(deleting.id);
      toast('success', 'Product deleted.');
      setDeleting(null);
      await load(offset);
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not delete the product.');
    }
  }

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle={total > 0 ? `${total} product${total === 1 ? '' : 's'} in your catalog` : 'Your catalog'}
        actions={
          <Button onClick={openCreate}>
            <Plus size={16} />
            Add product
          </Button>
        }
      />

      <Card>
        <div className="border-b border-ink-100 px-5 py-3.5">
          <div className="relative max-w-xs">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or category"
              className="focus-ring w-full rounded-lg border border-ink-200 bg-white py-2 pl-9 pr-3 text-[13px] placeholder-ink-400 hover:border-ink-300 focus:border-brand-500"
            />
          </div>
        </div>

        {error && !loading ? (
          <ErrorState message={error} onRetry={() => load(offset)} />
        ) : loading && items.length === 0 ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="skeleton h-12 w-12 rounded-lg" />
                <div className="flex-1">
                  <div className="skeleton h-4 w-40" />
                  <div className="skeleton mt-2 h-3 w-24" />
                </div>
                <div className="skeleton h-4 w-16" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Package size={20} />}
            title={query ? 'No matches' : 'No products yet'}
            message={
              query
                ? 'Nothing matches that search. Try a different name or category.'
                : 'Add your first product to start selling.'
            }
            action={
              !query && (
                <Button size="sm" onClick={openCreate}>
                  <Plus size={14} />
                  Add product
                </Button>
              )
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left">
                <thead>
                  <tr className="border-b border-ink-100 text-[11px] font-600 uppercase tracking-wide text-ink-400">
                    <th className="px-5 py-2.5">Product</th>
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5 text-right">Price</th>
                    <th className="px-4 py-2.5 text-right">Stock</th>
                    <th className="px-4 py-2.5 text-center">Status</th>
                    <th className="px-5 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {filtered.map((p) => (
                    <ProductRow key={p.id} product={p} onEdit={() => openEdit(p)} onDelete={() => setDeleting(p)} />
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={Math.floor(offset / PAGE_SIZE) + 1}
              hasMore={offset + items.length < total}
              onChange={(p) => load((p - 1) * PAGE_SIZE)}
              label="Products"
            />
          </>
        )}
      </Card>

      {editorOpen && (
        <ProductEditor
          product={editing}
          onClose={() => setEditorOpen(false)}
          onSaved={handleSaved}
        />
      )}

      <Modal open={deleting !== null} onClose={() => setDeleting(null)} title="Delete product" width="max-w-md">
        <p className="text-sm leading-6 text-ink-600">
          Are you sure you want to delete{' '}
          <span className="font-600 text-ink-900">{deleting?.name}</span>? This cannot be undone.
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

function ProductRow({
  product,
  onEdit,
  onDelete,
}: {
  product: Product;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const image = product.images && product.images.length > 0 ? product.images[0] : null;
  const inStock = product.quantity > 0;

  return (
    <tr className="group transition-colors hover:bg-ink-50/60">
      <td className="px-5 py-3">
        <div className="flex items-center gap-3">
          {image ? (
            <img
              src={image.url}
              alt=""
              className="h-12 w-12 rounded-lg border border-ink-100 object-cover"
              loading="lazy"
            />
          ) : (
            <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-ink-100 text-ink-400">
              <ImagePlus size={18} />
            </span>
          )}
          <div className="min-w-0">
            <p className="max-w-[240px] truncate text-[13px] font-600 text-ink-900">
              {product.name}
            </p>
            <p className="max-w-[240px] truncate text-xs text-ink-400">{product.description}</p>
          </div>
        </div>
      </td>
      <td className="px-4 py-3 text-[13px] text-ink-600">{product.category}</td>
      <td className="tabular px-4 py-3 text-right text-[13px] font-600 text-ink-900">
        {formatINR(product.amount)}
      </td>
      <td className="tabular px-4 py-3 text-right text-[13px] text-ink-600">{product.quantity}</td>
      <td className="px-4 py-3 text-center">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
            inStock
              ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
              : 'bg-rose-50 text-rose-700 ring-rose-200'
          }`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${inStock ? 'bg-emerald-500' : 'bg-rose-500'}`} />
          {inStock ? 'In stock' : 'Sold out'}
        </span>
      </td>
      <td className="px-5 py-3 text-right">
        <div className="relative inline-block" ref={ref}>
          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="focus-ring rounded-lg p-1.5 text-ink-400 opacity-0 transition-opacity hover:bg-ink-100 hover:text-ink-700 group-hover:opacity-100"
            aria-label="Product actions"
          >
            <MoreHorizontal size={16} />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-full z-10 mt-1 w-40 animate-scale-in rounded-xl border border-ink-200 bg-white p-1 shadow-pop">
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onEdit();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium text-ink-700 hover:bg-ink-50"
              >
                <Pencil size={14} />
                Edit
              </button>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onDelete();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium text-rose-600 hover:bg-rose-50"
              >
                <Trash2 size={14} />
                Delete
              </button>
            </div>
          )}
        </div>
      </td>
    </tr>
  );
}

function ProductEditor({
  product,
  onClose,
  onSaved,
}: {
  product: Product | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [name, setName] = useState(product?.name ?? '');
  const [amount, setAmount] = useState(product?.amount ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [category, setCategory] = useState(product?.category ?? '');
  const [quantity, setQuantity] = useState(String(product?.quantity ?? ''));
  const [files, setFiles] = useState<File[]>([]);
  const [clearImages, setClearImages] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const existingImages = product?.images ?? [];

  function addFiles(selected: FileList | null) {
    if (!selected) return;
    const valid: File[] = [];
    for (const f of Array.from(selected)) {
      const okType = ['image/jpeg', 'image/png', 'image/webp'].includes(f.type);
      if (!okType) {
        toast('error', `${f.name}: only JPEG, PNG, or WebP images are allowed.`);
        continue;
      }
      if (f.size > MAX_SIZE) {
        toast('error', `${f.name}: images must be 5 MB or smaller.`);
        continue;
      }
      valid.push(f);
    }
    setFiles((prev) => {
      const combined = [...prev, ...valid];
      if (combined.length > MAX_IMAGES) {
        toast('error', `You can attach at most ${MAX_IMAGES} images.`);
        return combined.slice(0, MAX_IMAGES);
      }
      return combined;
    });
    if (valid.length > 0) setClearImages(false);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const qty = Number(quantity);
    const amt = amount.trim();
    if (!name.trim() || !description.trim() || !category.trim()) {
      setFormError('Fill in every field before saving.');
      return;
    }
    if (!/^\d+(\.\d{1,2})?$/.test(amt) || Number(amt) <= 0) {
      setFormError('Enter a valid price, for example 25.00.');
      return;
    }
    if (!Number.isInteger(qty) || qty < 0) {
      setFormError('Quantity must be a whole number of 0 or more.');
      return;
    }
    if (existingImages.length > 0 && files.length === 0 && !clearImages) {
      // keep existing images: send nothing about images
    }
    setBusy(true);
    const input: ProductInput = {
      name: name.trim(),
      amount: Number(amt).toFixed(2),
      description: description.trim(),
      category: category.trim(),
      quantity: qty,
      imageFiles: files,
    };
    try {
      if (product) {
        await updateProduct(product.id, { ...input, clearImages: clearImages && files.length === 0 });
      } else {
        await createProduct(input);
      }
      onSaved();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save the product.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={product ? 'Edit product' : 'Add product'} width="max-w-xl">
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Name">
            <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="Linen throw blanket" required />
          </Field>
          <Field label="Category">
            <input className={inputClass} value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Home" required />
          </Field>
        </div>
        <Field label="Description">
          <textarea
            className={`${inputClass} min-h-[88px] resize-y`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="A short description customers will see."
            required
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Price (INR)" hint="per unit">
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-400">₹</span>
              <input
                className={`${inputClass} tabular pl-8`}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                inputMode="decimal"
                placeholder="25.00"
                required
              />
            </div>
          </Field>
          <Field label="Quantity" hint="0 = sold out">
            <input
              className={`${inputClass} tabular`}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value.replace(/\D/g, ''))}
              inputMode="numeric"
              placeholder="10"
              required
            />
          </Field>
        </div>

        {/* Images */}
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-ink-700">
            Images <span className="font-normal text-ink-400">(up to 5 · JPEG, PNG, WebP · 5 MB max)</span>
          </p>
          <div className="flex flex-wrap gap-3">
            {existingImages.length > 0 && !clearImages &&
              existingImages.map((img, i) => (
                <div key={img.id ?? i} className="group relative h-20 w-20 overflow-hidden rounded-lg border border-ink-200">
                  <img src={img.url} alt="" className="h-full w-full object-cover" loading="lazy" />
                  <button
                    type="button"
                    onClick={() => setClearImages(true)}
                    className="absolute inset-0 flex items-center justify-center bg-ink-950/50 text-white opacity-0 transition-opacity hover:opacity-100 focus-visible:opacity-100"
                    aria-label="Remove image"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            {files.map((f, i) => (
              <div key={i} className="relative h-20 w-20 overflow-hidden rounded-lg border border-brand-300 bg-brand-50/50">
                <img src={URL.createObjectURL(f)} alt="" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                  className="absolute right-0.5 top-0.5 rounded-full bg-ink-950/60 p-1 text-white transition-colors hover:bg-ink-950/80"
                  aria-label={`Remove ${f.name}`}
                >
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
            {clearImages && (
              <button
                type="button"
                onClick={() => setClearImages(false)}
                className="h-20 w-20 rounded-lg border border-dashed border-rose-300 bg-rose-50 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-100"
              >
                Undo clear
              </button>
            )}
            {existingImages.length + files.length < MAX_IMAGES && (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-ink-300 text-ink-400 transition-colors hover:border-brand-400 hover:bg-brand-50/50 hover:text-brand-600"
              >
                <ImagePlus size={18} />
                <span className="text-[11px] font-medium">Add</span>
              </button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = '';
            }}
          />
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
            {product ? 'Save changes' : 'Create product'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
