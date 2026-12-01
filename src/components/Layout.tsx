import { useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { useAuth } from '@/auth/useAuth';
import { Button } from './ui';

const NAV = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/products', label: 'Products' },
  { to: '/sales', label: 'Sales' },
  { to: '/payment-intents', label: 'Payment intents' },
  { to: '/refund-requests', label: 'Refund requests' },
  { to: '/refunds', label: 'Refunds' },
  { to: '/reconciliation', label: 'Reconciliation' },
];

export function Layout() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen lg:flex">
      <aside className="border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0 lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between px-4 py-4 lg:px-5">
          <span className="font-semibold tracking-tight text-teal-800">rust-payment admin</span>
          <Button variant="ghost" className="lg:hidden" aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)}>
            Menu
          </Button>
        </div>
        <nav aria-label="Main" className={`${menuOpen ? 'block' : 'hidden'} px-2 pb-4 lg:block`}>
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive ? 'bg-teal-50 text-teal-800' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <div className="mt-4 border-t border-slate-200 px-3 pt-4 text-sm">
            <p className="truncate font-medium text-slate-900">{user?.name ?? '…'}</p>
            <p className="truncate text-slate-500">{user?.email}</p>
            <Button variant="secondary" className="mt-3 w-full" onClick={logout}>
              Log out
            </Button>
          </div>
        </nav>
      </aside>
      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
        <Outlet />
      </main>
    </div>
  );
}
