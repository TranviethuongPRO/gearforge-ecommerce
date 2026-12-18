import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  ChevronRight,
  Cpu,
  Loader2,
  Minus,
  PackageX,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import { getProductBySlug } from '../features/catalog/api';
import { addToCart } from '../features/cart/api';
import { getApiErrorMessage } from '../features/auth/api';
import { formatVND } from '../lib/format';
import { useCartStore } from '../stores/useCartStore';
import { useAuthStore } from '../stores/useAuthStore';

const SPEC_LABELS: Record<string, string> = {
  layout: 'Layout',
  switch: 'Switch',
  polling_rate: 'Polling Rate',
  actuation_range: 'Điểm nhận phím',
  connection: 'Kết nối',
  keycaps: 'Keycaps',
  case_material: 'Chất liệu vỏ',
  mounting: 'Cấu trúc Mount',
  sensor: 'Cảm biến',
  weight: 'Trọng lượng',
  dpi: 'DPI tối đa',
  battery: 'Thời lượng pin',
  feet: 'Feet chuột',
  driver: 'Màng loa (Driver)',
  anc: 'Chống ồn chủ động',
  microphone: 'Micro',
  surround: 'Âm thanh vòm',
  panel: 'Tấm nền',
  resolution: 'Độ phân giải',
  refresh_rate: 'Tần số quét',
  response_time: 'Thời gian phản hồi',
  color_gamut: 'Độ phủ màu',
  sync: 'Đồng bộ hình ảnh',
  ports: 'Cổng kết nối',
  surface: 'Bề mặt',
  lighting: 'Đèn nền',
  base: 'Đế chống trượt',
  compatibility: 'Tương thích',
};

