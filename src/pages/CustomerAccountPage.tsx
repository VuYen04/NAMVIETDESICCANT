import React, { useState, useEffect, useCallback } from 'react';
import {
  User,
  ShoppingBag,
  FileSpreadsheet,
  Bell,
  LogOut,
  CheckCircle2,
  Clock,
  Truck,
  QrCode,
  PhoneCall,
  Search,
  Save,
  X,
  Copy,
  Check,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import { useCustomerAuth } from '../context/CustomerAuthContext.tsx';
import { api } from '../services/api.ts';
import { CustomerOrder, QuotationRequest, PaymentQRResponse, OrderStatus, QuotationStatus } from '../types/index.ts';

interface CustomerAccountPageProps {
  onNavigate: (view: string, param?: string) => void;
}

export const CustomerAccountPage: React.FC<CustomerAccountPageProps> = ({ onNavigate }) => {
  const {
    customerToken,
    customerUser,
    isCustomerLoggedIn,
    openAuthModal,
    logoutCustomer,
    updateProfile,
    notifications,
    unreadNotificationsCount,
    refreshNotifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useCustomerAuth();

  const [activeTab, setActiveTab] = useState<'orders' | 'quotations' | 'notifications' | 'profile'>('orders');
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [quotations, setQuotations] = useState<QuotationRequest[]>([]);
  const [loading, setLoading] = useState(false);

  // Lookup states (works logged-in or logged-out)
  const [lookupType, setLookupType] = useState<'order' | 'quote'>('quote');
  const [lookupCode, setLookupCode] = useState('');
  const [lookupPhone, setLookupPhone] = useState('');
  const [lookupOrders, setLookupOrders] = useState<CustomerOrder[] | null>(null);
  const [lookupQuotes, setLookupQuotes] = useState<QuotationRequest[] | null>(null);
  const [lookupError, setLookupError] = useState('');

  // QR Modal state for unpaid bank transfer orders
  const [qrOrder, setQrOrder] = useState<CustomerOrder | null>(null);
  const [qrData, setQrData] = useState<PaymentQRResponse | null>(null);
  const [confirmingQr, setConfirmingQr] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    fullName: '',
    phoneNumber: '',
    companyName: '',
    taxCode: '',
    address: '',
  });
  const [profileMsg, setProfileMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const loadAccountData = useCallback(async () => {
    if (!customerToken) return;
    setLoading(true);
    try {
      const [myOrders, myQuotes] = await Promise.all([
        api.getMyOrders(customerToken),
        api.getMyQuotations(customerToken),
      ]);
      setOrders(myOrders);
      setQuotations(myQuotes);
      await refreshNotifications();
    } catch (err) {
      console.error('Error loading customer account data:', err);
    } finally {
      setLoading(false);
    }
  }, [customerToken, refreshNotifications]);

  useEffect(() => {
    if (isCustomerLoggedIn && customerUser) {
      setProfileForm({
        fullName: customerUser.fullName || '',
        phoneNumber: customerUser.phoneNumber || '',
        companyName: customerUser.companyName || '',
        taxCode: customerUser.taxCode || '',
        address: customerUser.address || '',
      });
      loadAccountData();
    }
  }, [isCustomerLoggedIn, customerUser, loadAccountData]);

  const formatVND = (num: number) => new Intl.NumberFormat('vi-VN').format(num) + ' đ';

  const orderStatusInfo: Record<OrderStatus, { label: string; badge: string }> = {
    cho_xac_nhan: { label: 'Chờ xác nhận', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
    da_xac_nhan: { label: 'Đã xác nhận', badge: 'bg-blue-50 text-blue-800 border-blue-200' },
    dang_giao_hang: { label: 'Đang giao hàng', badge: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
    da_giao_hang: { label: 'Giao thành công', badge: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
    da_huy: { label: 'Đã hủy', badge: 'bg-rose-50 text-rose-800 border-rose-200' },
  };

  const quoteStatusInfo: Record<QuotationStatus, { label: string; badge: string }> = {
    moi_tiep_nhan: { label: 'Mới tiếp nhận', badge: 'bg-blue-50 text-blue-800 border-blue-200' },
    dang_xu_ly: { label: 'Đang xử lý', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
    da_lien_he: { label: 'Đã liên hệ', badge: 'bg-purple-50 text-purple-800 border-purple-200' },
    da_gui_bao_gia: { label: 'Đã có báo giá', badge: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
    da_hoan_thanh: { label: 'Đã hoàn thành', badge: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
    da_huy: { label: 'Đã hủy', badge: 'bg-rose-50 text-rose-800 border-rose-200' },
  };

  const handleOpenQrModal = async (order: CustomerOrder) => {
    setQrOrder(order);
    setQrData(null);
    const res = await api.generatePaymentQR({ orderId: order.id });
    if (res.success && res.data) {
      setQrData(res.data);
    }
  };

  const handleConfirmQrPayment = async () => {
    if (!qrOrder) return;
    setConfirmingQr(true);
    try {
      const res = await api.confirmOrderPayment(qrOrder.id);
      if (res.success && res.data) {
        setOrders(prev => prev.map(o => (o.id === res.data!.id ? res.data! : o)));
        setQrOrder(null);
        setQrData(null);
        await refreshNotifications();
      }
    } finally {
      setConfirmingQr(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError('');
    setLookupOrders(null);
    setLookupQuotes(null);
    if (!lookupCode.trim() || !lookupPhone.trim()) {
      setLookupError('Vui lòng nhập đầy đủ Mã tra cứu và Số điện thoại.');
      return;
    }
    try {
      if (lookupType === 'order') {
        const list = await api.lookupOrder(lookupCode.trim(), lookupPhone.trim());
        setLookupOrders(list);
      } else {
        const list = await api.lookupQuotation(lookupCode.trim(), lookupPhone.trim());
        setLookupQuotes(list);
      }
    } catch (err: any) {
      setLookupError(err?.message || 'Không thể tra cứu dữ liệu lúc này. Vui lòng thử lại sau.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    const res = await updateProfile(profileForm);
    setProfileMsg({ ok: res.success, text: res.message || (res.success ? 'Đã lưu thông tin.' : 'Lỗi lưu thông tin.') });
  };

  if (!isCustomerLoggedIn) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-8">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm space-y-4">
          <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto border border-blue-100">
            <User className="w-8 h-8" />
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Tài Khoản Khách Hàng & Theo Dõi Đơn Hàng
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
            Đăng nhập để quản lý đơn hàng trực tiếp, nhận phản hồi báo giá từ bộ phận kinh doanh Nam Việt và thanh toán chuyển khoản VietQR nhanh chóng.
          </p>
          <div className="pt-2">
            <button
              onClick={() => openAuthModal('Đăng nhập hoặc tạo tài khoản khách hàng để xem đơn hàng và thông báo báo giá.')}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold rounded-xl shadow-md transition cursor-pointer"
            >
              Đăng Nhập / Đăng Ký Tài Khoản
            </button>
          </div>
        </div>

        {/* Public Quick Lookup */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Search className="w-4 h-4 text-blue-600" />
            <span>Tra Cứu Nhanh Không Cần Đăng Nhập</span>
          </h2>
          <form onSubmit={handleLookup} className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <select
              value={lookupType}
              onChange={e => setLookupType(e.target.value as 'order' | 'quote')}
              className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2.5 font-semibold text-slate-800"
            >
              <option value="quote">Tra cứu Báo giá (NV-...)</option>
              <option value="order">Tra cứu Đơn hàng (NV-DH-...)</option>
            </select>
            <input
              type="text"
              placeholder={lookupType === 'quote' ? 'Mã báo giá (VD: NV-202611-1001)' : 'Mã đơn (VD: NV-DH-202611-1001)'}
              value={lookupCode}
              onChange={e => setLookupCode(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2.5"
            />
            <input
              type="tel"
              placeholder="Số điện thoại đặt hàng"
              value={lookupPhone}
              onChange={e => setLookupPhone(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2.5"
            />
            <button
              type="submit"
              className="bg-slate-900 hover:bg-blue-700 text-white font-bold rounded-xl px-4 py-2.5 transition cursor-pointer"
            >
              Kiểm Tra Trạng Thái
            </button>
          </form>

          {lookupError && <p className="text-xs text-rose-600">{lookupError}</p>}

          {lookupQuotes && (
            <div className="space-y-3 pt-2">
              {lookupQuotes.length === 0 ? (
                <p className="text-xs text-slate-500">Không tìm thấy báo giá khớp với mã và số điện thoại đã nhập.</p>
              ) : (
                lookupQuotes.map(q => (
                  <div key={q.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-bold text-blue-700 text-sm">{q.requestCode}</span>
                      <span className={`px-2.5 py-0.5 rounded font-bold border ${quoteStatusInfo[q.status]?.badge}`}>
                        {quoteStatusInfo[q.status]?.label}
                      </span>
                    </div>
                    {q.quotedTotalAmount ? (
                      <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-900">
                        <span className="font-bold block">Giá báo từ Nam Việt: {formatVND(q.quotedTotalAmount)}</span>
                        {q.adminReplyNote && <p className="mt-1">{q.adminReplyNote}</p>}
                      </div>
                    ) : (
                      <p className="text-slate-600">Yêu cầu đang được {q.assignedStaffName || 'nhân viên kinh doanh'} xử lý.</p>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {lookupOrders && (
            <div className="space-y-3 pt-2">
              {lookupOrders.length === 0 ? (
                <p className="text-xs text-slate-500">Không tìm thấy đơn hàng khớp với mã và số điện thoại đã nhập.</p>
              ) : (
                lookupOrders.map(o => (
                  <div key={o.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-bold text-blue-700 text-sm">{o.orderCode}</span>
                      <span className={`px-2.5 py-0.5 rounded font-bold border ${orderStatusInfo[o.status]?.badge}`}>
                        {orderStatusInfo[o.status]?.label}
                      </span>
                    </div>
                    <p className="text-slate-700 font-semibold tabular-nums">
                      Tổng thanh toán: {formatVND(o.totalAmount)} • {o.isPaid ? 'Đã thanh toán' : 'Chưa thanh toán'}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      {/* Account Header */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-md">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black text-lg">
            {customerUser?.fullName?.charAt(0).toUpperCase() || 'K'}
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-white">{customerUser?.fullName}</h1>
            <p className="text-xs text-slate-300">
              {customerUser?.phoneNumber} • {customerUser?.email}
              {customerUser?.companyName ? ` • ${customerUser.companyName}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('products')}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition cursor-pointer"
          >
            Tiếp tục mua hàng
          </button>
          <button
            onClick={logoutCustomer}
            className="px-3.5 py-2 bg-slate-800 hover:bg-rose-900 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200 text-xs font-bold">
        <button
          onClick={() => setActiveTab('orders')}
          className={`px-4 py-2.5 rounded-xl flex items-center gap-2 whitespace-nowrap transition cursor-pointer ${
            activeTab === 'orders' ? 'bg-blue-600 text-white' : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Đơn hàng của tôi ({orders.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('quotations')}
          className={`px-4 py-2.5 rounded-xl flex items-center gap-2 whitespace-nowrap transition cursor-pointer ${
            activeTab === 'quotations' ? 'bg-blue-600 text-white' : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Yêu cầu báo giá ({quotations.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('notifications')}
          className={`px-4 py-2.5 rounded-xl flex items-center gap-2 whitespace-nowrap transition cursor-pointer ${
            activeTab === 'notifications' ? 'bg-blue-600 text-white' : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Bell className="w-4 h-4" />
          <span>Thông báo ({unreadNotificationsCount > 0 ? `${unreadNotificationsCount} mới` : notifications.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('profile')}
          className={`px-4 py-2.5 rounded-xl flex items-center gap-2 whitespace-nowrap transition cursor-pointer ${
            activeTab === 'profile' ? 'bg-blue-600 text-white' : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <User className="w-4 h-4" />
          <span>Thông tin tài khoản</span>
        </button>
      </div>

      {/* TAB: ORDERS */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-500">Đang tải danh sách đơn hàng...</div>
          ) : orders.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 space-y-3">
              <ShoppingBag className="w-10 h-10 text-slate-400 mx-auto" />
              <h3 className="text-sm font-bold text-slate-900">Quý khách chưa có đơn hàng nào</h3>
              <button
                onClick={() => onNavigate('products')}
                className="px-5 py-2.5 bg-blue-600 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Khám phá sản phẩm ngay
              </button>
            </div>
          ) : (
            orders.map(order => (
              <div key={order.id} className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-black text-blue-700 text-sm">{order.orderCode}</span>
                      <span className={`px-2.5 py-0.5 rounded text-[11px] font-bold border ${orderStatusInfo[order.status]?.badge}`}>
                        {orderStatusInfo[order.status]?.label}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded text-[11px] font-bold border ${
                          order.isPaid
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : order.paymentMethod === 'bank_transfer'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {order.isPaid
                          ? 'Đã thanh toán'
                          : order.paymentMethod === 'bank_transfer'
                          ? 'Chờ quét QR chuyển khoản'
                          : 'Thanh toán khi nhận hàng'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Đặt lúc: {new Date(order.createdAt).toLocaleString('vi-VN')} • Giao tới: {order.address}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-[11px] text-slate-500 block">Tổng thanh toán</span>
                    <span className="text-base font-black text-blue-700 tabular-nums">{formatVND(order.totalAmount)}</span>
                  </div>
                </div>

                {/* Items */}
                <div className="divide-y divide-slate-100">
                  {order.items.map(it => (
                    <div key={it.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-3 min-w-0">
                        <img src={it.imageUrl} alt={it.productName} className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 truncate">{it.productName}</div>
                          <div className="text-[11px] text-slate-500">
                            {it.packagingType} • SL: {it.quantity} {it.unit} x {formatVND(it.price)}
                          </div>
                        </div>
                      </div>
                      <div className="font-bold text-slate-900 tabular-nums shrink-0">{formatVND(it.lineTotal)}</div>
                    </div>
                  ))}
                </div>

                {/* Action for Unpaid QR orders */}
                {order.paymentMethod === 'bank_transfer' && !order.isPaid && order.status !== 'da_huy' && (
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-amber-800 font-medium flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-amber-600" />
                      <span>Đơn hàng đang chờ quý khách hoàn tất chuyển khoản VietQR.</span>
                    </span>
                    <button
                      onClick={() => handleOpenQrModal(order)}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <QrCode className="w-4 h-4" />
                      <span>Quét Mã QR Thanh Toán Ngay</span>
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: QUOTATIONS */}
      {activeTab === 'quotations' && (
        <div className="space-y-4">
          {quotations.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 space-y-3">
              <FileSpreadsheet className="w-10 h-10 text-slate-400 mx-auto" />
              <h3 className="text-sm font-bold text-slate-900">Chưa có yêu cầu báo giá nào gắn với tài khoản này</h3>
              <button
                onClick={() => onNavigate('quotation')}
                className="px-5 py-2.5 bg-blue-600 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Tạo Yêu Cầu Báo Giá Mới
              </button>
            </div>
          ) : (
            quotations.map(q => (
              <div key={q.id} className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-black text-blue-700 text-sm">{q.requestCode}</span>
                      {q.isUrgent && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-200 inline-flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          BÁO GIÁ GẤP
                        </span>
                      )}
                      <span className={`px-2.5 py-0.5 rounded text-[11px] font-bold border ${quoteStatusInfo[q.status]?.badge}`}>
                        {quoteStatusInfo[q.status]?.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Gửi lúc: {new Date(q.createdAt).toLocaleString('vi-VN')} • Mục đích: {q.intendedUse}
                    </p>
                  </div>

                  {q.assignedStaffPhone && (
                    <div className="text-xs bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 flex items-center gap-2">
                      <PhoneCall className="w-3.5 h-3.5 text-blue-600" />
                      <div>
                        <span className="text-slate-500 block text-[10px]">Nhân viên tiếp nhận:</span>
                        <a href={`tel:${q.assignedStaffPhone}`} className="font-bold text-blue-700 hover:underline">
                          {q.assignedStaffName} ({q.assignedStaffPhone})
                        </a>
                      </div>
                    </div>
                  )}
                </div>

                <div className="text-xs text-slate-700 space-y-1">
                  {q.items.map(it => (
                    <div key={it.id} className="flex justify-between py-1 border-b border-slate-50">
                      <span className="font-medium">[{it.productCode}] {it.productName} ({it.packagingType})</span>
                      <span className="font-bold text-slate-900 tabular-nums">{it.quantity} {it.unit}</span>
                    </div>
                  ))}
                </div>

                {/* Admin Reply Quote Card */}
                {(q.quotedTotalAmount || q.adminReplyNote) && (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1.5 text-xs">
                    <div className="font-extrabold text-emerald-900 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Phản hồi báo giá từ Nam Việt Desiccant</span>
                    </div>
                    {q.quotedTotalAmount && (
                      <p className="text-sm font-black text-emerald-800 tabular-nums">
                        Tổng giá báo: {formatVND(q.quotedTotalAmount)}
                      </p>
                    )}
                    {q.adminReplyNote && (
                      <p className="text-emerald-900 leading-relaxed">{q.adminReplyNote}</p>
                    )}
                    {q.quotedAt && (
                      <p className="text-[11px] text-emerald-700">
                        Cập nhật báo giá lúc: {new Date(q.quotedAt).toLocaleString('vi-VN')}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: NOTIFICATIONS */}
      {activeTab === 'notifications' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-sm font-extrabold text-slate-900">Thông Báo Hệ Thống & Phản Hồi Báo Giá</h2>
            {unreadNotificationsCount > 0 && (
              <button
                onClick={markAllNotificationsRead}
                className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
              >
                Đánh dấu tất cả đã đọc
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              Chưa có thông báo mới nào cho tài khoản của quý khách.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {notifications.map(n => (
                <div
                  key={n.id}
                  onClick={() => !n.isRead && markNotificationRead(n.id)}
                  className={`py-3.5 px-3 rounded-xl transition cursor-pointer ${
                    n.isRead ? 'bg-white' : 'bg-blue-50/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{n.title}</span>
                        {!n.isRead && (
                          <span className="text-[10px] font-extrabold text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded">Mới</span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{n.message}</p>
                    </div>
                    <span className="text-[11px] text-slate-400 whitespace-nowrap">
                      {new Date(n.createdAt).toLocaleString('vi-VN')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: PROFILE */}
      {activeTab === 'profile' && (
        <div className="max-w-xl bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-xs">
          <h2 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-3">
            Thông Tin Giao Hàng Mặc Định
          </h2>
          {profileMsg && (
            <div className={`p-3 rounded-xl border ${profileMsg.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>
              {profileMsg.text}
            </div>
          )}
          <form onSubmit={handleSaveProfile} className="space-y-3">
            <div>
              <label className="block font-bold text-slate-800 mb-1">Họ và tên:</label>
              <input
                type="text"
                required
                value={profileForm.fullName}
                onChange={e => setProfileForm({ ...profileForm, fullName: e.target.value })}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1">Số điện thoại:</label>
              <input
                type="tel"
                required
                value={profileForm.phoneNumber}
                onChange={e => setProfileForm({ ...profileForm, phoneNumber: e.target.value })}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-800 mb-1">Công ty / Nhà máy:</label>
                <input
                  type="text"
                  value={profileForm.companyName}
                  onChange={e => setProfileForm({ ...profileForm, companyName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-800 mb-1">Mã số thuế:</label>
                <input
                  type="text"
                  value={profileForm.taxCode}
                  onChange={e => setProfileForm({ ...profileForm, taxCode: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                />
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1">Địa chỉ nhận hàng mặc định:</label>
              <input
                type="text"
                value={profileForm.address}
                onChange={e => setProfileForm({ ...profileForm, address: e.target.value })}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Lưu Thông Tin</span>
            </button>
          </form>
        </div>
      )}

      {/* QR PAYMENT MODAL FOR UNPAID ORDERS */}
      {qrOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">Quét Mã QR Chuyển Khoản Công Ty</h3>
                <p className="text-xs text-slate-500">Đơn hàng: <strong className="text-blue-700">{qrOrder.orderCode}</strong></p>
              </div>
              <button onClick={() => setQrOrder(null)} className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {qrData ? (
              <div className="space-y-4 text-center">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl inline-block mx-auto">
                  <img
                    src={qrData.qrDataUrl}
                    alt={`Mã QR thanh toán ${qrData.orderCode}`}
                    className="w-56 h-56 mx-auto rounded-lg"
                  />
                </div>
                <div className="text-left p-3.5 bg-blue-50 border border-blue-200 rounded-xl text-xs space-y-1">
                  <p><strong>Ngân hàng:</strong> {qrData.bankName}</p>
                  <p><strong>Số tài khoản:</strong> <span className="font-mono font-bold text-blue-800">{qrData.accountNo}</span></p>
                  <p><strong>Chủ tài khoản:</strong> {qrData.accountName}</p>
                  <p><strong>Số tiền:</strong> <span className="font-black text-rose-700 tabular-nums">{formatVND(qrData.amount)}</span></p>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span><strong>Nội dung CK:</strong> <code className="font-bold text-emerald-700">{qrData.transferContent}</code></span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(qrData.transferContent);
                        setCopiedCode(true);
                        setTimeout(() => setCopiedCode(false), 1800);
                      }}
                      className="px-2 py-1 bg-white border border-blue-200 rounded text-[11px] font-bold text-blue-700 flex items-center gap-1 cursor-pointer"
                    >
                      {copiedCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedCode ? 'Đã chép' : 'Chép'}</span>
                    </button>
                  </div>
                </div>

                <button
                  onClick={handleConfirmQrPayment}
                  disabled={confirmingQr}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow transition cursor-pointer disabled:opacity-50"
                >
                  {confirmingQr ? 'Đang xác nhận...' : 'Tôi Đã Chuyển Khoản - Xác Nhận Hoàn Tất'}
                </button>
              </div>
            ) : (
              <div className="py-10 text-center text-xs text-slate-500">Đang khởi tạo mã VietQR khớp số tiền...</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
