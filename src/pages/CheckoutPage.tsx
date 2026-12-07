import React, { useState, useEffect } from 'react';
import {
  ShoppingCart,
  CheckCircle2,
  Truck,
  ShieldCheck,
  CreditCard,
  Building2,
  Phone,
  MapPin,
  AlertCircle,
  ArrowLeft,
  QrCode,
  Copy,
  Check,
  Lock,
  UserCheck,
  Clock,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useCart } from '../context/CartContext.tsx';
import { useCustomerAuth } from '../context/CustomerAuthContext.tsx';
import { api } from '../services/api.ts';
import { CustomerOrder, PaymentMethod, PaymentQRResponse } from '../types/index.ts';

interface CheckoutPageProps {
  onNavigate: (view: string, param?: string) => void;
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({ onNavigate }) => {
  const { items, subtotal, shippingFee, totalAmount, clearCart } = useCart();
  const {
    customerUser,
    customerToken,
    isCustomerLoggedIn,
    openAuthModal,
    refreshNotifications,
  } = useCustomerAuth();

  const [formData, setFormData] = useState({
    customerName: '',
    phoneNumber: '',
    email: '',
    companyName: '',
    taxCode: '',
    address: '',
    notes: '',
    paymentMethod: 'cod' as PaymentMethod,
  });

  const [needInvoice, setNeedInvoice] = useState(false);
  const [loading, setLoading] = useState(false);
  const [confirmingPayment, setConfirmingPayment] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Step 2: QR Payment screen for bank_transfer before order is marked paid
  const [pendingQrOrder, setPendingQrOrder] = useState<CustomerOrder | null>(null);
  const [paymentQr, setPaymentQr] = useState<PaymentQRResponse | null>(null);

  // Step 3: Confirmed / Completed Order (COD, B2B Invoice, or Confirmed QR Paid)
  const [completedOrder, setCompletedOrder] = useState<CustomerOrder | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Auto-populate customer profile into checkout form once logged in
  useEffect(() => {
    if (customerUser) {
      setFormData(prev => ({
        ...prev,
        customerName: prev.customerName || customerUser.fullName || '',
        phoneNumber: prev.phoneNumber || customerUser.phoneNumber || '',
        email: prev.email || customerUser.email || '',
        companyName: prev.companyName || customerUser.companyName || '',
        taxCode: prev.taxCode || customerUser.taxCode || '',
        address: prev.address || customerUser.address || '',
      }));
      if (customerUser.taxCode || customerUser.companyName) {
        setNeedInvoice(true);
      }
    }
  }, [customerUser]);

  const formatVND = (num: number) => {
    return new Intl.NumberFormat('vi-VN').format(num) + ' đ';
  };

  const validatePhone = (phone: string) => {
    const cleanPhone = phone.replace(/[\s.-]/g, '');
    return /^(0|\+84)(3|5|7|8|9)[0-9]{8}$/.test(cleanPhone);
  };

  const handleCopyText = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isCustomerLoggedIn || !customerToken) {
      openAuthModal('Quý khách vui lòng đăng nhập tài khoản trước khi xác nhận đặt mua đơn hàng.');
      return;
    }

    if (!formData.customerName.trim()) {
      setError('Vui lòng nhập họ và tên người nhận.');
      return;
    }

    if (!validatePhone(formData.phoneNumber)) {
      setError('Số điện thoại không hợp lệ (Vui lòng nhập số di động 10 số, ví dụ: 0963181111).');
      return;
    }

    if (!formData.address.trim()) {
      setError('Vui lòng nhập địa chỉ nhận hàng chi tiết.');
      return;
    }

    if (items.length === 0) {
      setError('Giỏ hàng đang trống. Vui lòng thêm sản phẩm trước khi thanh toán.');
      return;
    }

    setLoading(true);

