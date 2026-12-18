import { Link } from 'react-router-dom';
import { PackageCheck, PackageX } from 'lucide-react';
import type { ProductSummary } from '../../features/catalog/api';
import { formatVND } from '../../lib/format';

interface ProductCardProps {
  product: ProductSummary;
}

export function ProductCard({ product }: ProductCardProps) {
  const hasDiscount =
    product.compareAtPrice !== null && product.compareAtPrice > product.minPrice;
  const discountPercent = hasDiscount && product.compareAtPrice
    ? Math.round(((product.compareAtPrice - product.minPrice) / product.compareAtPrice) * 100)
    : 0;
  const inStock = product.totalStock > 0;

  return (
    <Link
      to={`/products/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-800/90 bg-slate-900/70 transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-500/50 hover:bg-slate-900 hover:shadow-lg hover:shadow-cyan-950/30"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-950">
        {product.thumbnailUrl ? (
          <img
            src={product.thumbnailUrl}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-slate-600">
            No Image
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <span className="rounded-md border border-slate-700/80 bg-slate-950/85 px-2 py-0.5 text-[11px] font-semibold text-cyan-300 backdrop-blur-sm">
            {product.brandName}
          </span>
        </div>

        {hasDiscount && discountPercent > 0 && (
          <span className="absolute right-3 top-3 rounded-md bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white shadow-sm">
            -{discountPercent}%
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <span className="text-[11px] font-medium text-slate-400">
          {product.categoryName}
        </span>

        <h3 className="mt-1 line-clamp-2 text-sm font-semibold text-slate-100 transition-colors group-hover:text-cyan-300">
          {product.name}
        </h3>

        {product.shortDescription && (
          <p className="mt-1.5 line-clamp-2 text-xs text-slate-400">
            {product.shortDescription}
          </p>
        )}

        <div className="mt-auto pt-4">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-base font-bold text-cyan-400">
              {formatVND(product.minPrice)}
            </span>
            {hasDiscount && product.compareAtPrice !== null && (
              <span className="text-xs text-slate-500 line-through">
                {formatVND(product.compareAtPrice)}
              </span>
            )}
          </div>

          <div className="mt-2.5 flex items-center justify-between border-t border-slate-800/80 pt-2.5 text-xs">
            {inStock ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
                <PackageCheck className="h-3.5 w-3.5" />
                Còn hàng
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-medium text-rose-400">
                <PackageX className="h-3.5 w-3.5" />
                Hết hàng
              </span>
            )}
            <span className="text-slate-500 group-hover:text-cyan-400 transition-colors">
              Xem chi tiết →
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
