import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Cpu,
  Gamepad2,
  Headphones,
  Keyboard,
  Monitor,
  Mouse,
  ShieldCheck,
  Sparkles,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { getBrands, getCategories, getProducts } from '../features/catalog/api';
import { ProductCard } from '../components/catalog/ProductCard';

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  'ban-phim-co': Keyboard,
  'chuot-gaming': Mouse,
  'tai-nghe': Headphones,
  'man-hinh': Monitor,
  'phu-kien': Gamepad2,
};

export function HomePage() {
  const { data: categories, isLoading: categoriesLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  const { data: featuredPage, isLoading: featuredLoading } = useQuery({
    queryKey: ['products', 'featured'],
    queryFn: () => getProducts({ featured: true, size: 8 }),
  });

  const { data: brands, isLoading: brandsLoading } = useQuery({
    queryKey: ['brands'],
    queryFn: getBrands,
  });

  const featuredProducts = featuredPage?.content ?? [];

  return (
    <div className="mx-auto max-w-7xl space-y-16 px-4 py-10 sm:px-6 lg:px-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/50 p-8 sm:p-12 lg:p-14">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-1/4 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl" />

        <div className="relative max-w-2xl space-y-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-1 text-xs font-semibold text-cyan-300">
            <Sparkles className="h-3.5 w-3.5" />
            GearForge · Esports &amp; Custom Gear Store
          </span>

          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-tight">
            Nâng cấp góc máy với Gaming Gear chuẩn thi đấu.
          </h1>

          <p className="text-base text-slate-300 sm:text-lg">
            So sánh thông số kỹ thuật chi tiết từ Hall Effect Rapid Trigger, cảm biến 8000Hz đến màn hình OLED 240Hz. Chọn đúng switch và phiên bản màu sắc phù hợp với phong cách chơi của bạn.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/products"
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-400"
            >
              Khám phá tất cả sản phẩm
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/products?category=ban-phim-co"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/80 px-5 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:border-cyan-500/50 hover:text-white"
            >
              Xem bàn phím cơ
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 pt-4 text-xs text-slate-400 sm:grid-cols-3">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-cyan-400" />
              <span>Thông số minh bạch từng biến thể</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-cyan-400" />
              <span>Bảo hành chính hãng 24 – 36 tháng</span>
            </div>
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-cyan-400" />
              <span>Hàng sẵn kho, giao nhanh toàn quốc</span>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white sm:text-2xl">Danh mục nổi bật</h2>
            <p className="mt-1 text-sm text-slate-400">
              Chọn nhanh theo nhóm thiết bị bạn đang tìm kiếm
            </p>
          </div>
          <Link
            to="/products"
            className="hidden items-center gap-1 text-sm font-medium text-cyan-400 hover:text-cyan-300 sm:inline-flex"
          >
            Xem tất cả
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {categoriesLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="h-36 animate-pulse rounded-xl border border-slate-800 bg-slate-900/60 p-5"
              >
                <div className="h-10 w-10 rounded-lg bg-slate-800" />
                <div className="mt-4 h-4 w-28 rounded bg-slate-800" />
                <div className="mt-2 h-3 w-full rounded bg-slate-800/80" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {(categories ?? []).map((cat) => {
              const Icon = CATEGORY_ICONS[cat.slug] ?? Cpu;
              return (
                <Link
                  key={cat.id}
                  to={`/products?category=${cat.slug}`}
                  className="group rounded-xl border border-slate-800 bg-slate-900/60 p-5 transition-all hover:border-cyan-500/50 hover:bg-slate-900"
                >
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-slate-800 text-cyan-400 transition-colors group-hover:bg-cyan-500 group-hover:text-slate-950">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-white group-hover:text-cyan-300 transition-colors">
                    {cat.name}
                  </h3>
                  {cat.description && (
                    <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                      {cat.description}
                    </p>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Featured Products Section */}
      <section className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white sm:text-2xl">Sản phẩm nổi bật</h2>
            <p className="mt-1 text-sm text-slate-400">
              Những mẫu Gaming Gear hiệu năng cao được tuyển thủ và cộng đồng tin dùng
            </p>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1 text-sm font-medium text-cyan-400 hover:text-cyan-300"
          >
            Xem thêm
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {featuredLoading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60"
              >
                <div className="aspect-[4/3] animate-pulse bg-slate-800/80" />
                <div className="space-y-3 p-4">
                  <div className="h-3 w-20 animate-pulse rounded bg-slate-800" />
                  <div className="h-4 w-3/4 animate-pulse rounded bg-slate-800" />
                  <div className="h-5 w-1/2 animate-pulse rounded bg-slate-800" />
                </div>
              </div>
            ))}
          </div>
        ) : featuredProducts.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-10 text-center text-sm text-slate-400">
            Chưa có sản phẩm nổi bật nào để hiển thị.
          </div>
        )}
      </section>

      {/* Brands Strip */}
      <section className="space-y-5">
        <div>
          <h2 className="text-xl font-bold text-white sm:text-2xl">Thương hiệu chính hãng</h2>
          <p className="mt-1 text-sm text-slate-400">
            Nhấn vào thương hiệu để lọc nhanh các sản phẩm tương ứng
          </p>
        </div>

        {brandsLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-16 animate-pulse rounded-xl border border-slate-800 bg-slate-900/60"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {(brands ?? []).map((brand) => (
              <Link
                key={brand.id}
                to={`/products?brand=${brand.slug}`}
                className="group flex flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-4 text-center transition-all hover:border-cyan-500/50 hover:bg-slate-900"
              >
                <span className="text-sm font-bold tracking-wide text-slate-200 transition-colors group-hover:text-cyan-400">
                  {brand.name}
                </span>
                <span className="mt-1 text-[11px] text-slate-500 group-hover:text-slate-400">
                  Xem sản phẩm
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
