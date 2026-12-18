import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  Box,
  Layers,
  Plus,
  Save,
  Star,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  addAdminVariant,
  archiveAdminProduct,
  createAdminProduct,
  getAdminProducts,
  getApiErrorMessage,
  PRODUCT_STATUS_META,
  updateAdminVariant,
  type AdminProductResponse,
  type ProductStatus,
} from '../../features/admin/api';
import {
  getBrands,
  getCategories,
  type BrandItem,
  type CategoryItem,
  type ProductVariant,
} from '../../features/catalog/api';
import { formatVND } from '../../lib/format';

function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

interface CreateProductModalProps {
  categories: CategoryItem[];
  brands: BrandItem[];
  onClose: () => void;
  onSuccess: () => void;
}

function CreateProductModal({
  categories,
  brands,
  onClose,
  onSuccess,
}: CreateProductModalProps) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [categoryId, setCategoryId] = useState<string>(
    categories[0] ? String(categories[0].id) : '',
  );
  const [brandId, setBrandId] = useState<string>(
    brands[0] ? String(brands[0].id) : '',
  );
  const [status, setStatus] = useState<ProductStatus>('ACTIVE');
  const [featured, setFeatured] = useState(false);
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [specsJson, setSpecsJson] = useState(
    '{\n  "connection": "Tri-mode",\n  "warranty": "24 tháng"\n}',
  );

  const [sku, setSku] = useState('');
  const [variantName, setVariantName] = useState('');
  const [price, setPrice] = useState('');
  const [compareAtPrice, setCompareAtPrice] = useState('');
  const [stockQuantity, setStockQuantity] = useState('10');

  const createMutation = useMutation({
    mutationFn: createAdminProduct,
    onSuccess: () => {
      toast.success('Tạo sản phẩm mới thành công');
      onSuccess();
      onClose();
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Không thể tạo sản phẩm'));
    },
  });

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugTouched) {
      setSlug(slugify(value));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (!categoryId || !brandId) {
      toast.error('Vui lòng chọn danh mục và thương hiệu');
      return;
    }

    let parsedSpecs: Record<string, unknown> = {};
    if (specsJson.trim()) {
      try {
        const parsed = JSON.parse(specsJson) as unknown;
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
          toast.error('Specs phải là một JSON object hợp lệ (ví dụ: {"dpi": 26000})');
          return;
        }
        parsedSpecs = parsed as Record<string, unknown>;
      } catch {
        toast.error('JSON thông số kỹ thuật (specs) không hợp lệ');
        return;
      }
    }

    const numericPrice = Number(price);
    const numericStock = Number(stockQuantity);
    const numericCompare = compareAtPrice.trim()
      ? Number(compareAtPrice)
      : null;

    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      toast.error('Giá bán biến thể không hợp lệ');
      return;
    }
    if (!Number.isInteger(numericStock) || numericStock < 0) {
      toast.error('Số lượng tồn kho phải là số nguyên không âm');
      return;
    }
    if (
      numericCompare !== null &&
      (!Number.isFinite(numericCompare) || numericCompare < 0)
    ) {
      toast.error('Giá so sánh không hợp lệ');
      return;
    }

    createMutation.mutate({
      categoryId: Number(categoryId),
      brandId: Number(brandId),
      name: name.trim(),
      slug: slug.trim().toLowerCase(),
      shortDescription: shortDescription.trim() || null,
      description: description.trim() || null,
      thumbnailUrl: thumbnailUrl.trim() || null,
      specs: parsedSpecs,
      status,
      featured,
      variants: [
        {
          sku: sku.trim(),
          variantName: variantName.trim(),
          price: numericPrice,
          compareAtPrice: numericCompare,
          stockQuantity: numericStock,
          imageUrl: thumbnailUrl.trim() || null,
          active: true,
        },
      ],
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-white">Tạo sản phẩm mới</h2>
            <p className="text-xs text-slate-400">
              Nhập thông tin sản phẩm, thông số JSON và biến thể đầu tiên
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-5 overflow-y-auto p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Tên sản phẩm *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="VD: Keychron Q1 Pro"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Slug *
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                placeholder="keychron-q1-pro"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Danh mục *
              </label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
              >
                <option value="">-- Chọn danh mục --</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Thương hiệu *
              </label>
              <select
                required
                value={brandId}
                onChange={(e) => setBrandId(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
              >
                <option value="">-- Chọn thương hiệu --</option>
                {brands.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Trạng thái
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductStatus)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
              >
                <option value="ACTIVE">Đang bán (ACTIVE)</option>
                <option value="DRAFT">Bản nháp (DRAFT)</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                URL ảnh đại diện
              </label>
              <input
                type="url"
                value={thumbnailUrl}
                onChange={(e) => setThumbnailUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-cyan-500 focus:ring-cyan-500"
            />
            Hiển thị ở mục Sản phẩm nổi bật
          </label>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Mô tả ngắn
            </label>
            <input
              type="text"
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="Tóm tắt ngắn hiển thị ở thẻ sản phẩm"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Mô tả chi tiết
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả đầy đủ về sản phẩm..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Thông số kỹ thuật (JSON)
            </label>
            <textarea
              rows={4}
              value={specsJson}
              onChange={(e) => setSpecsJson(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-cyan-200 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div className="rounded-xl border border-cyan-500/20 bg-slate-950/60 p-4">
            <h3 className="text-sm font-bold text-cyan-300">
              Biến thể đầu tiên *
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Mỗi sản phẩm cần ít nhất 1 biến thể (SKU, giá bán, tồn kho) để mở bán.
            </p>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  SKU *
                </label>
                <input
                  type="text"
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="VD: KC-Q1P-BLK-RED"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Tên biến thể *
                </label>
                <input
                  type="text"
                  required
                  value={variantName}
                  onChange={(e) => setVariantName(e.target.value)}
                  placeholder="VD: Carbon Black / Red Switch"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Giá bán (VND) *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  step={1000}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="3990000"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Giá so sánh / gốc (VND)
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={compareAtPrice}
                  onChange={(e) => setCompareAtPrice(e.target.value)}
                  placeholder="4490000"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Tồn kho *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  step={1}
                  value={stockQuantity}
                  onChange={(e) => setStockQuantity(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-300 hover:bg-slate-800"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {createMutation.isPending ? 'Đang tạo...' : 'Tạo sản phẩm'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface VariantEditRowProps {
  variant: ProductVariant;
  onUpdated: () => void;
}

function VariantEditRow({ variant, onUpdated }: VariantEditRowProps) {
  const [price, setPrice] = useState(String(variant.price));
  const [compareAtPrice, setCompareAtPrice] = useState(
    variant.compareAtPrice !== null ? String(variant.compareAtPrice) : '',
  );
  const [stockQuantity, setStockQuantity] = useState(
    String(variant.stockQuantity),
  );
  const [active, setActive] = useState(variant.active);

  const updateMutation = useMutation({
    mutationFn: () => {
      const numericPrice = Number(price);
      const numericStock = Number(stockQuantity);
      const numericCompare = compareAtPrice.trim()
        ? Number(compareAtPrice)
        : null;

      if (!Number.isFinite(numericPrice) || numericPrice < 0) {
        throw new Error('Giá bán không hợp lệ');
      }
      if (!Number.isInteger(numericStock) || numericStock < 0) {
        throw new Error('Tồn kho phải là số nguyên không âm');
      }
      if (
        numericCompare !== null &&
        (!Number.isFinite(numericCompare) || numericCompare < 0)
      ) {
        throw new Error('Giá gốc không hợp lệ');
      }

      return updateAdminVariant(variant.id, {
        sku: variant.sku,
        variantName: variant.variantName,
        attributes: variant.attributes,
        price: numericPrice,
        compareAtPrice: numericCompare,
        stockQuantity: numericStock,
        imageUrl: variant.imageUrl,
        active,
      });
    },
    onSuccess: () => {
      toast.success(`Đã cập nhật biến thể ${variant.sku}`);
      onUpdated();
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Không thể cập nhật biến thể'));
    },
  });

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-white">{variant.variantName}</p>
          <p className="font-mono text-xs text-slate-400">SKU: {variant.sku}</p>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-300">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-cyan-500"
          />
          Đang mở bán
        </label>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-4">
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Giá bán (VND)
          </label>
          <input
            type="number"
            min={0}
            step={1000}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Giá gốc (VND)
          </label>
          <input
            type="number"
            min={0}
            step={1000}
            value={compareAtPrice}
            onChange={(e) => setCompareAtPrice(e.target.value)}
            placeholder="Không có"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Tồn kho
          </label>
          <input
            type="number"
            min={0}
            step={1}
            value={stockQuantity}
            onChange={(e) => setStockQuantity(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div className="flex items-end">
          <button
            type="button"
            disabled={updateMutation.isPending}
            onClick={() => updateMutation.mutate()}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {updateMutation.isPending ? 'Đang lưu...' : 'Lưu thay đổi'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface VariantsModalProps {
  product: AdminProductResponse;
  onClose: () => void;
  onUpdated: () => void;
}

function VariantsModal({ product, onClose, onUpdated }: VariantsModalProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [sku, setSku] = useState('');
  const [variantName, setVariantName] = useState('');
  const [price, setPrice] = useState('');
  const [stockQuantity, setStockQuantity] = useState('10');

  const addMutation = useMutation({
    mutationFn: () =>
      addAdminVariant(product.id, {
        sku: sku.trim(),
        variantName: variantName.trim(),
        price: Number(price),
        stockQuantity: Number(stockQuantity),
        active: true,
      }),
    onSuccess: () => {
      toast.success('Đã thêm biến thể mới');
      setSku('');
      setVariantName('');
      setPrice('');
      setStockQuantity('10');
      setShowAddForm(false);
      onUpdated();
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Không thể thêm biến thể'));
    },
  });

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(price);
    const numericStock = Number(stockQuantity);
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      toast.error('Giá bán không hợp lệ');
      return;
    }
    if (!Number.isInteger(numericStock) || numericStock < 0) {
      toast.error('Tồn kho không hợp lệ');
      return;
    }
    addMutation.mutate();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold text-white">
              Chỉnh sửa giá &amp; tồn kho
            </h2>
            <p className="truncate text-xs text-slate-400">{product.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-6">
          {product.variants.length === 0 ? (
            <p className="rounded-xl border border-slate-800 bg-slate-950/60 p-6 text-center text-sm text-slate-400">
              Sản phẩm này chưa có biến thể nào.
            </p>
          ) : (
            product.variants.map((variant) => (
              <VariantEditRow
                key={`${variant.id}-${variant.price}-${variant.stockQuantity}-${variant.active}`}
                variant={variant}
                onUpdated={onUpdated}
              />
            ))
          )}

          {showAddForm ? (
            <form
              onSubmit={handleAddSubmit}
              className="rounded-xl border border-cyan-500/30 bg-slate-950/80 p-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-cyan-300">
                  Thêm biến thể mới
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Đóng
                </button>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="SKU *"
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-mono text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                />
                <input
                  type="text"
                  required
                  value={variantName}
                  onChange={(e) => setVariantName(e.target.value)}
                  placeholder="Tên biến thể *"
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                />
                <input
                  type="number"
                  required
                  min={0}
                  step={1000}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Giá bán (VND) *"
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                />
                <input
                  type="number"
                  required
                  min={0}
                  step={1}
                  value={stockQuantity}
                  onChange={(e) => setStockQuantity(e.target.value)}
                  placeholder="Tồn kho *"
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                />
              </div>
              <div className="mt-3 flex justify-end">
                <button
                  type="submit"
                  disabled={addMutation.isPending}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {addMutation.isPending ? 'Đang thêm...' : 'Thêm biến thể'}
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-slate-700 px-4 py-2.5 text-xs font-semibold text-cyan-400 hover:border-cyan-500/50 hover:bg-cyan-500/5"
            >
              <Plus className="h-4 w-4" />
              Thêm biến thể mới
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminProductsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);

  const { data: productsPage, isLoading } = useQuery({
    queryKey: ['admin', 'products', page],
    queryFn: () => getAdminProducts(page, 12),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  const { data: brands = [] } = useQuery({
    queryKey: ['brands'],
    queryFn: getBrands,
  });

  const invalidateCatalog = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
  };

  const archiveMutation = useMutation({
    mutationFn: archiveAdminProduct,
    onSuccess: (archived) => {
      toast.success(`Đã lưu trữ sản phẩm "${archived.name}"`);
      invalidateCatalog();
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Không thể lưu trữ sản phẩm'));
    },
  });

  const products = productsPage?.content ?? [];
  const totalPages = productsPage?.totalPages ?? 0;
  const editingProduct =
    products.find((p) => p.id === editingProductId) ?? null;

  const handleArchive = (product: AdminProductResponse) => {
    if (product.status === 'ARCHIVED') return;
    if (!window.confirm(`Lưu trữ sản phẩm "${product.name}"?`)) return;
    archiveMutation.mutate(product.id);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Quản lý sản phẩm
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Tạo mới sản phẩm, chỉnh sửa nhanh giá/tồn kho biến thể hoặc lưu trữ.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-400 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Tạo sản phẩm mới
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="h-16 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60"
            />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800 text-slate-400">
            <Box className="h-6 w-6" />
          </div>
          <p className="mt-3 text-base font-bold text-white">
            Chưa có sản phẩm nào
          </p>
          <p className="mt-1 text-sm text-slate-400">
            Nhấn &ldquo;Tạo sản phẩm mới&rdquo; để bắt đầu thêm danh mục hàng hóa.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800/80 bg-slate-950/40 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Sản phẩm</th>
                  <th className="px-5 py-3.5 font-semibold">Danh mục / Hãng</th>
                  <th className="px-5 py-3.5 font-semibold">Giá bán</th>
                  <th className="px-5 py-3.5 font-semibold">Tồn kho</th>
                  <th className="px-5 py-3.5 font-semibold">Trạng thái</th>
                  <th className="px-5 py-3.5 text-right font-semibold">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {products.map((product) => {
                  const statusMeta = PRODUCT_STATUS_META[product.status];
                  const isLowStock = product.totalStock <= 5;

                  return (
                    <tr
                      key={product.id}
                      className="hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          {product.thumbnailUrl ? (
                            <img
                              src={product.thumbnailUrl}
                              alt={product.name}
                              className="h-11 w-11 shrink-0 rounded-lg border border-slate-800 object-cover bg-slate-950"
                            />
                          ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-950 text-slate-500">
                              <Box className="h-5 w-5" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate font-semibold text-white">
                                {product.name}
                              </p>
                              {product.featured && (
                                <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400" />
                              )}
                            </div>
                            <p className="truncate font-mono text-xs text-slate-500">
                              /{product.slug} · {product.variants.length} biến thể
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5">
                        <p className="text-slate-200">{product.categoryName}</p>
                        <p className="text-xs text-slate-500">
                          {product.brandName}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-cyan-400">
                        {product.minPrice === product.maxPrice
                          ? formatVND(product.minPrice)
                          : `${formatVND(product.minPrice)} - ${formatVND(product.maxPrice)}`}
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-lg px-2.5 py-1 text-xs font-bold ${
                            isLowStock
                              ? 'bg-rose-500/15 text-rose-300'
                              : 'bg-slate-800 text-slate-200'
                          }`}
                        >
                          {product.totalStock}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.className}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingProductId(product.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300 transition-colors"
                          >
                            <Layers className="h-3.5 w-3.5" />
                            Giá &amp; Kho
                          </button>

                          <button
                            type="button"
                            disabled={
                              product.status === 'ARCHIVED' ||
                              archiveMutation.isPending
                            }
                            onClick={() => handleArchive(product)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-rose-500/50 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-40 transition-colors"
                          >
                            <Archive className="h-3.5 w-3.5" />
                            Archive
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-800/80 px-5 py-3.5">
              <p className="text-xs text-slate-400">
                Tổng cộng {productsPage?.totalElements ?? 0} sản phẩm
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-slate-700 disabled:opacity-40"
                >
                  Trang trước
                </button>
                <span className="text-xs text-slate-400">
                  Trang {page + 1} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={productsPage?.last}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-slate-700 disabled:opacity-40"
                >
                  Trang sau
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {showCreateModal && (
        <CreateProductModal
          categories={categories}
          brands={brands}
          onClose={() => setShowCreateModal(false)}
          onSuccess={invalidateCatalog}
        />
      )}

      {editingProduct && (
        <VariantsModal
          product={editingProduct}
          onClose={() => setEditingProductId(null)}
          onUpdated={invalidateCatalog}
        />
      )}
    </div>
  );
}
