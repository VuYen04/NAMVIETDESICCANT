import React, { useState } from 'react';
import {
  FileSpreadsheet,
  CheckCircle2,
  PhoneCall,
  ShieldCheck,
  Truck,
  ArrowRight,
  Filter,
  Layers,
  HelpCircle,
  ShoppingCart,
} from 'lucide-react';
import { Product, Category, ProductPriceTier } from '../types/index.ts';
import { useQuote } from '../context/QuoteContext.tsx';
import { useCart } from '../context/CartContext.tsx';

interface PricingPageProps {
  products: Product[];
  categories: Category[];
  allPrices: ProductPriceTier[];
  onNavigate: (view: string, param?: string) => void;
}

export const PricingPage: React.FC<PricingPageProps> = ({
  products,
  categories,
  allPrices,
  onNavigate,
}) => {
  const { addItem, setIsDrawerOpen } = useQuote();
  const { buyNow } = useCart();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const filteredProducts = selectedCategory === 'all'
    ? products
    : products.filter(p => p.categoryId === selectedCategory);

  const handleQuoteThis = (product: Product) => {
    addItem(product, 1);
    setIsDrawerOpen(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-10">
      {/* Page Header */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 rounded-2xl p-6 sm:p-10 text-white relative overflow-hidden shadow-lg">
        <div className="max-w-2xl relative z-10 space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-800/80 text-cyan-300 text-xs font-semibold">
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Chính Sách Bảng Giá & Chiết Khấu B2B</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            BẢNG GIÁ & QUY CÁCH HẠT HÚT ẨM NAM VIỆT
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Chính sách giá bán buôn trực tiếp từ nhà máy sản xuất không qua trung gian. Hỗ trợ giá ưu đãi đặc biệt theo hợp đồng năm và số lượng đơn hàng container.
          </p>
        </div>
      </div>

      {/* 3 Tier Pricing Explanation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 bg-white rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Cấp độ 1</div>
            <h3 className="text-base font-extrabold text-slate-900 mb-1">Bán Lẻ & Mẫu Thử</h3>
            <div className="text-xs text-blue-600 font-semibold mb-3">Quy mô: Dưới 100kg</div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Phù hợp cho các xưởng nhỏ, cơ sở đóng gói thực phẩm bánh kẹo, hoặc các doanh nghiệp cần lấy mẫu thử nghiệm trước cho phòng QA.
            </p>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 text-xs font-semibold text-slate-700 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>Giao lẻ từ 1 bao 25kg hoặc 1 thùng</span>
          </div>
        </div>

        <div className="p-6 bg-blue-50/80 rounded-2xl border-2 border-blue-600 shadow-md flex flex-col justify-between relative">
          <div className="absolute -top-3 right-4 bg-blue-600 text-white text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full shadow">
            Phổ Biến Nhất
          </div>
          <div>
            <div className="text-xs font-bold text-blue-700 uppercase tracking-wider mb-2">Cấp độ 2</div>
            <h3 className="text-base font-extrabold text-slate-900 mb-1">Bán Sỉ Nhà Máy & Đại Lý</h3>
            <div className="text-xs text-blue-700 font-bold mb-3">Quy mô: 100kg - 1.000kg</div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Chính sách giá đại lý cấp 1 ưu đãi cho các nhà máy dệt may, da giày, linh kiện điện tử có kế hoạch sản xuất hàng tháng ổn định.
            </p>
          </div>
          <div className="mt-4 pt-4 border-t border-blue-200 text-xs font-bold text-blue-800 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-blue-600" />
            <span>Chiết khấu sâu & Hỗ trợ công nợ</span>
          </div>
        </div>

        <div className="p-6 bg-white rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Cấp độ 3</div>
            <h3 className="text-base font-extrabold text-slate-900 mb-1">Đơn Hàng Dự Án / Container</h3>
            <div className="text-xs text-emerald-600 font-semibold mb-3">Quy mô: &gt; 1 Tấn - Nhiều Container</div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Báo giá trọn gói trực tiếp tốt nhất thị trường, cam kết giữ giá ổn định theo quý/năm, miễn phí vận chuyển tận kho nhà máy trên toàn quốc.
            </p>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 text-xs font-semibold text-slate-700 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>Giá gốc xuất xưởng & CO/CQ trọn bộ</span>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <button
          onClick={() => setSelectedCategory('all')}
          className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
            selectedCategory === 'all'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          Tất cả sản phẩm ({products.length})
        </button>
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
              selectedCategory === cat.id
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Pricing Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-900 text-white text-xs uppercase tracking-wider font-bold">
                <th className="py-3.5 px-4">Sản Phẩm & Mã SP</th>
                <th className="py-3.5 px-4">Danh Mục</th>
                <th className="py-3.5 px-4">Quy Cách Đóng Gói</th>
                <th className="py-3.5 px-4">Tình Trạng Kho</th>
                <th className="py-3.5 px-4 text-right">Đơn Giá Tham Khảo</th>
                <th className="py-3.5 px-4 text-center">Báo Giá</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredProducts.map(p => {
                const tiers = allPrices.filter(t => t.productId === p.id);

                return (
                  <tr key={p.id} className="hover:bg-blue-50/40 transition">
                    <td className="py-4 px-4 font-bold text-slate-900">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="w-10 h-10 rounded-lg object-cover bg-slate-100 shrink-0 border border-slate-200"
                        />
                        <div>
                          <div className="font-bold text-slate-900 hover:text-blue-600 cursor-pointer" onClick={() => onNavigate('product-detail', p.id)}>
                            {p.name}
                          </div>
                          <span className="text-[10px] text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100 font-mono font-semibold">
                            {p.code}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4 text-slate-600 font-medium">
                      {p.categoryName}
                    </td>

                    <td className="py-4 px-4 text-slate-600">
                      <div className="space-y-0.5">
                        {p.packaging.map((pack, i) => (
                          <div key={i} className="text-[11px]">
                            • {pack.size} ({pack.packingType})
                          </div>
                        ))}
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Sẵn hàng</span>
                      </span>
                    </td>

                    <td className="py-4 px-4 text-right">
                      {p.basePrice ? (
                        <div>
                          <span className="font-extrabold text-blue-700 text-sm">
                            {new Intl.NumberFormat('vi-VN').format(p.basePrice)} đ
                          </span>
                          <span className="text-[11px] text-slate-500"> / {p.priceUnit}</span>
                        </div>
                      ) : (
                        <span className="text-xs font-bold text-blue-600 italic">
                          Liên hệ để nhận báo giá
                        </span>
                      )}

                      {tiers.length > 0 && (
                        <div className="text-[10px] text-slate-500 mt-1">
                          Có {tiers.length} mức giá theo khối lượng
                        </div>
                      )}
                    </td>

                    <td className="py-4 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => buyNow(p, 1)}
                          className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-xs transition inline-flex items-center gap-1 cursor-pointer"
                          title="Mua luôn không cần báo giá"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                          <span>Mua Luôn</span>
                        </button>
                        <button
                          onClick={() => handleQuoteThis(p)}
                          className="px-2.5 py-1.5 bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-800 rounded-lg text-xs font-semibold border border-slate-200 transition inline-flex items-center gap-1 cursor-pointer"
                          title="Thêm vào giỏ báo giá sỉ"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
                          <span>Báo giá</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Commercial Terms Notice */}
      <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 space-y-4">
        <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-blue-600" />
          <span>Ghi Chú Về Chính Sách Giá & Thương Mại:</span>
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600 leading-relaxed">
          <ul className="space-y-1.5 list-disc pl-4">
            <li>Đơn giá chưa bao gồm thuế giá trị gia tăng (VAT 8% - 10%).</li>
            <li>Xuất hóa đơn tài chính VAT điện tử hợp lệ đầy đủ cho mọi đơn hàng doanh nghiệp.</li>
            <li>Cung cấp mẫu thử miễn phí để phòng QA/QC kiểm tra trước khi đặt hàng số lượng lớn.</li>
          </ul>
          <ul className="space-y-1.5 list-disc pl-4">
            <li>Miễn phí vận chuyển tận kho nhà máy cho đơn hàng từ 500kg trong bán kính 30km từ tổng kho.</li>
            <li>Đơn hàng xuất khẩu hoặc đi cảng: Cung cấp trọn bộ CO, CQ, MSDS và Test Report SGS.</li>
            <li>Hỗ trợ thời hạn thanh toán linh hoạt và chiết khấu đặc biệt cho khách hàng ký hợp đồng định kỳ.</li>
          </ul>
        </div>
      </div>
    </div>
  );
};
