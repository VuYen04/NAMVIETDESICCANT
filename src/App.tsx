import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { QuoteDrawer } from './components/QuoteDrawer.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { CustomerAuthModal } from './components/CustomerAuthModal.tsx';
import { FloatingContact } from './components/FloatingContact.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ProductsPage } from './pages/ProductsPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { PricingPage } from './pages/PricingPage.tsx';
import { QuotationPage } from './pages/QuotationPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { CustomerAccountPage } from './pages/CustomerAccountPage.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { WhyChooseUsPage } from './pages/WhyChooseUsPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { AdminDashboard } from './pages/AdminDashboard.tsx';
import { StaffPortalPage } from './pages/StaffPortalPage.tsx';
import { QuoteProvider } from './context/QuoteContext.tsx';
import { CartProvider } from './context/CartContext.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { CustomerAuthProvider, useCustomerAuth } from './context/CustomerAuthContext.tsx';
import { StaffAuthProvider, useStaffAuth } from './context/StaffAuthContext.tsx';
import { ShieldAlert } from 'lucide-react';
import { Product, Category, CompanyInfo, ProductPriceTier } from './types/index.ts';
import { api } from './services/api.ts';
import { DEFAULT_CATALOG } from './data/defaultCatalog.ts';

function resolveRouteFromLocation(): { view: string; param: string } {
  const hash = window.location.hash.replace(/^#/, '');
  if (hash) {
    const [view, param] = hash.split('/');
    if (view) return { view, param: param || '' };
  }
  const path = window.location.pathname.replace(/^\/+|\/+$/g, '');
  if (path === 'admin' || path === 'staff') {
    return { view: path, param: '' };
  }
  return { view: 'home', param: '' };
}

export function AppContent() {
  const [currentView, setCurrentView] = useState<string>(() => resolveRouteFromLocation().view);
  const [viewParam, setViewParam] = useState<string>(() => resolveRouteFromLocation().param);

  const { isAuthenticated } = useAuth();
  const { isStaffAuthenticated } = useStaffAuth();
  const { isCustomerLoggedIn } = useCustomerAuth();

  // Initial Data
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [prices, setPrices] = useState<ProductPriceTier[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Sync with browser URL hash / pathname
  useEffect(() => {
    const handleRouteSync = () => {
      const next = resolveRouteFromLocation();
      setCurrentView(next.view);
      setViewParam(next.param);
    };

    handleRouteSync();
    window.addEventListener('hashchange', handleRouteSync);
    window.addEventListener('popstate', handleRouteSync);
    return () => {
      window.removeEventListener('hashchange', handleRouteSync);
      window.removeEventListener('popstate', handleRouteSync);
    };
  }, []);

  const refreshCatalog = useCallback(async () => {
    try {
      const [prodData, catData, compData, priceData] = await Promise.all([
        api.getProducts({ limit: 100 }),
        api.getCategories(),
        api.getCompanyInfo(),
        api.getAllPrices(),
      ]);

      setProducts(prodData.products);
      setCategories(catData);
      setCompany(compData);
      setPrices(priceData);
    } catch (err) {
      console.error('Failed to fetch catalog data:', err);
      setProducts(DEFAULT_CATALOG.products);
      setCategories(DEFAULT_CATALOG.categories);
      setCompany(DEFAULT_CATALOG.company);
      setPrices(DEFAULT_CATALOG.prices);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch initial data from Backend APIs
  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  const handleNavigate = (view: string, param?: string) => {
    setCurrentView(view);
    setViewParam(param || '');
    if (window.location.pathname === '/admin' || window.location.pathname === '/staff') {
      window.history.replaceState(null, '', '/');
    }
    if (param) {
      window.location.hash = `${view}/${param}`;
    } else {
      window.location.hash = view === 'home' ? '' : view;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading || !company) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white p-4">
        <img
          src="/assets/aistudio/Logo_7b0835a1.png"
          alt="Nam Việt Desiccant"
          className="h-16 w-auto object-contain mb-4 animate-pulse bg-white/95 p-2 rounded-2xl shadow-xl"
        />
        <h2 className="text-base font-bold tracking-wide">NAM VIỆT DESICCANT</h2>
        <p className="text-xs text-slate-400 mt-1">Đang khởi tạo hệ thống dữ liệu...</p>
      </div>
    );
  }

  // ===========================================================================
  // WEB 2: TRANG QUẢN TRỊ (Tách biệt hoàn toàn khỏi Trang Khách Hàng & Nhân Viên)
  // ===========================================================================
  if (currentView === 'admin') {
    if (isCustomerLoggedIn) {
      return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200 shadow-xl text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <h1 className="text-lg font-extrabold text-slate-900">Không Có Quyền Truy Cập</h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Tài khoản Khách hàng chỉ được xem các trang dành cho Khách hàng và không thể vào Trang Quản Trị.
            </p>
            <button
              onClick={() => handleNavigate('home')}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition cursor-pointer"
            >
              ← Quay lại Trang Khách Hàng
            </button>
          </div>
        </div>
      );
    }

    if (isStaffAuthenticated) {
      return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200 shadow-xl text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <h1 className="text-lg font-extrabold text-slate-900">Trang Nhân Viên Không Thể Vào Quản Trị</h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Bạn đang đăng nhập bằng tài khoản Nhân viên Báo giá nên không được phép truy cập Trang Quản Trị.
            </p>
            <button
              onClick={() => handleNavigate('staff')}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition cursor-pointer"
            >
              ← Quay lại Trang Nhân Viên
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-slate-100 text-slate-800">
        <AdminDashboard
          onNavigateHome={() => handleNavigate('home')}
          onDataChanged={refreshCatalog}
        />
      </div>
    );
  }

  // ===========================================================================
  // WEB 3: TRANG NHÂN VIÊN BÁO GIÁ (Tách biệt hoàn toàn khỏi Trang Khách & Quản Trị)
  // ===========================================================================
  if (currentView === 'staff') {
    if (isCustomerLoggedIn) {
      return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200 shadow-xl text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <h1 className="text-lg font-extrabold text-slate-900">Không Có Quyền Truy Cập</h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Tài khoản Khách hàng chỉ được xem các trang dành cho Khách hàng và không thể vào Trang Nhân Viên.
            </p>
            <button
              onClick={() => handleNavigate('home')}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition cursor-pointer"
            >
              ← Quay lại Trang Khách Hàng
            </button>
          </div>
        </div>
      );
    }

    if (isAuthenticated) {
      return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200 shadow-xl text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <h1 className="text-lg font-extrabold text-slate-900">Trang Quản Trị Không Thể Vào Trang Nhân Viên</h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Bạn đang đăng nhập bằng tài khoản Quản trị viên và không được phép truy cập vào cổng làm việc riêng của Nhân viên.
            </p>
            <button
              onClick={() => handleNavigate('admin')}
              className="w-full py-3 bg-slate-900 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition cursor-pointer"
            >
              ← Quay lại Trang Quản Trị
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-slate-100 text-slate-800">
        <StaffPortalPage onNavigate={handleNavigate} />
      </div>
    );
  }

  // ===========================================================================
  // WEB 1: TRANG KHÁCH HÀNG (Không hiển thị bất kỳ tài khoản/cổng Quản trị hay Nhân viên nào)
  // ===========================================================================
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      {/* Top Navbar */}
      <Navbar
        currentView={currentView}
        onNavigate={handleNavigate}
        categories={categories}
      />

      {/* Main Content Area */}
      <main className="flex-1">
        {(currentView === 'home' || !['products', 'product-detail', 'pricing', 'quotation', 'checkout', 'account', 'about', 'why-us', 'contact'].includes(currentView)) && (
          <HomePage
            products={products}
            categories={categories}
            company={company}
            onNavigate={handleNavigate}
          />
        )}

        {currentView === 'products' && (
          <ProductsPage
            products={products}
            categories={categories}
            selectedCategoryId={viewParam || 'all'}
            onNavigate={handleNavigate}
          />
        )}

        {currentView === 'product-detail' && (
          <ProductDetailPage
            productId={viewParam || products[0]?.id}
            allProducts={products}
            onNavigate={handleNavigate}
          />
        )}

        {currentView === 'pricing' && (
          <PricingPage
            products={products}
            categories={categories}
            allPrices={prices}
            onNavigate={handleNavigate}
          />
        )}

        {currentView === 'quotation' && (
          <QuotationPage
            products={products}
            onNavigate={handleNavigate}
          />
        )}

        {currentView === 'checkout' && (
          <CheckoutPage
            onNavigate={handleNavigate}
          />
        )}

        {currentView === 'account' && (
          <CustomerAccountPage
            onNavigate={handleNavigate}
          />
        )}

        {currentView === 'about' && (
          <AboutPage
            company={company}
            onNavigate={handleNavigate}
          />
        )}

        {currentView === 'why-us' && (
          <WhyChooseUsPage
            company={company}
            onNavigate={handleNavigate}
          />
        )}

        {currentView === 'contact' && (
          <ContactPage
            company={company}
          />
        )}
      </main>

      {/* Footer */}
      <Footer
        company={company}
        categories={categories}
        onNavigate={handleNavigate}
      />

      {/* Shopping Cart Drawer (Mua Trực Tiếp) */}
      <CartDrawer onNavigate={handleNavigate} />

      {/* Quote Side Drawer */}
      <QuoteDrawer onNavigate={handleNavigate} />

      {/* Customer Login / Register Modal */}
      <CustomerAuthModal />

      {/* Floating Call & Zalo Quick Actions */}
      <FloatingContact
        hotline={company.hotline}
        zaloUrl={company.zaloUrl}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <StaffAuthProvider>
        <CustomerAuthProvider>
          <QuoteProvider>
            <CartProvider>
              <AppContent />
            </CartProvider>
          </QuoteProvider>
        </CustomerAuthProvider>
      </StaffAuthProvider>
    </AuthProvider>
  );
}