    try {
      const orderPayload = {
        customerName: formData.customerName.trim(),
        phoneNumber: formData.phoneNumber.trim(),
        email: formData.email.trim() || undefined,
        companyName: needInvoice ? formData.companyName.trim() : undefined,
        taxCode: needInvoice ? formData.taxCode.trim() : undefined,
        address: formData.address.trim(),
        notes: formData.notes.trim() || undefined,
        paymentMethod: formData.paymentMethod,
        items: items.map(item => ({
          productId: item.productId,
          productCode: item.productCode,
          productName: item.productName,
          imageUrl: item.imageUrl,
          packagingType: item.packagingType,
          price: item.price,
          quantity: item.quantity,
          unit: item.unit,
        })),
      };

      const res = await api.createOrder(orderPayload, customerToken);

      if (!res.success) {
        if (res.code === 'CUSTOMER_AUTH_REQUIRED') {
          openAuthModal('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.');
        } else {
          setError(res.message || 'Không thể tạo đơn hàng. Vui lòng thử lại.');
        }
        return;
      }

      if (res.data) {
        clearCart();

        if (res.data.paymentMethod === 'bank_transfer') {
          let qrPayload = res.paymentQR || null;
          if (!qrPayload) {
            const qrRes = await api.generatePaymentQR({ orderId: res.data.id });
            if (qrRes.success && qrRes.data) {
              qrPayload = qrRes.data;
            }
          }
          setPendingQrOrder(res.data);
          setPaymentQr(qrPayload);
          await refreshNotifications();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          // COD or Company Invoice: immediate Shopee-style confirmation screen
          setCompletedOrder(res.data);
          await refreshNotifications();
          window.scrollTo({ top: 0, behavior: 'smooth' });
          try {
            confetti({
              particleCount: 80,
              spread: 70,
              origin: { y: 0.6 },
            });
          } catch {}
        }
      }
    } catch (err: any) {
      setError(err?.message || 'Không thể gửi đơn hàng lúc này. Vui lòng thử lại hoặc liên hệ hotline 0963.181.111.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmQrPayment = async () => {
    if (!pendingQrOrder) return;
    setConfirmingPayment(true);
    setError(null);
    try {
      const res = await api.confirmOrderPayment(
        pendingQrOrder.id,
        'Khách hàng xác nhận đã hoàn tất quét mã QR chuyển khoản trên website'
      );
      if (res.success && res.data) {
        setCompletedOrder(res.data);
        setPendingQrOrder(null);
        setPaymentQr(null);
        await refreshNotifications();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        try {
          confetti({
            particleCount: 90,
            spread: 75,
            origin: { y: 0.6 },
          });
        } catch {}
      } else {
        setError(res.message || 'Không thể xác nhận thanh toán. Vui lòng thử lại.');
      }
    } catch (err: any) {
      setError(err?.message || 'Không thể xác nhận thanh toán lúc này. Vui lòng thử lại sau.');
    } finally {
      setConfirmingPayment(false);
    }
  };

  // STEP 2: BANK TRANSFER QR SCAN SCREEN (Shown BEFORE success confirmation)
  if (pendingQrOrder) {
    return (
      <div className="py-10 bg-slate-50 min-h-[80vh]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="bg-white rounded-3xl shadow-xl border border-slate-200 p-6 sm:p-10 space-y-6">
            <div className="text-center space-y-2 border-b border-slate-100 pb-6">
              <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto border border-blue-100">
                <QrCode className="w-7 h-7" />
              </div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
                Bước 2 / 2 • Chờ Quét Mã Chuyển Khoản
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                QUÉT MÃ QR CHUYỂN KHOẢN CÔNG TY
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
                Đơn hàng <strong className="font-mono text-blue-700">{pendingQrOrder.orderCode}</strong> đã được giữ hàng. Quý khách vui lòng mở ứng dụng ngân hàng để quét mã QR bên dưới (số tiền và nội dung đã được điền chính xác).
              </p>
            </div>

            {error && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              {/* QR Code Visual */}
              <div className="md:col-span-5 flex flex-col items-center justify-center p-5 bg-slate-50 rounded-2xl border border-slate-200">
                {paymentQr ? (
                  <>
                    <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
                      <img
                        src={paymentQr.qrDataUrl}
                        alt={`Mã QR thanh toán đơn hàng ${pendingQrOrder.orderCode}`}
                        className="w-52 h-52 object-contain"
                      />
                    </div>
                    <div className="mt-3 text-center">
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block">
                        Số tiền khớp đơn hàng
                      </span>
                      <span className="text-xl font-black text-rose-700 tabular-nums">
                        {formatVND(paymentQr.amount)}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="py-12 text-xs text-slate-500 text-center">
                    Đang tải mã VietQR...
                  </div>
                )}
              </div>

              {/* Bank Account Details */}
              <div className="md:col-span-7 space-y-3 text-xs">
                <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-2xl space-y-2.5">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-blue-200/60">
                    <span className="text-slate-600">Ngân hàng thụ hưởng:</span>
                    <strong className="text-slate-900 text-right">
                      {paymentQr?.bankName || 'Techcombank'}
                    </strong>
                  </div>

                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-blue-200/60">
                    <span className="text-slate-600">Chủ tài khoản:</span>
                    <strong className="text-slate-900 text-right">
                      {paymentQr?.accountName || 'CTY TNHH VT & TM NAM VIET'}
                    </strong>
                  </div>

                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-blue-200/60">
                    <span className="text-slate-600">Số tài khoản:</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-extrabold text-sm text-blue-800">
                        {paymentQr?.accountNo || '190368889999'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyText('stk', paymentQr?.accountNo || '190368889999')}
                        className="px-2 py-1 bg-white border border-blue-200 rounded text-[11px] font-bold text-blue-700 flex items-center gap-1 cursor-pointer"
                      >
                        {copiedKey === 'stk' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedKey === 'stk' ? 'Đã chép' : 'Chép'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-blue-200/60">
                    <span className="text-slate-600">Số tiền chuyển khoản:</span>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-sm text-rose-700 tabular-nums">
                        {formatVND(pendingQrOrder.totalAmount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyText('amount', String(pendingQrOrder.totalAmount))}
                        className="px-2 py-1 bg-white border border-blue-200 rounded text-[11px] font-bold text-blue-700 flex items-center gap-1 cursor-pointer"
                      >
                        {copiedKey === 'amount' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedKey === 'amount' ? 'Đã chép' : 'Chép'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600">Nội dung CK:</span>
                    <div className="flex items-center gap-2">
                      <code className="font-mono font-bold text-emerald-700 bg-white px-2 py-0.5 rounded border border-emerald-200">
                        {paymentQr?.transferContent || `${pendingQrOrder.orderCode} ${pendingQrOrder.phoneNumber}`}
                      </code>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(
                            'nd',
                            paymentQr?.transferContent || `${pendingQrOrder.orderCode} ${pendingQrOrder.phoneNumber}`
                          )
                        }
                        className="px-2 py-1 bg-white border border-blue-200 rounded text-[11px] font-bold text-blue-700 flex items-center gap-1 cursor-pointer"
                      >
                        {copiedKey === 'nd' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedKey === 'nd' ? 'Đã chép' : 'Chép'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 flex items-start gap-2">
                  <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    Sau khi chuyển khoản thành công trên ứng dụng ngân hàng, vui lòng bấm nút xác nhận bên dưới để hệ thống kích hoạt giao hàng.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleConfirmQrPayment}
                  disabled={confirmingPayment}
                  className="w-full py-3.5 px-5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-sm rounded-xl shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  <span>
                    {confirmingPayment
                      ? 'Đang xác nhận giao dịch...'
                      : 'Tôi Đã Chuyển Khoản - Xác Nhận Hoàn Tất'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('account')}
                  className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition cursor-pointer"
                >
                  Thanh toán sau trong mục Đơn Hàng Của Tôi
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // STEP 3: SUCCESS SCREEN (Shown after COD/Invoice order creation OR after QR payment confirmation)
  if (completedOrder) {
    return (
      <div className="py-12 bg-slate-50 min-h-[80vh]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="bg-white rounded-3xl shadow-xl border border-slate-200/80 p-8 sm:p-12 text-center">
            <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
              <CheckCircle2 className="w-12 h-12 stroke-[2.2]" />
            </div>

            <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 mb-2">
              {completedOrder.isPaid
                ? 'Đã Thanh Toán Chuyển Khoản & Đặt Hàng Thành Công'
                : 'Đặt Hàng Thành Công'}
            </p>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
              {completedOrder.paymentMethod === 'cod'
                ? 'ĐƠN HÀNG COD ĐÃ ĐƯỢC XÁC NHẬN!'
                : 'CẢM ƠN QUÝ KHÁCH ĐÃ ĐẶT MUA HÀNG!'}
            </h1>

            <p className="text-slate-600 text-sm max-w-lg mx-auto">
              {completedOrder.paymentMethod === 'cod'
                ? 'Đơn hàng thanh toán khi nhận hàng của quý khách đã được chuyển tới bộ phận kho vận Nam Việt. Quý khách được kiểm tra hàng trước khi thanh toán cho đơn vị vận chuyển.'
                : 'Thanh toán và đơn hàng của quý khách đã được ghi nhận vào hệ thống kho vận Nam Việt. Nhân viên giao vận sẽ tiến hành đóng gói và giao trong 24 - 48h.'}
            </p>

            {/* Order Code Box */}
            <div className="mt-6 p-4 bg-slate-50 border border-slate-200 rounded-2xl max-w-md mx-auto">
              <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Mã Đơn Hàng Của Bạn</p>
              <p className="text-2xl font-black text-blue-700 tracking-wide font-mono mt-1">
                {completedOrder.orderCode}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Ngày đặt: {new Date(completedOrder.createdAt).toLocaleString('vi-VN')}
              </p>
            </div>

            {/* Delivery Info Summary */}
            <div className="mt-6 text-left max-w-lg mx-auto border-t border-slate-100 pt-5 text-xs text-slate-600 space-y-1.5">
              <p><strong>Người nhận:</strong> {completedOrder.customerName} - {completedOrder.phoneNumber}</p>
              <p><strong>Địa chỉ giao:</strong> {completedOrder.address}</p>
              <p>
                <strong>Phương thức:</strong>{' '}
                {completedOrder.paymentMethod === 'cod'
                  ? 'Thanh toán khi nhận hàng (COD)'
                  : completedOrder.paymentMethod === 'bank_transfer'
                  ? 'Chuyển khoản ngân hàng (VietQR - Đã xác nhận)'
                  : 'Hợp đồng & Hóa đơn doanh nghiệp'}
              </p>
              <p>
                <strong>Tổng thanh toán:</strong>{' '}
                <strong className="text-blue-700 text-sm tabular-nums">{formatVND(completedOrder.totalAmount)}</strong>{' '}
                (Đã gồm phí vận chuyển)
              </p>
            </div>

            {/* Action Buttons */}
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                onClick={() => onNavigate('account')}
                className="w-full sm:w-auto px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl shadow-md transition-all cursor-pointer"
              >
                Theo Dõi Đơn Hàng Của Tôi
              </button>
              <button
                onClick={() => onNavigate('products')}
                className="w-full sm:w-auto px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm rounded-xl transition-all cursor-pointer"
              >
                Tiếp tục mua hàng
              </button>
              <a
                href="tel:0963181111"
                className="w-full sm:w-auto px-5 py-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold text-sm rounded-xl transition-all flex items-center justify-center space-x-2"
              >
                <Phone className="w-4 h-4 text-emerald-600" />
                <span>0963.181.111</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // CUSTOMER LOGIN GATE SCREEN
  if (!isCustomerLoggedIn) {
    return (
      <div className="py-16 bg-slate-50 min-h-[65vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200 shadow-lg text-center space-y-5">
          <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto border border-blue-100">
            <Lock className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-extrabold text-slate-900">
              Đăng Nhập Để Mua Hàng
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Quý khách cần đăng nhập tài khoản khách hàng để xác nhận đặt mua đơn hàng, theo dõi trạng thái vận chuyển và quét mã thanh toán VietQR.
            </p>
          </div>
          <div className="space-y-2.5 pt-2">
            <button
              onClick={() =>
                openAuthModal('Vui lòng đăng nhập tài khoản khách hàng để hoàn tất đặt mua đơn hàng.')
              }
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition cursor-pointer"
            >
              Đăng Nhập / Đăng Ký Tài Khoản
            </button>
            <button
              onClick={() => onNavigate('products')}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition cursor-pointer"
            >
              Quay lại danh mục sản phẩm
            </button>
          </div>
        </div>
      </div>
    );
  }

  // EMPTY CART SCREEN
  if (items.length === 0) {
    return (
      <div className="py-16 bg-slate-50 min-h-[60vh] flex items-center justify-center">
        <div className="max-w-md mx-auto text-center px-4">
          <div className="w-20 h-20 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShoppingCart className="w-10 h-10 stroke-[1.5]" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Giỏ hàng của bạn đang trống</h2>
          <p className="text-slate-500 text-xs mt-1">
            Bạn chưa chọn sản phẩm nào để tiến hành thanh toán mua ngay.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-2 justify-center">
            <button
              onClick={() => onNavigate('products')}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer"
            >
              Chọn sản phẩm mua ngay
            </button>
            <button
              onClick={() => onNavigate('quotation')}
              className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-all cursor-pointer"
            >
              Yêu cầu báo giá sỉ
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-10 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Navigation Breadcrumb */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <button
            onClick={() => onNavigate('products')}
            className="inline-flex items-center space-x-2 text-xs font-semibold text-slate-600 hover:text-blue-600 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Tiếp tục mua hàng</span>
          </button>
          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
              <UserCheck className="w-3.5 h-3.5" />
              <span>Tài khoản: {customerUser?.fullName}</span>
            </span>
            <span className="text-slate-500 hidden sm:inline">
              Bước 1 / 2: Thông tin giao hàng & Hình thức thanh toán
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* LEFT: Customer & Delivery Details Form (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            <form onSubmit={handleSubmitOrder} className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200 space-y-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900 flex items-center space-x-2.5">
                  <MapPin className="w-5 h-5 text-blue-600" />
                  <span>Thông Tin Giao Hàng & Đặt Mua</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Vui lòng kiểm tra chính xác địa chỉ và số điện thoại để Nam Việt giao hàng trong 24 - 48h.
                </p>
              </div>

              {error && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start space-x-3 text-xs text-red-700">
                  <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                  <div>
                    <strong>Chưa thể đặt hàng:</strong> {error}
                  </div>
                </div>
              )}

              {/* Recipient info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Họ và tên người nhận <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.customerName}
                    onChange={e => setFormData({ ...formData, customerName: e.target.value })}
                    placeholder="Ví dụ: Nguyễn Văn A"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-hidden transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Số điện thoại liên hệ <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.phoneNumber}
                    onChange={e => setFormData({ ...formData, phoneNumber: e.target.value })}
                    placeholder="Ví dụ: 0963181111"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-hidden transition-all"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Email nhận thông báo đơn hàng
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    placeholder="email@example.com (Không bắt buộc)"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-hidden transition-all"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Địa chỉ nhận hàng chi tiết <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={formData.address}
                    onChange={e => setFormData({ ...formData, address: e.target.value })}
                    placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành phố..."
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-hidden transition-all resize-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Ghi chú giao hàng
                  </label>
                  <input
                    type="text"
                    value={formData.notes}
                    onChange={e => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Ví dụ: Giao trong giờ hành chính, gọi trước 15 phút..."
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-hidden transition-all"
                  />
                </div>
              </div>

              {/* VAT Invoice Checkbox & Inputs */}
              <div className="pt-2 border-t border-slate-100">
                <label className="flex items-center space-x-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={needInvoice}
                    onChange={e => setNeedInvoice(e.target.checked)}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
                  />
                  <span className="text-xs font-bold text-slate-800 flex items-center space-x-1">
                    <Building2 className="w-4 h-4 text-blue-600" />
                    <span>Yêu cầu xuất hóa đơn điện tử VAT (Doanh nghiệp)</span>
                  </span>
                </label>

                {needInvoice && (
                  <div className="mt-3 p-4 bg-slate-50 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 animate-in fade-in duration-150">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Tên công ty / Doanh nghiệp <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.companyName}
                        onChange={e => setFormData({ ...formData, companyName: e.target.value })}
                        placeholder="Công ty TNHH..."
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Mã số thuế <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.taxCode}
                        onChange={e => setFormData({ ...formData, taxCode: e.target.value })}
                        placeholder="Ví dụ: 3604070887"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Payment Methods Selection */}
              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center space-x-2">
                  <CreditCard className="w-4 h-4 text-blue-600" />
                  <span>Phương thức thanh toán</span>
                </h3>

                <div className="space-y-3">
                  {/* COD */}
                  <label
                    className={`block p-4 rounded-2xl border cursor-pointer transition-all ${
                      formData.paymentMethod === 'cod'
                        ? 'border-blue-600 bg-blue-50/50 shadow-xs ring-1 ring-blue-500'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="cod"
                        checked={formData.paymentMethod === 'cod'}
                        onChange={() => setFormData({ ...formData, paymentMethod: 'cod' })}
                        className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                      />
                      <div className="flex-1">
                        <span className="text-xs font-bold text-slate-900 block">
                          Thanh toán khi nhận hàng (COD)
                        </span>
                        <span className="text-[11px] text-slate-500">
                          Đặt hàng hoàn tất ngay như Shopee. Quý khách kiểm tra đúng quy cách hàng hóa trước khi thanh toán tiền mặt cho đơn vị giao vận.
                        </span>
                      </div>
                    </div>
                  </label>

                  {/* Bank Transfer */}
                  <label
                    className={`block p-4 rounded-2xl border cursor-pointer transition-all ${
                      formData.paymentMethod === 'bank_transfer'
                        ? 'border-blue-600 bg-blue-50/50 shadow-xs ring-1 ring-blue-500'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="bank_transfer"
                        checked={formData.paymentMethod === 'bank_transfer'}
                        onChange={() => setFormData({ ...formData, paymentMethod: 'bank_transfer' })}
                        className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                      />
                      <div className="flex-1">
                        <span className="text-xs font-bold text-slate-900 block">
                          Chuyển khoản ngân hàng (Hiển thị mã VietQR công ty)
                        </span>
                        <span className="text-[11px] text-slate-500">
                          Hệ thống tải ngay mã QR khớp đúng tổng tiền đơn hàng để quý khách quét chuyển khoản trực tiếp vào tài khoản công ty Nam Việt.
                        </span>
                      </div>
                    </div>
                  </label>

                  {/* Company Invoice */}
                  <label
                    className={`block p-4 rounded-2xl border cursor-pointer transition-all ${
                      formData.paymentMethod === 'company_invoice'
                        ? 'border-blue-600 bg-blue-50/50 shadow-xs ring-1 ring-blue-500'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="company_invoice"
                        checked={formData.paymentMethod === 'company_invoice'}
                        onChange={() => setFormData({ ...formData, paymentMethod: 'company_invoice' })}
                        className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                      />
                      <div className="flex-1">
                        <span className="text-xs font-bold text-slate-900 block">
                          Hợp đồng doanh nghiệp & Công nợ (B2B)
                        </span>
                        <span className="text-[11px] text-slate-500">
                          Dành cho đối tác nhà máy, xí nghiệp mua định kỳ theo hợp đồng cung ứng vật tư.
                        </span>
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              {/* Submit CTA */}
              <div className="pt-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 px-6 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 text-white font-extrabold text-base rounded-2xl shadow-xl hover:shadow-blue-500/25 transition-all transform active:scale-[0.99] flex items-center justify-center space-x-2 cursor-pointer tabular-nums"
                >
                  {loading ? (
                    <span>Đang tạo đơn hàng...</span>
                  ) : formData.paymentMethod === 'bank_transfer' ? (
                    <>
                      <QrCode className="w-5 h-5" />
                      <span>TẠO ĐƠN & TẢI MÃ QR THANH TOÁN ({formatVND(totalAmount)})</span>
                    </>
                  ) : (
                    <>
                      <span>XÁC NHẬN ĐẶT MUA NGAY</span>
                      <span>({formatVND(totalAmount)})</span>
                    </>
                  )}
                </button>
                <p className="text-center text-[11px] text-slate-400 mt-2">
                  Bằng việc bấm xác nhận, bạn đồng ý với các chính sách mua hàng và bảo mật của Nam Việt.
                </p>
              </div>
            </form>
          </div>

          {/* RIGHT: Order Summary (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <h3 className="font-bold text-slate-900 text-sm flex items-center space-x-2">
                  <ShoppingCart className="w-4 h-4 text-blue-600" />
                  <span>Sản phẩm trong đơn ({items.length})</span>
                </h3>
                <span className="text-xs text-blue-600 font-semibold">
                  Mua trực tiếp
                </span>
              </div>

              {/* Items List */}
              <div className="divide-y divide-slate-100 max-h-[360px] overflow-y-auto my-2 pr-1">
                {items.map(item => (
                  <div key={item.id} className="py-3 flex space-x-3">
                    <img
                      src={item.imageUrl}
                      alt={item.productName}
                      className="w-14 h-14 rounded-xl object-cover border border-slate-100 shrink-0 bg-slate-50"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-800 line-clamp-1">
                        {item.productName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {item.packagingType} • SL: {item.quantity} {item.unit}
                      </p>
                      <p className="text-xs font-bold text-blue-700 mt-1 tabular-nums">
                        {formatVND(item.lineTotal)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Price Calculation */}
              <div className="pt-4 border-t border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Tạm tính tiền hàng:</span>
                  <span className="font-semibold text-slate-900 tabular-nums">{formatVND(subtotal)}</span>
                </div>

                <div className="flex justify-between text-slate-600">
                  <span className="flex items-center gap-1">
                    <Truck className="w-3.5 h-3.5 text-slate-400" />
                    <span>Phí giao hàng toàn quốc:</span>
                  </span>
                  <span className="font-semibold tabular-nums">
                    {shippingFee === 0 ? (
                      <span className="text-emerald-600 font-bold">Miễn phí giao hàng</span>
                    ) : (
                      formatVND(shippingFee)
                    )}
                  </span>
                </div>

                <div className="pt-2 border-t border-slate-100 flex justify-between items-baseline">
                  <span className="font-bold text-slate-900 text-sm">Tổng cộng thanh toán:</span>
                  <span className="text-xl font-extrabold text-blue-700 tabular-nums">{formatVND(totalAmount)}</span>
                </div>
              </div>

              {/* Trust Information Box */}
              <div className="mt-5 p-3.5 bg-slate-50 rounded-2xl border border-slate-200 text-[11px] text-slate-600 space-y-1.5">
                <p className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Cam kết chất lượng Nam Việt Desiccant:</span>
                </p>
                <ul className="list-disc list-inside space-y-0.5 text-slate-500 pl-1">
                  <li>Sản phẩm đạt chuẩn RoHS, REACH, không độc tố DMF.</li>
                  <li>Được kiểm tra hàng trước khi thanh toán.</li>
                  <li>Bao bì hút ẩm tiêu chuẩn, ép biên chắc chắn.</li>
                  <li>Xuất hóa đơn VAT đầy đủ theo thông tin doanh nghiệp.</li>
                </ul>
              </div>
            </div>

            {/* Need quotation support alternative */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-blue-950">Cần mua số lượng container / sỉ?</p>
                <p className="text-[11px] text-blue-700">Liên hệ báo giá để nhận chiết khấu tốt hơn.</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('quotation')}
                className="px-3.5 py-2 bg-white hover:bg-blue-100 text-blue-700 font-bold text-xs rounded-xl border border-blue-300 transition-colors cursor-pointer shrink-0"
              >
                Nhận báo giá sỉ
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
