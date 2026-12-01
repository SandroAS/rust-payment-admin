import { QueryClientProvider } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Link, Route, Routes } from 'react-router';
import { AuthProvider } from '@/auth/AuthContext';
import { RequireAuth } from '@/auth/RequireAuth';
import { Layout } from '@/components/Layout';
import { ToastProvider } from '@/components/Toast';
import { LoginPage, RegisterPage } from '@/pages/AuthPages';
import { DashboardPage } from '@/pages/DashboardPage';
import { PaymentIntentDetailPage } from '@/pages/payment-intents/PaymentIntentDetailPage';
import { PaymentIntentsListPage } from '@/pages/payment-intents/PaymentIntentsListPage';
import { EditProductPage, NewProductPage } from '@/pages/products/ProductFormPage';
import { ProductsListPage } from '@/pages/products/ProductsListPage';
import { ReconciliationRunDetailPage, ReconciliationRunsPage } from '@/pages/reconciliation/ReconciliationPages';
import { RefundRequestsPage } from '@/pages/refund-requests/RefundRequestsPage';
import { RefundsPage } from '@/pages/refunds/RefundsPage';
import { SaleDetailPage } from '@/pages/sales/SaleDetailPage';
import { SalesListPage } from '@/pages/sales/SalesListPage';

export function AppProviders({ queryClient, children }: { queryClient: QueryClient; children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>{children}</AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}

function NotFound() {
  return (
    <div className="py-16 text-center">
      <h1 className="text-xl font-semibold">Page not found</h1>
      <Link className="link mt-2 inline-block" to="/">
        Back to dashboard
      </Link>
    </div>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="products" element={<ProductsListPage />} />
          <Route path="products/new" element={<NewProductPage />} />
          <Route path="products/:productId" element={<EditProductPage />} />
          <Route path="sales" element={<SalesListPage />} />
          <Route path="sales/:saleId" element={<SaleDetailPage />} />
          <Route path="payment-intents" element={<PaymentIntentsListPage />} />
          <Route path="payment-intents/:intentId" element={<PaymentIntentDetailPage />} />
          <Route path="refund-requests" element={<RefundRequestsPage />} />
          <Route path="refunds" element={<RefundsPage />} />
          <Route path="reconciliation" element={<ReconciliationRunsPage />} />
          <Route path="reconciliation/:runId" element={<ReconciliationRunDetailPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
}
