import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from '@/auth/AuthContext';
import { LoginScreen } from '@/auth/LoginScreen';
import { AppShell, type PageKey } from '@/layout/AppShell';
import { DashboardPage } from '@/pages/DashboardPage';
import { ProductsPage } from '@/pages/ProductsPage';
import { CouponsPage } from '@/pages/CouponsPage';
import { OrdersPage } from '@/pages/OrdersPage';
import { PaymentsPage } from '@/pages/PaymentsPage';
import { ToastProvider } from '@/components/Toast';

function Inner() {
  const { token, loading } = useAuth();
  const [page, setPage] = useState<PageKey>('dashboard');

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-50">
        <Loader2 size={22} className="animate-spin text-brand-600" />
      </div>
    );
  }

  if (!token) return <LoginScreen />;

  return (
    <AppShell page={page} onNavigate={setPage} email={adminEmail()}>
      {page === 'dashboard' && <DashboardPage email={adminEmail()} />}
      {page === 'products' && <ProductsPage />}
      {page === 'coupons' && <CouponsPage />}
      {page === 'orders' && <OrdersPage />}
      {page === 'payments' && <PaymentsPage />}
    </AppShell>
  );
}

// The email address isn't embedded in the ID token on the client; show a
// friendly label until we decode it. Firebase ID tokens carry the email in
// their payload, so decode it locally (no verification needed for display).
function adminEmail(): string | null {
  try {
    const token = localStorage.getItem('nb_admin_token');
    if (!token) return null;
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.email === 'string' ? payload.email : null;
  } catch {
    return null;
  }
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Inner />
      </AuthProvider>
    </ToastProvider>
  );
}