function formatSpecLabel(key: string): string {
  if (SPEC_LABELS[key]) return SPEC_LABELS[key];
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function ProductDetailPage() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const setItemCount = useCartStore((s) => s.setItemCount);

  const addToCartMutation = useMutation({
    mutationFn: addToCart,
    onSuccess: (cart) => {
      setItemCount(cart.totalItems);
      queryClient.setQueryData(['cart'], cart);
      toast.success('Đã thêm sản phẩm vào giỏ hàng');
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Không thể thêm sản phẩm vào giỏ hàng'));
    },
  });

  const {
    data: product,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['product', slug],
    queryFn: () => getProductBySlug(slug),
    enabled: Boolean(slug),
  });

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [selectedImageUrl, setSelectedImageUrl] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);

  const gallery = useMemo(() => {
    if (!product) return [];
    const urls = new Map<string, string>();
    for (const img of product.images) {
      urls.set(img.imageUrl, img.altText ?? product.name);
    }
    if (product.thumbnailUrl && !urls.has(product.thumbnailUrl)) {
      urls.set(product.thumbnailUrl, product.name);
    }
    return Array.from(urls.entries()).map(([url, alt]) => ({ url, alt }));
  }, [product]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="aspect-[4/3] animate-pulse rounded-2xl bg-slate-900 lg:col-span-6" />
          <div className="space-y-4 lg:col-span-6">
            <div className="h-4 w-32 animate-pulse rounded bg-slate-800" />
            <div className="h-8 w-3/4 animate-pulse rounded bg-slate-800" />
            <div className="h-10 w-48 animate-pulse rounded bg-slate-800" />
            <div className="h-28 w-full animate-pulse rounded-xl bg-slate-900" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <h1 className="text-2xl font-bold text-white">Không tìm thấy sản phẩm</h1>
        <p className="mt-2 text-sm text-slate-400">
          Sản phẩm có thể đã ngừng kinh doanh hoặc đường dẫn không chính xác.
        </p>
        <Link
          to="/products"
          className="mt-6 inline-flex items-center rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 transition-colors"
        >
          Quay lại danh sách sản phẩm
        </Link>
      </div>
    );
  }

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0] ?? null;

  const mainImage =
    selectedImageUrl ??
    activeVariant?.imageUrl ??
    gallery[0]?.url ??
    product.thumbnailUrl ??
    '';

  const currentPrice = activeVariant?.price ?? product.minPrice;
  const compareAtPrice =
    activeVariant?.compareAtPrice && activeVariant.compareAtPrice > currentPrice
      ? activeVariant.compareAtPrice
      : null;
  const savings = compareAtPrice ? compareAtPrice - currentPrice : 0;
  const discountPercent = compareAtPrice
    ? Math.round((savings / compareAtPrice) * 100)
    : 0;
  const maxStock = activeVariant?.stockQuantity ?? 0;
  const inStock = maxStock > 0;
  const safeQuantity = inStock ? Math.min(Math.max(1, quantity), maxStock) : 1;

  const handleSelectVariant = (variantId: string, variantImg: string | null) => {
    setSelectedVariantId(variantId);
    setQuantity(1);
    if (variantImg) {
      setSelectedImageUrl(variantImg);
    }
  };

  const handleAddToCart = () => {
    if (!activeVariant || !inStock) return;
    if (!user) {
      toast.info('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng');
      navigate('/login', { state: { from: location } });
      return;
    }
    addToCartMutation.mutate({
      variantId: activeVariant.id,
      quantity: safeQuantity,
    });
  };

  const specEntries = Object.entries(product.specs ?? {});

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
        <Link to="/" className="hover:text-cyan-400 transition-colors">
          Trang chủ
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-600" />
        <Link
          to={`/products?category=${product.categorySlug}`}
          className="hover:text-cyan-400 transition-colors"
        >
          {product.categoryName}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-600" />
        <span className="font-medium text-slate-200">{product.name}</span>
      </nav>

      {/* Main Product Section */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Image Gallery */}
        <div className="space-y-4 lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
            <div className="aspect-[4/3] w-full bg-slate-950">
              {mainImage ? (
                <img
                  src={mainImage}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-sm text-slate-600">
                  Không có ảnh
                </div>
              )}
            </div>
          </div>

          {gallery.length > 1 && (
            <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
              {gallery.map((item) => {
                const isActive = item.url === mainImage;
                return (
                  <button
                    key={item.url}
                    type="button"
                    onClick={() => setSelectedImageUrl(item.url)}
                    className={`overflow-hidden rounded-xl border transition-all ${
                      isActive
                        ? 'border-cyan-400 ring-2 ring-cyan-500/30'
                        : 'border-slate-800 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={item.url}
                      alt={item.alt}
                      className="aspect-[4/3] h-full w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Product Info & Variant Selector */}
        <div className="space-y-6 lg:col-span-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/products?brand=${product.brandSlug}`}
                className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 transition-colors"
              >
                {product.brandName}
              </Link>
              {activeVariant && (
                <span className="text-xs text-slate-500">SKU: {activeVariant.sku}</span>
              )}
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {product.name}
            </h1>

            {product.shortDescription && (
              <p className="text-sm leading-relaxed text-slate-300">
                {product.shortDescription}
              </p>
            )}
          </div>

          {/* Pricing Box */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-extrabold text-cyan-400">
                {formatVND(currentPrice)}
              </span>
              {compareAtPrice !== null && (
                <>
                  <span className="text-base text-slate-500 line-through">
                    {formatVND(compareAtPrice)}
                  </span>
                  <span className="rounded-md bg-rose-500/15 px-2 py-0.5 text-xs font-bold text-rose-400">
                    Tiết kiệm {discountPercent}% ({formatVND(savings)})
                  </span>
                </>
              )}
            </div>

            <div className="mt-3 flex items-center gap-2 text-xs">
              {inStock ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Còn {maxStock} sản phẩm sẵn kho
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-medium text-rose-400">
                  <PackageX className="h-4 w-4" />
                  Phiên bản này tạm hết hàng
                </span>
              )}
            </div>
          </div>

          {/* Variants */}
          {product.variants.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white">Chọn phiên bản</span>
                {activeVariant && (
                  <span className="text-xs text-cyan-300">{activeVariant.variantName}</span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {product.variants.map((variant) => {
                  const isSelected = activeVariant?.id === variant.id;
                  const variantOut = variant.stockQuantity <= 0;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => handleSelectVariant(variant.id, variant.imageUrl)}
                      className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all ${
                        isSelected
                          ? 'border-cyan-400 bg-cyan-500/10 ring-1 ring-cyan-400/40'
                          : 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
                      } ${variantOut ? 'opacity-55' : ''}`}
                    >
                      <span className="text-sm font-semibold text-slate-100">
                        {variant.variantName}
                      </span>
                      <div className="mt-1 flex w-full items-center justify-between text-xs">
                        <span className="font-bold text-cyan-400">
                          {formatVND(variant.price)}
                        </span>
                        <span className={variantOut ? 'text-rose-400' : 'text-slate-400'}>
                          {variantOut ? 'Hết hàng' : `Còn ${variant.stockQuantity}`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity & Add to Cart */}
          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
            <div className="inline-flex items-center rounded-xl border border-slate-800 bg-slate-900">
              <button
                type="button"
                aria-label="Giảm số lượng"
                disabled={!inStock || safeQuantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-11 w-11 items-center justify-center text-slate-300 transition-colors hover:text-white disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-12 text-center text-sm font-semibold text-white">
                {safeQuantity}
              </span>
              <button
                type="button"
                aria-label="Tăng số lượng"
                disabled={!inStock || safeQuantity >= maxStock}
                onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
                className="flex h-11 w-11 items-center justify-center text-slate-300 transition-colors hover:text-white disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!inStock || addToCartMutation.isPending}
              onClick={handleAddToCart}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
            >
              {addToCartMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShoppingCart className="h-4 w-4" />
              )}
              {!inStock
                ? 'Tạm hết hàng'
                : addToCartMutation.isPending
                  ? 'Đang thêm...'
                  : 'Thêm vào giỏ hàng'}
            </button>
          </div>

          {/* Commitments */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-800/80 bg-slate-900/40 p-4 text-xs text-slate-300 sm:grid-cols-2">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-cyan-400" />
              <span>Cam kết chính hãng 100%, đổi mới 15 ngày</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Truck className="h-4 w-4 shrink-0 text-cyan-400" />
              <span>Giao hàng nhanh toàn quốc, hỗ trợ COD</span>
            </div>
          </div>
        </div>
      </div>

      {/* Description & Technical Specs */}
      <div className="grid grid-cols-1 gap-8 border-t border-slate-800/80 pt-10 lg:grid-cols-12">
        <section className="space-y-4 lg:col-span-7">
          <h2 className="text-lg font-bold text-white">Mô tả sản phẩm</h2>
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-sm leading-relaxed text-slate-300">
            {product.description || product.shortDescription || 'Đang cập nhật mô tả chi tiết.'}
          </div>
        </section>

        <section className="space-y-4 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-cyan-400" />
            <h2 className="text-lg font-bold text-white">Thông số kỹ thuật</h2>
          </div>

          {specEntries.length > 0 ? (
            <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60">
              <dl className="divide-y divide-slate-800/80 text-sm">
                {specEntries.map(([key, value], index) => (
                  <div
                    key={key}
                    className={`grid grid-cols-5 gap-3 px-4 py-3 ${
                      index % 2 === 0 ? 'bg-slate-900/40' : 'bg-slate-950/30'
                    }`}
                  >
                    <dt className="col-span-2 font-medium text-slate-400">
                      {formatSpecLabel(key)}
                    </dt>
                    <dd className="col-span-3 font-medium text-slate-100">
                      {String(value)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-sm text-slate-400">
              Thông số kỹ thuật đang được cập nhật.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
