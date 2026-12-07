import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  FileSpreadsheet,
  Package,
  Layers,
  PhoneCall,
  ChevronRight,
  Plus,
  Minus,
  Sparkles,
  Award,
  Clock,
  ArrowRight,
  ShoppingCart,
  Check,
} from 'lucide-react';
import { Product } from '../types/index.ts';
import { useQuote } from '../context/QuoteContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { api } from '../services/api.ts';

interface ProductDetailPageProps {
  productId: string;
  allProducts: Product[];
  onNavigate: (view: string, param?: string) => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  productId,
  allProducts,
  onNavigate,
}) => {
  const { addItem, setIsDrawerOpen } = useQuote();
  const { buyNow, addToCart, setIsCartOpen } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPackaging, setSelectedPackaging] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(100);
  const [selectedUnit, setSelectedUnit] = useState<string>('kg');
  const [activeImage, setActiveImage] = useState<string>('');
  const [justAddedCart, setJustAddedCart] = useState(false);

  useEffect(() => {
    async function fetchDetail() {
      setLoading(true);
      try {
        const p = await api.getProductById(productId);
        setProduct(p);
        setActiveImage(p.imageUrl);
        setSelectedPackaging(p.packaging[0]?.size || 'Bao tiêu chuẩn');
        setSelectedUnit(p.priceUnit || 'kg');
      } catch (e) {
        // Fallback from allProducts
        const found = allProducts.find(item => item.id === productId || item.slug === productId);
        if (found) {
          setProduct(found);
          setActiveImage(found.imageUrl);
          setSelectedPackaging(found.packaging[0]?.size || 'Bao tiêu chuẩn');
          setSelectedUnit(found.priceUnit || 'kg');
        }
      } finally {
        setLoading(false);
      }
    }

    fetchDetail();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [productId, allProducts]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-slate-500">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-xs font-semibold">Đang tải thông tin chi tiết sản phẩm...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-900 mb-2">Không tìm thấy sản phẩm</h2>
        <p className="text-xs text-slate-500 mb-6">Sản phẩm này có thể đã ngừng cung cấp hoặc không tồn tại.</p>
        <button
          onClick={() => onNavigate('products')}
          className="px-5 py-2.5 bg-blue-600 text-white text-xs font-bold rounded-xl hover:bg-blue-700 transition"
        >
          Quay lại danh mục sản phẩm
        </button>
      </div>
    );
  }

  const handleAddQuote = (goToQuotationPage = false) => {
    addItem(product, quantity, selectedUnit, selectedPackaging);
    if (goToQuotationPage) {
      onNavigate('quotation');
    } else {
      setIsDrawerOpen(true);
    }
  };

  const relatedProducts = allProducts
    .filter(p => p.categoryId === product.categoryId && p.id !== product.id)
    .slice(0, 3);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-8">
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-1.5 text-xs text-slate-500">
        <button onClick={() => onNavigate('home')} className="hover:text-blue-600 transition">
          Trang chủ
        </button>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <button onClick={() => onNavigate('products')} className="hover:text-blue-600 transition">
          Sản phẩm
        </button>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-slate-900 font-semibold truncate max-w-xs">{product.name}</span>
      </nav>

      {/* Main Product Showcase Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-sm">
        {/* Left: Product Images */}
        <div className="lg:col-span-6 space-y-3">
          <div className="rounded-xl overflow-hidden bg-slate-50 border border-slate-200 relative aspect-4/3">
            <img
              src={activeImage}
              alt={product.name}
              className="w-full h-full object-cover transition-all duration-300"
            />
            <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
              <span className="text-[11px] font-bold text-blue-700 bg-white/95 backdrop-blur px-2.5 py-1 rounded shadow">
                Mã SP: {product.code}
              </span>
              <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200">
                Sẵn hàng kho
              </span>
            </div>
          </div>

          {/* Additional thumbnails if available */}
          {product.additionalImages && product.additionalImages.length > 0 && (
            <div className="flex gap-2">
              <button
                onClick={() => setActiveImage(product.imageUrl)}
                className={`w-16 h-16 rounded-lg overflow-hidden border-2 transition ${
                  activeImage === product.imageUrl ? 'border-blue-600' : 'border-slate-200 opacity-70'
                }`}
              >
                <img src={product.imageUrl} alt="" className="w-full h-full object-cover" />
              </button>
              {product.additionalImages.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImage(img)}
                  className={`w-16 h-16 rounded-lg overflow-hidden border-2 transition ${
                    activeImage === img ? 'border-blue-600' : 'border-slate-200 opacity-70'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Quality Assurance Badges */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 grid grid-cols-2 gap-3 text-xs">
            <div className="flex items-center gap-2 text-slate-700">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Chuẩn RoHS 2.0 & REACH</span>
            </div>
            <div className="flex items-center gap-2 text-slate-700">
              <Award className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Kiểm định SGS, Intertek</span>
            </div>
            <div className="flex items-center gap-2 text-slate-700">
              <Package className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>Đóng bao nguyên đai 25kg</span>
            </div>
            <div className="flex items-center gap-2 text-slate-700">
              <Clock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Giao hàng KCN 24 - 48h</span>
            </div>
          </div>
        </div>

        {/* Right: Product Details & Quotation Request */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="text-xs font-bold text-blue-700 uppercase tracking-wider mb-1">
              {product.categoryName}
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
              {product.name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Pricing Box */}
          <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-100 flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-500 block">Đơn giá bán sỉ / lẻ:</span>
              <span className="text-lg font-black text-blue-800">
                {product.basePrice
                  ? new Intl.NumberFormat('vi-VN').format(product.basePrice) + ' đ / ' + product.priceUnit
                  : 'Liên hệ để nhận báo giá'}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-500 block">Tình trạng kho hàng:</span>
              <span className="text-xs font-bold text-emerald-700">
                {product.stockQuantityNote || 'Sẵn hàng số lượng lớn'}
              </span>
            </div>
          </div>

          {/* Packaging Selection */}
          {product.packaging.length > 0 && (
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-2">
                Chọn Quy cách đóng gói:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {product.packaging.map((pack, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedPackaging(pack.size)}
                    className={`p-3 rounded-xl border text-left transition ${
                      selectedPackaging === pack.size
                        ? 'border-blue-600 bg-blue-50/50 text-blue-900 font-bold'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700 text-xs'
                    }`}
                  >
                    <div className="font-bold text-xs">{pack.size}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{pack.packingType}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity & Unit Input */}
          <div className="flex flex-wrap items-end gap-3 pt-2">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Số lượng dự kiến:
              </label>
              <div className="flex items-center border border-slate-300 rounded-xl overflow-hidden bg-white">
                <button
                  onClick={() => setQuantity(q => Math.max(1, q - 25))}
                  className="px-3 py-2 text-slate-500 hover:bg-slate-100 transition"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={e => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-20 text-center font-bold text-sm py-2 border-x border-slate-200 focus:outline-none"
                />
                <button
                  onClick={() => setQuantity(q => q + 25)}
                  className="px-3 py-2 text-slate-500 hover:bg-slate-100 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Đơn vị tính:
              </label>
              <select
                value={selectedUnit}
                onChange={e => setSelectedUnit(e.target.value)}
                className="bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-500"
              >
                <option value="kg">kg</option>
                <option value="bao">bao (25kg)</option>
                <option value="thùng">thùng</option>
                <option value="kiện">kiện</option>
                <option value="tấn">tấn</option>
                <option value="gói">gói</option>
                <option value="dây">dây</option>
                <option value="thẻ">thẻ</option>
              </select>
            </div>
          </div>

          {/* Action CTAs: Direct Purchase vs Wholesale Quotation */}
          <div className="space-y-2.5 pt-4 border-t border-slate-100">
            {/* Primary Buy Now - No quotation needed */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                onClick={() => {
                  buyNow(product, quantity, selectedPackaging);
                }}
                className="py-3.5 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-sm rounded-xl shadow-lg hover:shadow-blue-500/25 flex items-center justify-center gap-2 transition transform active:scale-[0.99] cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>MUA NGAY (KHÔNG CẦN BÁO GIÁ)</span>
              </button>

              <button
                onClick={() => {
                  addToCart(product, quantity, selectedPackaging);
                  setJustAddedCart(true);
                  setTimeout(() => setJustAddedCart(false), 2000);
                }}
                className="py-3.5 px-4 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs rounded-xl border border-blue-200 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                {justAddedCart ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span className="text-emerald-700">Đã Thêm Vào Giỏ Hàng!</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="w-4 h-4 text-blue-600" />
                    <span>Thêm Vào Giỏ Hàng</span>
                  </>
                )}
              </button>
            </div>

            {/* Secondary Wholesale Quotation Request */}
            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <button
                onClick={() => handleAddQuote(false)}
                className="flex-1 py-2.5 px-3 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs rounded-xl border border-slate-200 flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
                <span>Thêm Vào Giỏ Báo Giá Sỉ</span>
              </button>

              <button
                onClick={() => handleAddQuote(true)}
                className="flex-1 py-2.5 px-3 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-xl shadow-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <span>Yêu Cầu Báo Giá Số Lượng Lớn</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="pt-2 text-center text-xs text-slate-500">
            Hỗ trợ tư vấn kỹ thuật trực tiếp qua Hotline: <strong>0963.181.111</strong>
          </div>
        </div>
      </div>

      {/* Tabs / Specifications & Applications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Col: Specs & Packaging */}
        <div className="lg:col-span-7 space-y-6">
          {/* Tech Specs Table */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Layers className="w-4 h-4 text-blue-600" />
              <span>Thông Số Kỹ Thuật Chi Tiết</span>
            </h3>

            <div className="divide-y divide-slate-100 text-xs">
              {product.specs.map((spec, i) => (
                <div key={i} className="py-2.5 flex justify-between gap-4">
                  <span className="text-slate-500 font-medium">{spec.property}</span>
                  <span className="font-bold text-slate-900 text-right">{spec.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Packaging Details */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Package className="w-4 h-4 text-blue-600" />
              <span>Quy Cách Đóng Gói Tiêu Chuẩn</span>
            </h3>

            <div className="space-y-3 text-xs">
              {product.packaging.map((pack, idx) => (
                <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200/60">
                  <div className="font-bold text-slate-900">{pack.size}</div>
                  <div className="text-slate-600 mt-1">Chất liệu: {pack.material}</div>
                  <div className="text-slate-500 mt-0.5">Hình thức: {pack.packingType}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Col: Applications & Advantages & Storage */}
        <div className="lg:col-span-5 space-y-6">
          {/* Applications */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Ứng Dụng Thực Tế</span>
            </h3>
            <ul className="space-y-2 text-xs text-slate-600">
              {product.applications.map((app, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-blue-600 font-bold">✓</span>
                  <span>{app}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Advantages */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Award className="w-4 h-4 text-amber-500" />
              <span>Ưu Điểm Vượt Trội</span>
            </h3>
            <ul className="space-y-2 text-xs text-slate-600">
              {product.advantages.map((adv, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-amber-500 font-bold">★</span>
                  <span>{adv}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Storage Instructions */}
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-2 text-xs">
            <h4 className="font-bold text-slate-800">Hướng Dẫn Bảo Quản & Sử Dụng:</h4>
            <p className="text-slate-600 leading-relaxed">
              {product.storageInstructions}
            </p>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="pt-8 border-t border-slate-200 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-base font-extrabold text-slate-900">Sản phẩm liên quan</h3>
            <button
              onClick={() => onNavigate('products', product.categoryId)}
              className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
            >
              <span>Xem cùng danh mục</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {relatedProducts.map(rel => (
              <div
                key={rel.id}
                onClick={() => onNavigate('product-detail', rel.id)}
                className="bg-white rounded-xl overflow-hidden border border-slate-200 hover:border-blue-400 hover:shadow-lg transition cursor-pointer group flex flex-col"
              >
                <div className="h-40 bg-slate-50 overflow-hidden">
                  <img
                    src={rel.imageUrl}
                    alt={rel.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-blue-600">{rel.code}</span>
                    <h4 className="font-bold text-xs text-slate-900 mt-1 line-clamp-2 group-hover:text-blue-600 transition">
                      {rel.name}
                    </h4>
                  </div>
                  <div className="mt-3 text-xs font-bold text-blue-700">
                    {rel.basePrice
                      ? new Intl.NumberFormat('vi-VN').format(rel.basePrice) + ' đ / ' + rel.priceUnit
                      : 'Liên hệ báo giá'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
