import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Box,
  Cpu,
  LayoutDashboard,
  LogOut,
  ShoppingBag,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '../../stores/useAuthStore';
import { useCartStore } from '../../stores/useCartStore';
import { logout as logoutApi } from '../../features/auth/api';

const NAV_ITEMS = [
  { to: '/admin', label: 'Tổng quan', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Sản phẩm', icon: Box, end: false },
  { to: '/admin/orders', label: 'Đơn hàng', icon: ShoppingBag, end: false },
];

export function AdminLayout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const clearAuth = useAuthStore((s) => s.logout);
  const setItemCount = useCartStore((s) => s.setItemCount);

  const handleLogout = async () => {
    try {
      if (refreshToken) {
        await logoutApi(refreshToken);
      }
    } catch {
      // Clear local session even if server revoke fails
    } finally {
      clearAuth();
      setItemCount(0);
      queryClient.removeQueries({ queryKey: ['cart'] });
      queryClient.removeQueries({ queryKey: ['admin'] });
      toast.success('Đã đăng xuất');
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 lg:flex">
      <aside className="border-b border-slate-800/80 bg-slate-900/70 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex h-16 items-center justify-between px-5 lg:border-b lg:border-slate-800/80">
          <Link
            to="/admin"
            className="flex items-center gap-2.5 font-bold tracking-tight text-white"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-500 text-slate-950">
              <Cpu className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <span className="block text-base">GearForge</span>
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
                Admin Portal
              </span>
            </div>
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-cyan-500/50 hover:text-white lg:hidden"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Cửa hàng
          </Link>
        </div>

        <nav className="flex gap-1.5 overflow-x-auto px-4 pb-3 lg:flex-1 lg:flex-col lg:gap-1 lg:overflow-visible lg:p-4">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-cyan-500/15 text-cyan-300 ring-1 ring-inset ring-cyan-500/30'
                    : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="hidden border-t border-slate-800/80 p-4 lg:block">
          {user && (
            <div className="mb-3 rounded-xl border border-slate-800/80 bg-slate-950/70 px-3 py-2.5">
              <p className="truncate text-sm font-semibold text-white">
                {user.fullName}
              </p>
              <p className="truncate text-xs text-slate-400">{user.email}</p>
            </div>
          )}

          <div className="space-y-1.5">
            <Link
              to="/"
              className="flex w-full items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2 text-sm font-medium text-slate-300 hover:border-cyan-500/40 hover:text-white transition-colors"
            >
              <ArrowLeft className="h-4 w-4 text-cyan-400" />
              Quay lại Cửa hàng
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2 text-sm font-medium text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              Đăng xuất
            </button>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto max-w-7xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
