import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  BadgePercent,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Package,
  Receipt,
  ShoppingBag,
  Store,
} from 'lucide-react';
import { useAuth } from '@/auth/AuthContext';

export type PageKey = 'dashboard' | 'products' | 'coupons' | 'orders' | 'payments';

const NAV: { key: PageKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'products', label: 'Products', icon: Package },
  { key: 'coupons', label: 'Coupons', icon: BadgePercent },
  { key: 'orders', label: 'Orders', icon: ShoppingBag },
  { key: 'payments', label: 'Payments', icon: Receipt },
];

export function emailLabel(): string {
  return 'Admin';
}

export function AppShell({
  page,
  onNavigate,
  email,
  children,
}: {
  page: PageKey;
  onNavigate: (p: PageKey) => void;
  email: string | null;
  children: ReactNode;
}) {
  const { signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 px-3">
      {NAV.map(({ key, label, icon: Icon }) => {
        const active = page === key;
        return (
          <button
            key={key}
            onClick={() => {
              onNavigate(key);
              setMobileNavOpen(false);
            }}
            className={`focus-ring group flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition-all duration-150 ${
              active
                ? 'bg-white/10 text-white ring-1 ring-inset ring-white/15'
                : 'text-brand-100/70 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Icon
              size={17}
              className={`transition-colors ${active ? 'text-brand-300' : 'text-brand-100/50 group-hover:text-brand-200'}`}
            />
            {label}
            {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand-300" />}
          </button>
        );
      })}
    </nav>
  );

  const brand = (
    <div className="flex items-center gap-2.5 px-6 py-6">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20">
        <Store size={17} className="text-white" />
      </span>
      <div>
        <p className="font-display text-[15px] font-700 leading-tight tracking-tight text-white">
          Northbound
        </p>
        <p className="text-[11px] leading-tight text-brand-100/60">Admin console</p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-ink-50">
      {/* Sidebar (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-brand-950 lg:flex">
        <div
          className="pointer-events-none absolute inset-0 opacity-50"
          style={{
            background:
              'radial-gradient(400px 300px at 0% 0%, rgba(74,159,155,0.25), transparent 60%)',
          }}
        />
        <div className="relative flex flex-1 flex-col">
          {brand}
          {nav}
          <div className="px-3 pb-5">
            <div className="rounded-xl bg-white/5 p-3 ring-1 ring-inset ring-white/10">
              <p className="text-[11px] font-medium uppercase tracking-wide text-brand-100/50">
                Signed in as
              </p>
              <p className="mt-0.5 truncate text-[13px] font-medium text-white">
                {email ?? 'Admin'}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile nav drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-ink-950/40 animate-fade-in"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-64 flex-col bg-brand-950 animate-fade-in">
            {brand}
            {nav}
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-60">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-ink-200/70 bg-white/85 px-5 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="focus-ring rounded-lg p-2 text-ink-500 hover:bg-ink-100 lg:hidden"
              aria-label="Open navigation"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <p className="text-sm font-600 text-ink-800">
              {NAV.find((n) => n.key === page)?.label}
            </p>
          </div>

          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="focus-ring flex items-center gap-2.5 rounded-full border border-ink-200 bg-white py-1 pl-1 pr-3 transition-colors hover:border-ink-300 hover:shadow-soft"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-[11px] font-700 text-white">
                {(email ?? 'A').slice(0, 1).toUpperCase()}
              </span>
              <span className="hidden max-w-[180px] truncate text-[13px] font-medium text-ink-700 sm:block">
                {email ?? 'Admin'}
              </span>
              <ChevronDown size={14} className="text-ink-400" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-full mt-2 w-56 animate-scale-in rounded-xl border border-ink-200 bg-white p-1.5 shadow-pop">
                <div className="border-b border-ink-100 px-3 py-2">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-ink-400">
                    Account
                  </p>
                  <p className="mt-0.5 truncate text-[13px] font-medium text-ink-800">
                    {email ?? 'Admin'}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    signOut();
                  }}
                  className="focus-ring mt-1 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-rose-600 transition-colors hover:bg-rose-50"
                >
                  <LogOut size={15} />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 px-5 py-6 sm:px-8 sm:py-8">
          <div className="mx-auto max-w-6xl animate-fade-up">{children}</div>
        </main>
      </div>
    </div>
  );
}
