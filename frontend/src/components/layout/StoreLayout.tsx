import { useEffect, useState, type FormEvent } from 'react';
import { Link, Outlet, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Cpu, LogOut, Package, Search, ShieldCheck, ShoppingCart, User } from 'lucide-react';
import { toast } from 'sonner';
import { useCartStore } from '../../stores/useCartStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { logout as logoutApi } from '../../features/auth/api';
import { getCart } from '../../features/cart/api';

const CURRENT_YEAR = new Date().getFullYear();

export function StoreLayout() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') ?? '';
  const [searchInput, setSearchInput] = useState(urlQuery);
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);

  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    setSearchInput(urlQuery);
  }

  const queryClient = useQueryClient();
  const itemCount = useCartStore((s) => s.itemCount);
  const setItemCount = useCartStore((s) => s.setItemCount);
  const user = useAuthStore((s) => s.user);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const clearAuth = useAuthStore((s) => s.logout);

  const { data: cartData } = useQuery({
    queryKey: ['cart'],
    queryFn: getCart,
    enabled: Boolean(user),
  });

  useEffect(() => {
    if (!user) {
      setItemCount(0);
    } else if (cartData) {
      setItemCount(cartData.totalItems);
    }
  }, [user, cartData, setItemCount]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (trimmed) {
      navigate(`/products?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/products');
    }
  };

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
      toast.success('Đã đăng xuất');
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 font-bold tracking-tight text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-500 text-slate-950">
              <Cpu className="h-5 w-5" />
            </span>
            <span className="text-lg">GearForge</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            <Link to="/products?category=ban-phim-co" className="hover:text-cyan-400 transition-colors">
              Bàn phím cơ
            </Link>
            <Link to="/products?category=chuot-gaming" className="hover:text-cyan-400 transition-colors">
              Chuột Gaming
            </Link>
            <Link to="/products?category=tai-nghe" className="hover:text-cyan-400 transition-colors">
              Tai nghe
            </Link>
            <Link to="/products?category=man-hinh" className="hover:text-cyan-400 transition-colors">
              Màn hình
            </Link>
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <form
              onSubmit={handleSearchSubmit}
              className="hidden sm:flex items-center rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-sm text-slate-400 focus-within:border-cyan-500/60"
            >
              <button
                type="submit"
                aria-label="Tìm kiếm sản phẩm"
                className="mr-2 text-slate-500 hover:text-cyan-400 transition-colors"
              >
                <Search className="h-4 w-4" />
              </button>
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm bàn phím, chuột, màn hình..."
                className="w-40 lg:w-56 bg-transparent text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
            </form>

            <Link
              to="/cart"
              className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 hover:border-cyan-500/50 hover:text-white transition-colors"
              aria-label="Giỏ hàng"
            >
              <ShoppingCart className="h-4 w-4" />
              {itemCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-cyan-500 px-1 text-[11px] font-bold text-slate-950">
                  {itemCount}
                </span>
              )}
            </Link>

            {user ? (
              <div className="flex items-center gap-2">
                {user.role === 'ADMIN' && (
                  <Link
                    to="/admin"
                    className="flex h-9 items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 text-sm font-semibold text-cyan-300 hover:border-cyan-400 hover:bg-cyan-500/20 hover:text-cyan-200 transition-colors"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span className="hidden md:inline">Quản trị</span>
                  </Link>
                )}
                <Link
                  to="/orders"
                  className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 text-sm font-medium text-slate-200 hover:border-cyan-500/50 hover:text-white transition-colors"
                >
                  <Package className="h-4 w-4 text-cyan-400" />
                  <span className="hidden md:inline">Đơn hàng</span>
                </Link>
                <Link
                  to="/account"
                  className="flex h-9 items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 text-sm font-medium text-slate-200 hover:border-cyan-500/50 hover:text-white transition-colors"
                >
                  <User className="h-4 w-4 text-cyan-400" />
                  <span className="hidden max-w-32 truncate sm:inline">
                    {user.fullName}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Đăng xuất"
                  className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 text-sm font-medium text-slate-300 hover:border-rose-500/50 hover:text-rose-300 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden lg:inline">Đăng xuất</span>
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="flex h-9 items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 text-sm font-medium text-slate-200 hover:border-cyan-500/50 hover:text-white transition-colors"
              >
                <User className="h-4 w-4" />
                <span className="hidden sm:inline">Đăng nhập</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-800/80 bg-slate-950 py-8 text-sm text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <p>© {CURRENT_YEAR} GearForge. Tech &amp; Gaming Gear Store.</p>
          <p className="text-slate-500">Spring Boot 3 · PostgreSQL · Redis · React TypeScript</p>
        </div>
      </footer>
    </div>
  );
}
