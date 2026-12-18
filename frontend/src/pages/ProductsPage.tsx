import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  Filter,
  RotateCcw,
  SearchX,
  SlidersHorizontal,
} from 'lucide-react';
import {
  getBrands,
  getCategories,
  getProducts,
  type ProductSortOption,
} from '../features/catalog/api';
import { ProductCard } from '../components/catalog/ProductCard';

interface PricePreset {
  label: string;
  min?: number;
  max?: number;
}

const PRICE_PRESETS: PricePreset[] = [
  { label: 'Dưới 2 triệu', max: 2_000_000 },
  { label: '2 – 5 triệu', min: 2_000_000, max: 5_000_000 },
  { label: '5 – 10 triệu', min: 5_000_000, max: 10_000_000 },
  { label: 'Trên 10 triệu', min: 10_000_000 },
];

const PAGE_SIZE = 12;

function parseNumberParam(value: string | null): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

function parseSortParam(value: string | null): ProductSortOption {
  if (value === 'price_asc' || value === 'price_desc' || value === 'newest') {
    return value;
  }
  return 'newest';
}

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const q = searchParams.get('q') ?? '';
  const category = searchParams.get('category') ?? '';
  const brand = searchParams.get('brand') ?? '';
  const minPrice = parseNumberParam(searchParams.get('minPrice'));
  const maxPrice = parseNumberParam(searchParams.get('maxPrice'));
  const sort = parseSortParam(searchParams.get('sort'));
  const rawPage = Number(searchParams.get('page') ?? '0');
  const page = Number.isInteger(rawPage) && rawPage >= 0 ? rawPage : 0;

  const [minInput, setMinInput] = useState(minPrice !== undefined ? String(minPrice) : '');
  const [maxInput, setMaxInput] = useState(maxPrice !== undefined ? String(maxPrice) : '');
  const [prevPriceKey, setPrevPriceKey] = useState(`${minPrice ?? ''}-${maxPrice ?? ''}`);

  const currentPriceKey = `${minPrice ?? ''}-${maxPrice ?? ''}`;
  if (currentPriceKey !== prevPriceKey) {
    setPrevPriceKey(currentPriceKey);
    setMinInput(minPrice !== undefined ? String(minPrice) : '');
    setMaxInput(maxPrice !== undefined ? String(maxPrice) : '');
  }

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  const { data: brands = [] } = useQuery({
    queryKey: ['brands'],
    queryFn: getBrands,
  });

  const {
    data: productsPage,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['products', { q, category, brand, minPrice, maxPrice, sort, page }],
    queryFn: () =>
      getProducts({
        q: q || undefined,
        category: category || undefined,
        brand: brand || undefined,
        minPrice,
        maxPrice,
        sort,
        page,
        size: PAGE_SIZE,
      }),
  });

  const updateParams = (updates: Record<string, string | undefined>, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      if (value === undefined || value === '') {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    }
    if (resetPage) {
      next.delete('page');
    }
    setSearchParams(next);
  };

  const handleClearFilters = () => {
    setSearchParams(new URLSearchParams());
  };

  const handleApplyCustomPrice = (e: FormEvent) => {
    e.preventDefault();
    const minVal = minInput.trim();
    const maxVal = maxInput.trim();
    updateParams({
      minPrice: minVal && Number(minVal) >= 0 ? minVal : undefined,
      maxPrice: maxVal && Number(maxVal) >= 0 ? maxVal : undefined,
    });
  };

  const hasActiveFilters = Boolean(
    q || category || brand || minPrice !== undefined || maxPrice !== undefined,
  );

  const activeCategoryName = categories.find((c) => c.slug === category)?.name;
  const activeBrandName = brands.find((b) => b.slug === brand)?.name;

  const products = productsPage?.content ?? [];
  const totalElements = productsPage?.totalElements ?? 0;
  const totalPages = productsPage?.totalPages ?? 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Page Heading */}
      <div className="mb-6 flex flex-col gap-2 border-b border-slate-800/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">
            {activeCategoryName
              ? activeCategoryName
              : activeBrandName
                ? `Thương hiệu ${activeBrandName}`
                : q
                  ? `Kết quả cho "${q}"`
                  : 'Tất cả sản phẩm'}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Lọc nhanh theo danh mục, thương hiệu và khoảng giá phù hợp nhu cầu của bạn
          </p>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleClearFilters}
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-500/50 hover:text-cyan-300 sm:self-auto"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Xóa bộ lọc
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Sidebar Filters */}
        <aside className="space-y-6 lg:col-span-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Filter className="h-4 w-4 text-cyan-400" />
              <span>Bộ lọc sản phẩm</span>
            </div>

            {/* Category Filter */}
            <div className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Danh mục
              </h2>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => updateParams({ category: undefined })}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                    !category
                      ? 'bg-cyan-500/15 font-semibold text-cyan-300'
                      : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                  }`}
                >
                  <span>Tất cả danh mục</span>
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => updateParams({ category: cat.slug })}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                      category === cat.slug
                        ? 'bg-cyan-500/15 font-semibold text-cyan-300'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                  >
                    <span>{cat.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Brand Filter */}
            <div className="space-y-2.5 border-t border-slate-800 pt-5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Thương hiệu
              </h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => updateParams({ brand: undefined })}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    !brand
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-300'
                      : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  Tất cả
                </button>
                {brands.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => updateParams({ brand: b.slug })}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      brand === b.slug
                        ? 'border-cyan-500 bg-cyan-500/15 text-cyan-300'
                        : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700 hover:text-white'
                    }`}
                  >
                    {b.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Range Filter */}
            <div className="space-y-3 border-t border-slate-800 pt-5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Khoảng giá (VND)
              </h2>

              <div className="grid grid-cols-1 gap-1.5">
                {PRICE_PRESETS.map((preset) => {
                  const isSelected = minPrice === preset.min && maxPrice === preset.max;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        updateParams({
                          minPrice: preset.min !== undefined ? String(preset.min) : undefined,
                          maxPrice: preset.max !== undefined ? String(preset.max) : undefined,
                        })
                      }
                      className={`rounded-lg border px-3 py-1.5 text-left text-xs font-medium transition-colors ${
                        isSelected
                          ? 'border-cyan-500 bg-cyan-500/15 text-cyan-300'
                          : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700 hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleApplyCustomPrice} className="space-y-2 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    step={100000}
                    placeholder="Từ (VND)"
                    value={minInput}
                    onChange={(e) => setMinInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                  <input
                    type="number"
                    min={0}
                    step={100000}
                    placeholder="Đến (VND)"
                    value={maxInput}
                    onChange={(e) => setMaxInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-cyan-500 hover:text-slate-950"
                >
                  Áp dụng khoảng giá
                </button>
              </form>
            </div>
          </div>
        </aside>

        {/* Product List Area */}
        <div className="space-y-6 lg:col-span-9">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3">
            <div className="flex items-center gap-2 text-sm text-slate-300">
              <SlidersHorizontal className="h-4 w-4 text-cyan-400" />
              <span>
                Hiển thị <strong className="text-white">{totalElements}</strong> sản phẩm
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <label htmlFor="sort-select" className="text-xs text-slate-400">
                Sắp xếp:
              </label>
              <select
                id="sort-select"
                value={sort}
                onChange={(e) => updateParams({ sort: e.target.value })}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-100 focus:border-cyan-500 focus:outline-none"
              >
                <option value="newest">Mới nhất</option>
                <option value="price_asc">Giá tăng dần</option>
                <option value="price_desc">Giá giảm dần</option>
              </select>
            </div>
          </div>

          {/* Product Grid / States */}
          {isLoading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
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
          ) : isError ? (
            <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-10 text-center">
              <p className="text-sm font-medium text-rose-300">
                Không thể tải danh sách sản phẩm. Vui lòng kiểm tra kết nối máy chủ.
              </p>
            </div>
          ) : products.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-900/50 px-6 py-16 text-center">
              <SearchX className="h-12 w-12 text-slate-600" />
              <h3 className="mt-4 text-base font-semibold text-white">
                Không tìm thấy sản phẩm phù hợp
              </h3>
              <p className="mt-1 max-w-md text-sm text-slate-400">
                Thử thay đổi từ khóa tìm kiếm hoặc nới lỏng khoảng giá và bộ lọc thương hiệu.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 transition-colors"
                >
                  <RotateCcw className="h-4 w-4" />
                  Đặt lại bộ lọc
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <nav
                  aria-label="Phân trang"
                  className="flex items-center justify-center gap-2 pt-4"
                >
                  <button
                    type="button"
                    disabled={page <= 0}
                    onClick={() => updateParams({ page: String(page - 1) }, false)}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-3 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-500/50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Trước
                  </button>

                  {Array.from({ length: totalPages }).map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => updateParams({ page: String(idx) }, false)}
                      className={`h-9 min-w-9 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                        idx === page
                          ? 'border-cyan-500 bg-cyan-500 text-slate-950'
                          : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-cyan-500/50 hover:text-white'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={page >= totalPages - 1}
                    onClick={() => updateParams({ page: String(page + 1) }, false)}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-3 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-500/50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Sau
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
