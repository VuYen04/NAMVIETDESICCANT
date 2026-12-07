import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  ShieldCheck,
  Truck,
  Droplets,
  Package,
  Layers,
  Sparkles,
  CheckCircle2,
  ChevronRight,
  FileCheck2,
  Warehouse,
  PackageCheck,
  FileSpreadsheet,
  Container,
  Factory,
  Cpu,
  Shirt,
  Box,
  ShoppingCart,
  AlertTriangle,
  PhoneCall,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Product, Category, CompanyInfo, SalesStaff } from '../types/index.ts';
import { useQuote } from '../context/QuoteContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { useCustomerAuth } from '../context/CustomerAuthContext.tsx';
import { api } from '../services/api.ts';

interface HomePageProps {
  products: Product[];
  categories: Category[];
  company: CompanyInfo;
  onNavigate: (view: string, param?: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  products,
  categories,
  company,
  onNavigate,
}) => {
  const { addItem, setIsDrawerOpen } = useQuote();
  const { buyNow } = useCart();
  const { customerUser, refreshNotifications } = useCustomerAuth();

  const [staffList, setStaffList] = useState<SalesStaff[]>([]);

  // Quick Quote Form State on Homepage
  const [quickForm, setQuickForm] = useState({
    customerName: '',
    companyName: '',
    phoneNumber: '',
    email: '',
    address: '',
    productId: products[0]?.id || '',
    quantity: 100,
    unit: 'kg',
    intendedUse: 'May mặc & Da giày',
    notes: '',
    isUrgent: false,
    assignedStaffId: '',
  });

  const [formSubmitting, setFormSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<{
    success: boolean;
    message: string;
    code?: string;
    staffName?: string;
    staffPhone?: string;
  } | null>(null);

  useEffect(() => {
    api.getSalesStaff(false).then(list => {
      setStaffList(list);
      const def = list.find(s => s.isDefault) || list[0];
      if (def) {
        setQuickForm(prev => ({ ...prev, assignedStaffId: prev.assignedStaffId || def.id }));
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (customerUser) {
      setQuickForm(prev => ({
        ...prev,
        customerName: prev.customerName || customerUser.fullName || '',
        companyName: prev.companyName || customerUser.companyName || '',
        phoneNumber: prev.phoneNumber || customerUser.phoneNumber || '',
        email: prev.email || customerUser.email || '',
        address: prev.address || customerUser.address || '',
      }));
    }
  }, [customerUser]);

  const handleQuickQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSubmitting(true);
    setSubmitResult(null);

    try {
      const selectedProduct = products.find(p => p.id === quickForm.productId) || products[0];

      const res = await api.submitQuotation({
        customerName: quickForm.customerName,
        companyName: quickForm.companyName,
        phoneNumber: quickForm.phoneNumber,
        email: quickForm.email,
        address: quickForm.address,
        intendedUse: quickForm.intendedUse,
        additionalNotes: quickForm.notes,
        isUrgent: quickForm.isUrgent,
        assignedStaffId: quickForm.assignedStaffId || undefined,
        items: [
          {
            productId: selectedProduct ? selectedProduct.id : 'custom',
            productCode: selectedProduct?.code || 'NV-CUSTOM',
            productName: selectedProduct?.name || 'Sản phẩm hạt hút ẩm',
            packagingType: selectedProduct?.packaging[0]?.size || 'Bao tiêu chuẩn',
            quantity: quickForm.quantity,
            unit: quickForm.unit as any,
          },
        ],
      });

      if (res.success && res.data) {
        setSubmitResult({
          success: true,
          message: res.message,
          code: res.data.requestCode,
          staffName: res.staffDispatchInfo?.staffName,
          staffPhone: res.staffDispatchInfo?.staffPhone,
        });
        refreshNotifications().catch(() => {});
        try {
          confetti({
            particleCount: 80,
            spread: 70,
            origin: { y: 0.6 },
          });
        } catch {}
        setQuickForm(prev => ({
          ...prev,
          notes: '',
          isUrgent: false,
        }));
      } else {
        setSubmitResult({
          success: false,
          message: res.message || 'Không thể gửi yêu cầu báo giá. Vui lòng thử lại.',
        });
      }
    } catch (err: any) {
      setSubmitResult({
        success: false,
        message: err?.message || 'Không thể kết nối đến máy chủ. Vui lòng thử lại sau.',
      });
    } finally {
      setFormSubmitting(false);
    }
  };

  const featuredProducts = products.filter(p => p.isFeatured).slice(0, 6);

  return (
    <div className="space-y-16 lg:space-y-24">
      {/* 1. HERO BANNER */}
      <section className="relative bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 text-white overflow-hidden py-16 lg:py-24">
        {/* Abstract Background Orbs */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 rounded-full bg-blue-600/20 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-80 h-80 rounded-full bg-cyan-500/15 blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Column: Headlines & CTAs */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-900/60 border border-blue-700/60 text-cyan-300 text-xs font-semibold backdrop-blur-sm">
                <ShieldCheck className="w-4 h-4 text-cyan-400" />
                <span>Nhà sản xuất & Phân phối hạt hút ẩm chuẩn xuất khẩu</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-white">
                GIẢI PHÁP HÚT ẨM <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-300">
                  TOÀN DIỆN CHO DOANH NGHIỆP
                </span>
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl font-normal">
                {company.introText}
              </p>

              {/* Main CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  onClick={() => onNavigate('products')}
                  className="px-6 py-3.5 bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-bold rounded-xl shadow-lg shadow-blue-600/30 flex items-center gap-2 transition hover:-translate-y-0.5 cursor-pointer"
                >
                  <span>Khám Phá Sản Phẩm</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  onClick={() => onNavigate('quotation')}
                  className="px-6 py-3.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs sm:text-sm font-bold rounded-xl shadow-lg shadow-cyan-500/20 flex items-center gap-2 transition hover:-translate-y-0.5 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Nhận Báo Giá Ngay</span>
                </button>

                <button
                  onClick={() => onNavigate('contact')}
                  className="px-5 py-3.5 bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-semibold rounded-xl border border-slate-700 transition cursor-pointer"
                >
                  Liên Hệ Tư Vấn
                </button>
              </div>

              {/* Trust Indicators (Honest 2025 Figures) */}
              <div className="pt-6 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <div className="text-xl sm:text-2xl font-black text-white">Hàng trăm tấn</div>
                  <div className="text-slate-400 text-[11px] font-medium">Năng lực cung ứng / tháng</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-black text-cyan-400">100%</div>
                  <div className="text-slate-400 text-[11px] font-medium">Chuẩn RoHS & REACH</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-black text-white">2025</div>
                  <div className="text-slate-400 text-[11px] font-medium">Kho vận 2 miền Nam - Bắc</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-black text-emerald-400">24 - 48h</div>
                  <div className="text-slate-400 text-[11px] font-medium">Giao hàng KCN toàn quốc</div>
                </div>
              </div>
            </div>

            {/* Right Column: Hero Visual Showcase */}
            <div className="lg:col-span-5 relative">
              <div className="relative rounded-2xl overflow-hidden border border-slate-800 shadow-2xl bg-slate-900/60 backdrop-blur">
                <img
                  src="https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=800&q=80"
                  alt="Hạt hút ẩm Silica Gel Nam Việt"
                  className="w-full h-80 object-cover opacity-90 hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />

                <div className="absolute bottom-0 left-0 right-0 p-6 space-y-2">
                  <span className="text-[10px] font-extrabold tracking-wider uppercase text-cyan-400 bg-cyan-950/80 px-2.5 py-1 rounded border border-cyan-800/50">
                    Sản Phẩm Tiêu Biểu
                  </span>
                  <h3 className="text-lg font-bold text-white">
                    Hạt Hút Ẩm Silica Gel & Dây Treo Container Nam Việt
                  </h3>
                  <p className="text-xs text-slate-300">
                    Bảo vệ 100% hàng xuất khẩu khỏi nấm mốc, rỉ sét và ẩm ướt trong mọi hành trình vận chuyển dài ngày.
                  </p>
                </div>
              </div>

              {/* Floating Quality Badge */}
              <div className="absolute -bottom-5 -left-4 bg-slate-900/95 border border-slate-700/80 p-3.5 rounded-xl shadow-xl flex items-center gap-3 backdrop-blur">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">Đạt Chuẩn Kiểm Định SGS</div>
                  <div className="text-[11px] text-slate-400">CO, CQ, MSDS đầy đủ từng lô</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. PRODUCT CATEGORIES */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-100">
            DANH MỤC HÀNG HÓA
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-3">
            HỆ THỐNG SẢN PHẨM HÚT ẨM TOÀN DIỆN
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-2">
            Đầy đủ mọi chủng loại vật liệu hút ẩm đáp ứng tiêu chuẩn khắt khe của từng ngành công nghiệp xuất khẩu.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.map((cat, idx) => (
            <div
              key={cat.id}
              onClick={() => onNavigate('products', cat.id)}
              className="bg-white rounded-2xl p-6 border border-slate-200/80 hover:border-blue-400 hover:shadow-xl transition group cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4 group-hover:bg-blue-600 group-hover:text-white transition">
                  {idx === 0 && <Droplets className="w-6 h-6" />}
                  {idx === 1 && <Sparkles className="w-6 h-6" />}
                  {idx === 2 && <Layers className="w-6 h-6" />}
                  {idx === 3 && <Cpu className="w-6 h-6" />}
                  {idx === 4 && <Container className="w-6 h-6" />}
                  {idx === 5 && <Package className="w-6 h-6" />}
                  {idx >= 6 && <Truck className="w-6 h-6" />}
                </div>

                <h3 className="font-bold text-sm text-slate-900 group-hover:text-blue-600 transition mb-2">
                  {cat.name}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed line-clamp-3">
                  {cat.description}
                </p>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-blue-600">
                <span>Xem danh mục</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. FEATURED PRODUCTS */}
      <section className="bg-slate-100/60 py-16 border-y border-slate-200/60">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-blue-600 bg-white px-3 py-1 rounded-full border border-blue-200">
                SẢN PHẨM NỔI BẬT
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
                HẠT HÚT ẨM ĐƯỢC CÁC NHÀ MÁY TIN DÙNG
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Sản lượng xuất bán lớn nhất, độ hút ẩm cao và luôn sẵn hàng số lượng lớn trong kho.
              </p>
            </div>
            <button
              onClick={() => onNavigate('products')}
              className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 group bg-white px-4 py-2.5 rounded-xl border border-slate-200 shadow-sm transition"
            >
              <span>Xem toàn bộ danh mục ({products.length} sản phẩm)</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProducts.map(product => (
              <div
                key={product.id}
                className="bg-white rounded-2xl overflow-hidden border border-slate-200 hover:border-blue-400 hover:shadow-xl transition flex flex-col group"
              >
                {/* Product Image */}
                <div
                  className="relative h-52 overflow-hidden bg-slate-50 cursor-pointer"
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

                {/* Content */}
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

                    {/* Quick Specs badges */}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {product.specs.slice(0, 2).map((s, i) => (
                        <span
                          key={i}
                          className="text-[10px] bg-slate-50 text-slate-600 px-2 py-0.5 rounded border border-slate-200"
                        >
                          {s.property}: <strong>{s.value}</strong>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Pricing & CTA */}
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
                        <span className="hidden sm:inline">Báo giá</span>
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
        </div>
      </section>

      {/* 4. CUSTOMER INDUSTRIES SERVED */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-100">
            ỨNG DỤNG THỰC TẾ
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-3">
            PHỤC VỤ ĐA NGÀNH NGHỀ & LĨNH VỰC XUẤT KHẨU
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-2">
            Mỗi ngành nghề có đặc thù độ ẩm riêng biệt, Nam Việt cung cấp giải pháp may đo chuẩn xác cho từng nhóm hàng.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-white border border-slate-200 hover:shadow-lg transition">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
              <Shirt className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-slate-900 mb-1">Dệt May & Thời Trang Xuất Khẩu</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Túi hút ẩm Spunbond hoặc Tyvek không bụi, không độc hại DMF-Free, bảo vệ áo khoác, quần áo không bị ố vàng, mốc ẩm khi đóng gói xuất khẩu sang Hoa Kỳ và Châu Âu.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-slate-200 hover:shadow-lg transition">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3">
              <Box className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-slate-900 mb-1">Da Giày, Túi Xách & Đồ Da</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Gói hút ẩm Clay tự nhiên hoặc Silica Gel đóng hộp giày, ngăn chặn hoàn toàn nấm mốc bề mặt da thật, da PU trong quá trình lưu kho và vận chuyển dài ngày.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-slate-200 hover:shadow-lg transition">
            <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center mb-3">
              <Cpu className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-slate-900 mb-1">Linh Kiện Điện Tử & Bán Dẫn</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Túi hút ẩm phòng sạch Tyvek chống tĩnh điện ESD, kết hợp Thẻ chỉ thị đo độ ẩm HIC 6 chấm kiểm soát độ ẩm cho IC, PCB, vi mạch nhạy cảm theo tiêu chuẩn IPC/JEDEC.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-slate-200 hover:shadow-lg transition">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
              <Droplets className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-slate-900 mb-1">Nông Sản & Thực Phẩm Khô</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Bảo quản hạt điều, cà phê, hồ tiêu, bánh kẹo, nông sản sấy giòn. Túi hút ẩm an toàn đạt tiêu chuẩn tiếp xúc thực phẩm, không mùi, không lẫn tạp chất.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-slate-200 hover:shadow-lg transition">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
              <Container className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-slate-900 mb-1">Vận Tải Container Đường Biển</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Dây treo hút ẩm container 1kg - 2kg Calcium Chloride hút cực mạnh tới 300% trọng lượng, loại bỏ hoàn toàn hiện tượng mưa container làm ướt sũng thùng carton hàng hóa.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-slate-200 hover:shadow-lg transition">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-3">
              <Factory className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-slate-900 mb-1">Kính Hộp & Cơ Khí Chính Xác</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Hạt sàng phân tử Molecular Sieve 4A điền cữ nhôm kính hộp cách âm, sấy sâu đường ống khí nén và bảo vệ các chi tiết máy kim loại chống rỉ sét ăn mòn.
            </p>
          </div>
        </div>
      </section>

      {/* 5. WHY CHOOSE NAM VIET (Configurable claims) */}
      <section className="bg-slate-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-cyan-400 bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
              LỢI THẾ CẠNH TRANH
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-3">
              TẠI SAO DOANH NGHIỆP LỰA CHỌN NAM VIỆT?
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-2">
              Đối tác chiến lược cung ứng vật tư hút ẩm công nghiệp bền vững, chuẩn mực chất lượng và giá thành trực tiếp từ nhà máy.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {company.advantages.map(adv => (
              <div
                key={adv.id}
                className="p-6 rounded-2xl bg-slate-800/80 border border-slate-700/80 hover:border-cyan-400/50 transition group"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-600/30 border border-blue-500/30 text-cyan-400 flex items-center justify-center font-bold mb-4 group-hover:bg-blue-600 group-hover:text-white transition">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-white mb-2 group-hover:text-cyan-300 transition">
                  {adv.title}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {adv.desc}
                </p>
              </div>
            ))}
          </div>

          {/* Quality Commitment Callout */}
          <div className="mt-12 p-8 rounded-2xl bg-gradient-to-r from-blue-900/60 to-cyan-900/40 border border-blue-700/50 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2">
              <h4 className="text-base font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-cyan-400" />
                <span>Cam Kết Chất Lượng Vàng & Chính Sách Đổi Trả Minh Bạch</span>
              </h4>
              <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
                Hoàn tiền 100% hoặc đổi mới ngay nếu sản phẩm kiểm tra không đạt chỉ tiêu hút ẩm hay độ bụi quy định. Đầy đủ hóa đơn VAT, chứng từ kiểm định độc lập SGS cho từng đợt giao nhận.
              </p>
            </div>
            <button
              onClick={() => onNavigate('about')}
              className="px-5 py-3 bg-white text-slate-900 hover:bg-slate-100 font-bold text-xs rounded-xl shrink-0 transition"
            >
              Xem Chi Tiết Năng Lực
            </button>
          </div>
        </div>
      </section>

      {/* 6. ORDER & QUOTATION WORKFLOW (4 Steps) */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-100">
            QUY TRÌNH HỢP TÁC
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-3">
            4 BƯỚC NHẬN BÁO GIÁ VÀ CUNG ỨNG HÀNG HÓA
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-2">
            Quy trình làm việc chuyên nghiệp, phản hồi nhanh chóng, hỗ trợ hợp đồng và hóa đơn đầy đủ cho doanh nghiệp.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-6 bg-white rounded-2xl border border-slate-200 relative">
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-black text-xs flex items-center justify-center mb-4">
              01
            </div>
            <h3 className="font-bold text-sm text-slate-900 mb-2">Gửi Yêu Cầu Báo Giá</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Điền thông tin sản phẩm, số lượng và quy cách đóng gói qua form trực tuyến hoặc liên hệ trực tiếp qua hotline/Zalo.
            </p>
          </div>

          <div className="p-6 bg-white rounded-2xl border border-slate-200 relative">
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-black text-xs flex items-center justify-center mb-4">
              02
            </div>
            <h3 className="font-bold text-sm text-slate-900 mb-2">Tư Vấn & Gửi Báo Giá Gốc</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Kỹ sư hóa chất tính toán định mức chuẩn và phòng kinh doanh gửi bảng giá chi tiết có chiết khấu tốt nhất trong 15-30 phút.
            </p>
          </div>

          <div className="p-6 bg-white rounded-2xl border border-slate-200 relative">
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-black text-xs flex items-center justify-center mb-4">
              03
            </div>
            <h3 className="font-bold text-sm text-slate-900 mb-2">Gửi Mẫu Thử Nghiệm Miễn Phí</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Cung cấp mẫu thử thực tế để phòng QA/QC của quý nhà máy kiểm tra độ hút ẩm và tương thích đóng gói.
            </p>
          </div>

          <div className="p-6 bg-white rounded-2xl border border-slate-200 relative">
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-black text-xs flex items-center justify-center mb-4">
              04
            </div>
            <h3 className="font-bold text-sm text-slate-900 mb-2">Ký Hợp Đồng & Giao Hàng</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Giao hàng tận kho doanh nghiệp đúng tiến độ cam kết, kèm đầy đủ biên bản bàn giao, CO/CQ và hóa đơn tài chính.
            </p>
          </div>
        </div>
      </section>

      {/* 7. CERTIFICATES, DUAL WAREHOUSES & TECHNICAL SUPPORT */}
      <section className="bg-slate-50 py-16 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-blue-600 bg-white px-3 py-1 rounded-full border border-blue-200">
              TIÊU CHUẨN &amp; KHO VẬN
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-3">
              CHỨNG TỪ XUẤT KHẨU, KHO BÃI &amp; HỖ TRỢ MẪU THỬ
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-2">
              Thông tin minh bạch về hồ sơ kỹ thuật, hệ thống kho hàng hai miền và dịch vụ tư vấn định mức thực tế tại Nam Việt.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4 border border-blue-100">
                  <FileCheck2 className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-sm text-slate-900 mb-2">
                  Hồ Sơ Chứng Từ &amp; Hóa Đơn VAT
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  Cung cấp đầy đủ bộ tài liệu kỹ thuật phục vụ xuất khẩu và nghiệm thu gồm{' '}
                  <strong>RoHS 2.0, REACH SVHC, DMF-Free, MSDS, CO/CQ</strong> theo từng lô hàng, kèm hóa đơn GTGT đầy đủ (MST: {company.taxCode || '3604070887'}).
                </p>
              </div>
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-blue-700">
                <span>Đáp ứng hàng xuất khẩu Mỹ, EU, Nhật</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="w-11 h-11 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center mb-4 border border-cyan-100">
                  <Warehouse className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-sm text-slate-900 mb-2">
                  Kho Bãi Chủ Động Hai Miền Nam – Bắc
                </h3>
                <div className="text-xs text-slate-600 leading-relaxed space-y-1.5 mb-4">
                  <p>
                    <strong>Kho TP.HCM:</strong> {company.headquarters || 'Số 8, trục chính Đông Tây, phường Đông Hòa, TP. Hồ Chí Minh'}
                  </p>
                  <p>
                    <strong>Kho Hà Nội:</strong> {company.factoryAddress || 'Bãi xe Nam Việt, gầm cầu Thanh Trì, Lĩnh Nam, Hà Nội'}
                  </p>
                </div>
              </div>
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-slate-700">
                <span>{company.businessHours || 'T2 – CN: 8h00 – 17h00'}</span>
                <span className="text-emerald-600 font-bold">Giao KCN 24 – 48h</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4 border border-emerald-100">
                  <PackageCheck className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-sm text-slate-900 mb-2">
                  Mẫu Thử Miễn Phí &amp; Gia Công Quy Cách
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  Hỗ trợ tính toán định mức gram/m³ phù hợp từng loại bao bì (Silica Gel, Clay Bentonite, Molecular Sieve, CaCl2), gửi mẫu test thực tế và đóng gói màng OPP, giấy lụa hoặc Tyvek theo yêu cầu.
                </p>
              </div>
              <div className="pt-4 border-t border-slate-100">
                <button
                  onClick={() => onNavigate('quotation')}
                  className="w-full flex items-center justify-between text-xs font-bold text-blue-600 hover:text-blue-800 transition cursor-pointer"
                >
                  <span>Đăng ký nhận mẫu thử &amp; báo giá</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. DIRECT QUICK QUOTATION FORM ON HOMEPAGE */}
      <section className="max-w-5xl mx-auto px-4 pb-12">
        <div className="bg-gradient-to-br from-blue-900 via-slate-900 to-slate-950 rounded-3xl p-6 sm:p-10 text-white shadow-2xl border border-slate-800">
          <div className="max-w-2xl mx-auto text-center mb-8">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 bg-blue-950/80 px-3 py-1 rounded-full border border-cyan-800/60">
              BÁO GIÁ NHANH TRỰC TIẾP
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-3">
              NHẬN BẢNG BÁO GIÁ TỐT NHẤT CHO DOANH NGHIỆP
            </h2>
            <p className="text-xs text-slate-300 mt-2">
              Vui lòng điền thông tin nhu cầu, chuyên viên Nam Việt sẽ phản hồi báo giá ưu đãi và gửi mẫu thử nghiệm tận nơi.
            </p>
          </div>

          {submitResult && (
            <div
              className={`p-4 rounded-xl text-xs mb-6 ${
                submitResult.success
                  ? 'bg-emerald-950/80 border border-emerald-500/60 text-emerald-200'
                  : 'bg-red-950/80 border border-red-500/60 text-red-200'
              }`}
            >
              <div className="font-bold text-sm mb-1">
                {submitResult.success ? 'Yêu cầu báo giá đã được ghi nhận!' : 'Chưa thể gửi yêu cầu:'}
              </div>
              <p>{submitResult.message}</p>
              {submitResult.code && (
                <div className="mt-2 pt-2 border-t border-emerald-800 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between font-mono">
                    <span>Mã tra cứu báo giá của quý khách:</span>
                    <span className="font-bold text-cyan-300 bg-emerald-900/60 px-2.5 py-1 rounded border border-emerald-700">
                      {submitResult.code}
                    </span>
                  </div>
                  {submitResult.staffPhone && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-emerald-100">
                      <span>Đã chuyển thông báo tới nhân viên: <strong>{submitResult.staffName}</strong></span>
                      <a href={`tel:${submitResult.staffPhone}`} className="font-mono font-bold text-cyan-300 underline flex items-center gap-1">
                        <PhoneCall className="w-3 h-3" />
                        {submitResult.staffPhone}
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleQuickQuoteSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1">
                  Họ và tên người liên hệ <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Nguyễn Văn Nam"
                  value={quickForm.customerName}
                  onChange={e => setQuickForm({ ...quickForm, customerName: e.target.value })}
                  className="w-full bg-slate-800/90 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1">
                  Tên công ty / Nhà máy
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: Công ty May Xuất Khẩu Nam Việt"
                  value={quickForm.companyName}
                  onChange={e => setQuickForm({ ...quickForm, companyName: e.target.value })}
                  className="w-full bg-slate-800/90 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1">
                  Số điện thoại <span className="text-red-400">*</span>
                </label>
                <input
                  type="tel"
                  required
                  placeholder="Ví dụ: 0912345678 (10 số)"
                  value={quickForm.phoneNumber}
                  onChange={e => setQuickForm({ ...quickForm, phoneNumber: e.target.value })}
                  className="w-full bg-slate-800/90 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1">
                  Email nhận báo giá <span className="text-red-400">*</span>
                </label>
                <input
                  type="email"
                  required
                  placeholder="Ví dụ: purchasing@doanhnghiep.vn"
                  value={quickForm.email}
                  onChange={e => setQuickForm({ ...quickForm, email: e.target.value })}
                  className="w-full bg-slate-800/90 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-200 mb-1">
                  Địa chỉ giao hàng / Nhà máy <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Lô B4, KCN Tiên Sơn, Tỉnh Bắc Ninh"
                  value={quickForm.address}
                  onChange={e => setQuickForm({ ...quickForm, address: e.target.value })}
                  className="w-full bg-slate-800/90 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1">
                  Sản phẩm quan tâm
                </label>
                <select
                  value={quickForm.productId}
                  onChange={e => setQuickForm({ ...quickForm, productId: e.target.value })}
                  className="w-full bg-slate-800/90 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400 transition"
                >
                  {products.map(p => (
                    <option key={p.id} value={p.id} className="bg-slate-900 text-white">
                      [{p.code}] {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-200 mb-1">
                    Số lượng cần mua
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={quickForm.quantity}
                    onChange={e => setQuickForm({ ...quickForm, quantity: parseInt(e.target.value) || 1 })}
                    className="w-full bg-slate-800/90 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-200 mb-1">
                    Đơn vị tính
                  </label>
                  <select
                    value={quickForm.unit}
                    onChange={e => setQuickForm({ ...quickForm, unit: e.target.value })}
                    className="w-full bg-slate-800/90 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400 transition"
                  >
                    <option value="kg" className="bg-slate-900">kg</option>
                    <option value="bao" className="bg-slate-900">bao (25kg)</option>
                    <option value="thùng" className="bg-slate-900">thùng</option>
                    <option value="kiện" className="bg-slate-900">kiện</option>
                    <option value="tấn" className="bg-slate-900">tấn</option>
                    <option value="gói" className="bg-slate-900">gói</option>
                    <option value="dây" className="bg-slate-900">dây</option>
                  </select>
                </div>
              </div>

              {staffList.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-200 mb-1">
                    Chọn nhân viên kinh doanh phụ trách (SĐT trực tiếp)
                  </label>
                  <select
                    value={quickForm.assignedStaffId}
                    onChange={e => setQuickForm({ ...quickForm, assignedStaffId: e.target.value })}
                    className="w-full bg-slate-800/90 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400 transition"
                  >
                    {staffList.map(st => (
                      <option key={st.id} value={st.id} className="bg-slate-900 text-white">
                        {st.fullName} — {st.phoneNumber} ({st.region})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-end">
                <label className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-slate-800/90 border border-slate-700 cursor-pointer text-xs text-slate-200 hover:border-rose-400 transition">
                  <input
                    type="checkbox"
                    checked={quickForm.isUrgent}
                    onChange={e => setQuickForm({ ...quickForm, isUrgent: e.target.checked })}
                    className="w-4 h-4 text-rose-500 rounded border-slate-600"
                  />
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="font-semibold">Đơn cần báo giá GẤP (Ưu tiên ngay)</span>
                </label>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-200 mb-1">
                  Yêu cầu kỹ thuật & Ghi chú bổ sung
                </label>
                <textarea
                  rows={2}
                  placeholder="Ví dụ: Cần chứng nhận RoHS, kiểm nghiệm SGS, đóng gói màng Tyvek 5g..."
                  value={quickForm.notes}
                  onChange={e => setQuickForm({ ...quickForm, notes: e.target.value })}
                  className="w-full bg-slate-800/90 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition"
                />
              </div>
            </div>

            <div className="text-center pt-2">
              <button
                type="submit"
                disabled={formSubmitting}
                className="w-full sm:w-auto px-8 py-3.5 bg-gradient-to-r from-blue-600 via-cyan-500 to-blue-600 hover:from-blue-500 hover:to-cyan-400 text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-lg shadow-blue-500/25 transition disabled:opacity-50 cursor-pointer"
              >
                {formSubmitting ? 'Đang gửi yêu cầu...' : 'GỬI YÊU CẦU BÁO GIÁ NGAY'}
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
};
