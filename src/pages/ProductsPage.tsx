import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  FileSpreadsheet,
  ArrowRight,
  Sparkles,
  ChevronRight,
  Package,
  Layers,
  ArrowUpDown,
  CheckCircle2,
  ShoppingCart,
} from 'lucide-react';
import { Product, Category } from '../types/index.ts';
import { useQuote } from '../context/QuoteContext.tsx';
import { useCart } from '../context/CartContext.tsx';

interface ProductsPageProps {
  products: Product[];
  categories: Category[];
  selectedCategoryId?: string;
  onNavigate: (view: string, param?: string) => void;
}

export const ProductsPage: React.FC<ProductsPageProps> = ({
  products,
  categories,
  selectedCategoryId = 'all',
  onNavigate,
}) => {
  const { addItem, setIsDrawerOpen } = useQuote();
  const { buyNow } = useCart();
  const [activeCategory, setActiveCategory] = useState<string>(selectedCategoryId);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc' | 'name'>('newest');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 9;

  // Filter & Sort
  const filteredProducts = useMemo(() => {
    let list = products.slice();

    if (activeCategory && activeCategory !== 'all') {
      list = list.filter(p => p.categoryId === activeCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        p =>
          p.name.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q) ||
          (p.categoryName && p.categoryName.toLowerCase().includes(q))
      );
    }

    if (sortBy === 'price_asc') {
      list.sort((a, b) => (a.basePrice || 0) - (b.basePrice || 0));
    } else if (sortBy === 'price_desc') {
      list.sort((a, b) => (b.basePrice || 0) - (a.basePrice || 0));
    } else if (sortBy === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    } else {
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return list;
  }, [products, activeCategory, searchQuery, sortBy]);

  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage) || 1;
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredProducts.slice(start, start + itemsPerPage);
  }, [filteredProducts, currentPage]);

  const handleCategoryChange = (catId: string) => {
    setActiveCategory(catId);
    setCurrentPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Page Header */}
      <div className="bg-gradient-to-r from-blue-900 via-slate-900 to-blue-950 rounded-2xl p-6 sm:p-8 text-white relative overflow-hidden shadow-lg">
        <div className="max-w-2xl relative z-10 space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-800/80 text-cyan-300 text-xs font-semibold">
            <Package className="w-3.5 h-3.5" />
            <span>Hệ Thống Phân Phối Hạt Hút Ẩm Toàn Diện</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            DANH MỤC SẢN PHẨM HÚT ẨM NAM VIỆT
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Cung cấp đầy đủ các chủng loại Silica Gel, Clay, Molecular Sieve, CaCl2, túi hút ẩm định lượng sẵn và dây treo container tiêu chuẩn xuất khẩu.
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Tìm theo tên sản phẩm, mã SP (NV-SG-01...)"
            value={searchQuery}
            onChange={e => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition"
          />
        </div>

        {/* Sort Dropdown */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-end">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>Sắp xếp:</span>
          </div>
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value as any)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="newest">Mới cập nhật</option>
            <option value="name">Tên sản phẩm (A-Z)</option>
            <option value="price_asc">Giá tăng dần</option>
            <option value="price_desc">Giá giảm dần</option>
          </select>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <button
          onClick={() => handleCategoryChange('all')}
          className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
            activeCategory === 'all'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          Tất cả sản phẩm ({products.length})
        </button>
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => handleCategoryChange(cat.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
              activeCategory === cat.id
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {cat.name} {cat.productCount ? `(${cat.productCount})` : ''}
          </button>
        ))}
      </div>

      {/* Products Grid */}
      {paginatedProducts.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 shadow-sm max-w-lg mx-auto">
          <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
            <Search className="w-8 h-8" />
          </div>
          <h3 className="font-bold text-base text-slate-800 mb-1">Không tìm thấy sản phẩm phù hợp</h3>
          <p className="text-xs text-slate-500 mb-4">
            Quý khách vui lòng thử tìm kiếm với từ khóa khác hoặc đặt lại bộ lọc danh mục.
          </p>
          <button
            onClick={() => {
              setActiveCategory('all');
              setSearchQuery('');
            }}
            className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-700 transition"
          >
            Xem toàn bộ sản phẩm
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {paginatedProducts.map(product => (
            <div
              key={product.id}
              className="bg-white rounded-2xl overflow-hidden border border-slate-200 hover:border-blue-400 hover:shadow-xl transition flex flex-col group"
            >
              {/* Product Image */}
              <div
                className="relative h-56 overflow-hidden bg-slate-50 cursor-pointer"
                onClick={() => onNavigate('product-detail', product.id)}
              >
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                  <span className="text-[10px] font-bold text-blue-700 bg-white/95 backdrop-blur px-2 py-0.5 rounded shadow">
                    {product.code}
                  </span>
                  <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    Sẵn hàng
                  </span>
                </div>
              </div>

              {/* Product Info */}
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                    {product.categoryName}
                  </span>
                  <h3
                    onClick={() => onNavigate('product-detail', product.id)}
                    className="font-bold text-sm text-slate-900 group-hover:text-blue-600 transition cursor-pointer line-clamp-2"
                  >
                    {product.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-2 line-clamp-2">
                    {product.shortDescription}
                  </p>

                  {/* Tech specs quick summary */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {product.specs.slice(0, 2).map((s, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] bg-slate-50 text-slate-600 px-2 py-0.5 rounded border border-slate-200"
                      >
                        {s.property}: <strong>{s.value}</strong>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Pricing & Actions */}
                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] text-slate-400 block">Đơn giá:</span>
                    <span className="text-xs font-bold text-blue-700">
                      {product.basePrice
                        ? new Intl.NumberFormat('vi-VN').format(product.basePrice) + ' đ / ' + product.priceUnit
                        : 'Liên hệ để nhận báo giá'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => buyNow(product, 1)}
                      className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1 shadow-xs cursor-pointer"
                      title="Mua luôn không cần báo giá"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span>Mua Luôn</span>
                    </button>

                    <button
                      onClick={() => {
                        addItem(product, 1);
                        setIsDrawerOpen(true);
                      }}
                      className="px-2.5 py-2 bg-slate-100 text-slate-700 hover:bg-amber-100 hover:text-amber-800 rounded-lg text-xs font-semibold transition flex items-center gap-1 cursor-pointer"
                      title="Thêm vào giỏ báo giá sỉ"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
                      <span>Báo giá</span>
                    </button>

                    <button
                      onClick={() => onNavigate('product-detail', product.id)}
                      className="px-2.5 py-2 bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-lg text-xs font-medium transition cursor-pointer"
                    >
                      Chi tiết
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-6">
          <button
            disabled={currentPage === 1}
            onClick={() => {
              setCurrentPage(p => Math.max(1, p - 1));
              window.scrollTo({ top: 300, behavior: 'smooth' });
            }}
            className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition"
          >
            Trang trước
          </button>

          {[...Array(totalPages)].map((_, i) => (
            <button
              key={i}
              onClick={() => {
                setCurrentPage(i + 1);
                window.scrollTo({ top: 300, behavior: 'smooth' });
              }}
              className={`w-9 h-9 rounded-lg text-xs font-bold transition ${
                currentPage === i + 1
                  ? 'bg-blue-600 text-white shadow'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {i + 1}
            </button>
          ))}

          <button
            disabled={currentPage === totalPages}
            onClick={() => {
              setCurrentPage(p => Math.min(totalPages, p + 1));
              window.scrollTo({ top: 300, behavior: 'smooth' });
            }}
            className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition"
          >
            Trang sau
          </button>
        </div>
      )}
    </div>
  );
};
