import React, { useState } from 'react';
import {
  PhoneCall,
  Mail,
  MapPin,
  Clock,
  ShieldCheck,
  FileSpreadsheet,
  Menu,
  X,
  ChevronDown,
  ArrowRight,
  ShoppingCart,
  User,
  Bell,
} from 'lucide-react';
import { useQuote } from '../context/QuoteContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { useCustomerAuth } from '../context/CustomerAuthContext.tsx';
import { Category } from '../types/index.ts';

interface NavbarProps {
  currentView: string;
  onNavigate: (view: string, param?: string) => void;
  categories: Category[];
}

export const Navbar: React.FC<NavbarProps> = ({ currentView, onNavigate, categories }) => {
  const { totalItemsCount: quoteCount, setIsDrawerOpen: openQuoteDrawer } = useQuote();
  const { totalItemsCount: cartCount, setIsCartOpen } = useCart();
  const {
    customerUser,
    isCustomerLoggedIn,
    unreadNotificationsCount,
    openAuthModal,
  } = useCustomerAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [productDropdownOpen, setProductDropdownOpen] = useState(false);

  const handleNav = (view: string, param?: string) => {
    onNavigate(view, param);
    setMobileMenuOpen(false);
    setProductDropdownOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const shortCustomerName = customerUser?.fullName
    ? customerUser.fullName.trim().split(/\s+/).slice(-2).join(' ')
    : 'Tài khoản';

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm border-b border-slate-100">
      {/* Top Info Bar */}
      <div className="bg-slate-900 text-slate-300 text-xs py-2 px-4 border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-2">
          <div className="flex items-center gap-4 flex-wrap">
            <a
              href="tel:0963181111"
              className="flex items-center gap-1.5 hover:text-cyan-400 font-medium transition whitespace-nowrap"
            >
              <PhoneCall className="w-3.5 h-3.5 text-cyan-400" />
              <span>Hotline: <strong>0963.181.111</strong></span>
            </a>
            <span className="text-slate-600 hidden sm:inline">|</span>
            <a
              href="mailto:NamViet.NguoiVanChuyen.2026@gmail.com"
              className="hidden md:flex items-center gap-1.5 hover:text-cyan-400 transition whitespace-nowrap"
            >
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <span>NamViet.NguoiVanChuyen.2026@gmail.com</span>
            </a>
            <span className="text-slate-600 hidden lg:inline">|</span>
            <div className="hidden lg:flex items-center gap-1.5 text-slate-400 whitespace-nowrap">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              <span>Kho Hà Nội & Kho TP.HCM</span>
            </div>
          </div>

          <div className="flex items-center gap-4 ml-auto">
            <div className="hidden sm:flex items-center gap-1.5 text-slate-400 whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>T2 - CN: 8h00 - 17h00</span>
            </div>
            <div className="flex items-center gap-1 bg-slate-800 px-2.5 py-0.5 rounded text-cyan-300 border border-slate-700 whitespace-nowrap">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="font-semibold">Chuẩn Xuất Khẩu RoHS / REACH</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
        {/* Clean Brand Logo (Only Logo + NAM VIỆT) */}
        <button
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 text-left group focus:outline-none shrink-0 cursor-pointer"
        >
          <img
            src="/assets/aistudio/Logo_7b0835a1.png"
            alt="Nam Việt Desiccant"
            className="h-10 sm:h-11 w-auto object-contain transition group-hover:scale-105"
          />
          <span className="text-lg sm:text-xl font-black tracking-tight text-slate-900 group-hover:text-blue-700 transition whitespace-nowrap">
            NAM VIỆT
          </span>
        </button>

        {/* Balanced Single-Row Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-1 text-sm font-semibold text-slate-700">
          <button
            onClick={() => handleNav('home')}
            className={`px-3 py-2 rounded-lg transition whitespace-nowrap shrink-0 cursor-pointer ${
              currentView === 'home'
                ? 'text-blue-700 bg-blue-50'
                : 'hover:text-blue-600 hover:bg-slate-50'
            }`}
          >
            Trang chủ
          </button>

          {/* Products Dropdown */}
          <div
            className="relative shrink-0"
            onMouseEnter={() => setProductDropdownOpen(true)}
            onMouseLeave={() => setProductDropdownOpen(false)}
          >
            <button
              onClick={() => handleNav('products')}
              className={`px-3 py-2 rounded-lg flex items-center gap-1 transition whitespace-nowrap cursor-pointer ${
                currentView === 'products' || currentView === 'product-detail'
                  ? 'text-blue-700 bg-blue-50'
                  : 'hover:text-blue-600 hover:bg-slate-50'
              }`}
            >
              <span>Sản phẩm</span>
              <ChevronDown className="w-4 h-4 opacity-70" />
            </button>

            {productDropdownOpen && (
              <div className="absolute top-full left-0 w-72 bg-white rounded-xl shadow-xl border border-slate-100 py-2 animate-in fade-in slide-in-from-top-2 duration-150 z-50">
                <div className="px-3 py-1.5 border-b border-slate-100 text-xs font-bold uppercase text-slate-400 tracking-wider">
                  Danh mục hạt hút ẩm
                </div>
                <button
                  onClick={() => handleNav('products', 'all')}
                  className="w-full text-left px-3.5 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50 flex items-center justify-between cursor-pointer"
                >
                  <span>Xem tất cả sản phẩm</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                {categories.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => handleNav('products', cat.id)}
                    className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 hover:text-blue-600 flex items-center justify-between cursor-pointer"
                  >
                    <span>{cat.name}</span>
                    {cat.productCount !== undefined && (
                      <span className="text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-full">
                        {cat.productCount}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => handleNav('pricing')}
            className={`px-3 py-2 rounded-lg transition whitespace-nowrap shrink-0 cursor-pointer ${
              currentView === 'pricing'
                ? 'text-blue-700 bg-blue-50'
                : 'hover:text-blue-600 hover:bg-slate-50'
            }`}
          >
            Bảng giá
          </button>

          <button
            onClick={() => handleNav('about')}
            className={`px-3 py-2 rounded-lg transition whitespace-nowrap shrink-0 cursor-pointer ${
              currentView === 'about'
                ? 'text-blue-700 bg-blue-50'
                : 'hover:text-blue-600 hover:bg-slate-50'
            }`}
          >
            Giới thiệu
          </button>

          <button
            onClick={() => handleNav('contact')}
            className={`px-3 py-2 rounded-lg transition whitespace-nowrap shrink-0 cursor-pointer ${
              currentView === 'contact'
                ? 'text-blue-700 bg-blue-50'
                : 'hover:text-blue-600 hover:bg-slate-50'
            }`}
          >
            Liên hệ
          </button>
        </nav>

        {/* Right Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Customer Account / Login */}
          {isCustomerLoggedIn ? (
            <button
              onClick={() => handleNav('account')}
              className={`relative flex items-center gap-1.5 px-2.5 py-2 text-xs font-bold rounded-lg border transition whitespace-nowrap shrink-0 cursor-pointer ${
                currentView === 'account'
                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                  : 'text-slate-700 bg-slate-50 hover:bg-slate-100 border-slate-200'
              }`}
              title="Đơn hàng, báo giá & thông báo của tôi"
            >
              <User className="w-4 h-4 text-blue-600" />
              <span className="hidden xl:inline max-w-[110px] truncate">{shortCustomerName}</span>
              {unreadNotificationsCount > 0 && (
                <span className="inline-flex items-center gap-0.5 bg-rose-600 text-white text-[10px] font-black px-1.5 py-0.2 rounded-full">
                  <Bell className="w-2.5 h-2.5" />
                  {unreadNotificationsCount}
                </span>
              )}
            </button>
          ) : (
            <button
              onClick={() => openAuthModal('Đăng nhập tài khoản khách hàng để mua hàng và theo dõi phản hồi báo giá.')}
              className="flex items-center gap-1.5 px-2.5 py-2 text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 transition whitespace-nowrap shrink-0 cursor-pointer"
              title="Đăng nhập hoặc đăng ký tài khoản khách hàng"
            >
              <User className="w-4 h-4 text-blue-600" />
              <span className="hidden sm:inline">Đăng nhập</span>
            </button>
          )}

          {/* Direct Purchase Shopping Cart Button */}
          <button
            onClick={() => setIsCartOpen(true)}
            className="relative flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs hover:shadow-sm transition whitespace-nowrap shrink-0 cursor-pointer"
            title="Giỏ hàng mua hàng trực tiếp"
          >
            <ShoppingCart className="w-4 h-4" />
            <span className="hidden sm:inline">Giỏ hàng</span>
            {cartCount > 0 ? (
              <span className="bg-amber-400 text-slate-900 text-[10px] font-black px-1.5 py-0.2 rounded-full shadow-xs">
                {cartCount}
              </span>
            ) : (
              <span className="text-blue-200 text-[10px]">(0)</span>
            )}
          </button>

          {/* Quote Cart Badge Button */}
          <button
            onClick={() => openQuoteDrawer(true)}
            className="relative flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg border border-slate-200 transition whitespace-nowrap shrink-0 cursor-pointer"
            title="Danh sách sản phẩm yêu cầu báo giá"
          >
            <FileSpreadsheet className="w-4 h-4 text-slate-600" />
            <span className="hidden md:inline">Giỏ báo giá</span>
            {quoteCount > 0 ? (
              <span className="bg-red-500 text-white text-[10px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center">
                {quoteCount}
              </span>
            ) : (
              <span className="text-slate-400 text-[10px]">(0)</span>
            )}
          </button>

          {/* Primary CTA */}
          <button
            onClick={() => handleNav('quotation')}
            className="hidden sm:flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-900 bg-amber-400 hover:bg-amber-500 rounded-lg shadow-xs transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Báo Giá Sỉ</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 focus:outline-none cursor-pointer"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-4 space-y-3 animate-in slide-in-from-top-4 duration-200 shadow-xl">
          <div className="space-y-1">
            <button
              onClick={() => handleNav('home')}
              className={`w-full text-left px-3 py-2 rounded-lg font-medium text-sm ${
                currentView === 'home' ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-700'
              }`}
            >
              Trang chủ
            </button>
            <button
              onClick={() => handleNav('products')}
              className={`w-full text-left px-3 py-2 rounded-lg font-medium text-sm ${
                currentView === 'products' ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-700'
              }`}
            >
              Sản phẩm
            </button>
            <button
              onClick={() => handleNav('pricing')}
              className={`w-full text-left px-3 py-2 rounded-lg font-medium text-sm ${
                currentView === 'pricing' ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-700'
              }`}
            >
              Bảng giá & Quy cách
            </button>
            <button
              onClick={() => handleNav('about')}
              className={`w-full text-left px-3 py-2 rounded-lg font-medium text-sm ${
                currentView === 'about' ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-700'
              }`}
            >
              Giới thiệu công ty
            </button>
            <button
              onClick={() => handleNav('contact')}
              className={`w-full text-left px-3 py-2 rounded-lg font-medium text-sm ${
                currentView === 'contact' ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-700'
              }`}
            >
              Liên hệ & Kho hàng
            </button>
            <button
              onClick={() => handleNav('account')}
              className={`w-full text-left px-3 py-2 rounded-lg font-medium text-sm flex items-center justify-between ${
                currentView === 'account' ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-700'
              }`}
            >
              <span>{isCustomerLoggedIn ? `Tài khoản (${shortCustomerName})` : 'Tài khoản & Tra cứu đơn'}</span>
              {unreadNotificationsCount > 0 && (
                <span className="bg-rose-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {unreadNotificationsCount} mới
                </span>
              )}
            </button>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setIsCartOpen(true);
                }}
                className="w-full py-2.5 px-3 rounded-lg font-bold text-xs bg-blue-600 text-white flex items-center justify-center gap-1.5"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Giỏ hàng ({cartCount})</span>
              </button>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  openQuoteDrawer(true);
                }}
                className="w-full py-2.5 px-3 rounded-lg font-bold text-xs bg-slate-100 text-slate-800 border border-slate-200 flex items-center justify-center gap-1.5"
              >
                <FileSpreadsheet className="w-4 h-4 text-slate-600" />
                <span>Báo giá ({quoteCount})</span>
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2 text-xs text-slate-600">
            <a href="tel:0963181111" className="flex items-center gap-2 text-blue-700 font-bold">
              <PhoneCall className="w-4 h-4" />
              <span>Hotline tư vấn: 0963.181.111</span>
            </a>
            <a href="mailto:NamViet.NguoiVanChuyen.2026@gmail.com" className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-slate-400" />
              <span>NamViet.NguoiVanChuyen.2026@gmail.com</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
};
