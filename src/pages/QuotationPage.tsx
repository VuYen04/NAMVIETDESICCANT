import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  PhoneCall,
  ShieldCheck,
  Send,
  Upload,
  Package,
  AlertTriangle,
  UserCheck,
  MessageCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Product, SalesStaff } from '../types/index.ts';
import { useQuote } from '../context/QuoteContext.tsx';
import { useCustomerAuth } from '../context/CustomerAuthContext.tsx';
import { api } from '../services/api.ts';

interface QuotationPageProps {
  products: Product[];
  onNavigate: (view: string, param?: string) => void;
}

export const QuotationPage: React.FC<QuotationPageProps> = ({ products, onNavigate }) => {
  const { items, addItem, removeItem, updateQuantity, updateUnit, clearCart } = useQuote();
  const { customerUser, refreshNotifications } = useCustomerAuth();

  // Sales Staff list from backend
  const [staffList, setStaffList] = useState<SalesStaff[]>([]);
  const [assignedStaffId, setAssignedStaffId] = useState<string>('');
  const [isUrgent, setIsUrgent] = useState<boolean>(false);

  // Form State
  const [customerName, setCustomerName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [intendedUse, setIntendedUse] = useState('May mặc & Da giày');
  const [technicalRequirements, setTechnicalRequirements] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [attachmentName, setAttachmentName] = useState('');

  // Validation & UI State
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [submittedDate, setSubmittedDate] = useState<string | null>(null);
  const [submittedUrgent, setSubmittedUrgent] = useState<boolean>(false);
  const [dispatchInfo, setDispatchInfo] = useState<{
    staffId?: string;
    staffName: string;
    staffPhone: string;
    zaloUrl: string;
    smsPreview: string;
    dispatchStatus: 'dispatched' | 'logged';
  } | null>(null);

  // Quick product add selector
  const [quickAddProductId, setQuickAddProductId] = useState<string>(products[0]?.id || '');

  useEffect(() => {
    api.getSalesStaff(false).then(list => {
      setStaffList(list);
      const def = list.find(s => s.isDefault) || list[0];
      if (def) setAssignedStaffId(def.id);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (customerUser) {
      setCustomerName(prev => prev || customerUser.fullName || '');
      setCompanyName(prev => prev || customerUser.companyName || '');
      setPhoneNumber(prev => prev || customerUser.phoneNumber || '');
      setEmail(prev => prev || customerUser.email || '');
      setAddress(prev => prev || customerUser.address || '');
    }
  }, [customerUser]);

  const handleAddQuickProduct = () => {
    const prod = products.find(p => p.id === quickAddProductId);
    if (prod) {
      addItem(prod, 100);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!customerName.trim()) {
      newErrors.customerName = 'Vui lòng nhập Họ và tên người liên hệ.';
    }

    const cleanPhone = phoneNumber.replace(/\D/g, '');
    const phoneRegex = /^(0[3|5|7|8|9])[0-9]{8}$/;
    if (!cleanPhone) {
      newErrors.phoneNumber = 'Vui lòng nhập số điện thoại liên hệ.';
    } else if (!phoneRegex.test(cleanPhone)) {
      newErrors.phoneNumber = 'Số điện thoại không hợp lệ (Phải là số ĐT Việt Nam 10 chữ số, ví dụ: 0912345678).';
    }

    if (!email.trim()) {
      newErrors.email = 'Vui lòng nhập địa chỉ email.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = 'Địa chỉ email không đúng định dạng (Ví dụ: name@company.vn).';
    }

    if (!address.trim()) {
      newErrors.address = 'Vui lòng cung cấp địa chỉ nhận hàng hoặc địa chỉ nhà máy.';
    }

    if (items.length === 0) {
      newErrors.items = 'Vui lòng chọn ít nhất 1 sản phẩm cần báo giá trong danh sách bên dưới.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) {
      window.scrollTo({ top: 200, behavior: 'smooth' });
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      const payload = {
        customerName: customerName.trim(),
        companyName: companyName.trim(),
        phoneNumber: phoneNumber.trim(),
        email: email.trim(),
        address: address.trim(),
        intendedUse,
        technicalRequirements: technicalRequirements.trim(),
        additionalNotes: additionalNotes.trim(),
        attachmentName: attachmentName || undefined,
        isUrgent,
        assignedStaffId: assignedStaffId || undefined,
        items: items.map(item => ({
          productId: item.productId,
          productCode: item.productCode,
          productName: item.productName,
          packagingType: item.packagingType,
          quantity: item.quantity,
          unit: item.unit,
        })),
      };

      const res = await api.submitQuotation(payload);

      if (res.success && res.data) {
        setSubmittedCode(res.data.requestCode);
        setSubmittedDate(new Date(res.data.createdAt).toLocaleString('vi-VN'));
        setSubmittedUrgent(!!res.data.isUrgent);
        setDispatchInfo(res.staffDispatchInfo || null);
        clearCart();
        refreshNotifications().catch(() => {});
        try {
          confetti({
            particleCount: 110,
            spread: 80,
            origin: { y: 0.5 },
          });
        } catch {}
        window.scrollTo({ top: 100, behavior: 'smooth' });
      } else {
        setErrors({ submit: res.message || 'Lỗi khi gửi yêu cầu báo giá.' });
      }
    } catch (err: any) {
      setErrors({ submit: err?.message || 'Không thể kết nối đến máy chủ. Vui lòng thử lại sau.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Confirmation Screen
  if (submittedCode) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200/80 shadow-xl text-center space-y-6 animate-in zoom-in-95 duration-200">
          <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
            <CheckCircle2 className="w-12 h-12" />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                Gửi Thành Công
              </span>
              {submittedUrgent && (
                <span className="text-xs font-extrabold uppercase tracking-wider text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-200 inline-flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Đơn Báo Giá Gấp
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              YÊU CẦU BÁO GIÁ ĐÃ ĐƯỢC TIẾP NHẬN!
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
              Yêu cầu của quý khách đã được chuyển đồng thời tới <strong>Trang Quản Trị Nam Việt</strong> và <strong>điều phối ngay tới số điện thoại nhân viên phụ trách</strong>.
            </p>
          </div>

          {/* Code Card */}
          <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 text-left max-w-lg mx-auto space-y-3 text-xs">
            <div className="flex justify-between items-center pb-2 border-b border-slate-200">
              <span className="text-slate-500">Mã Yêu Cầu Báo Giá:</span>
              <span className="font-mono font-extrabold text-blue-700 text-base">{submittedCode}</span>
            </div>
            <div className="flex justify-between items-center pb-2 border-b border-slate-200">
              <span className="text-slate-500">Thời Gian Tiếp Nhận:</span>
              <span className="text-slate-800 font-medium">{submittedDate}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Trạng Thái:</span>
              <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                {submittedUrgent ? 'Ưu tiên xử lý gấp' : 'Mới tiếp nhận (Chờ xử lý)'}
              </span>
            </div>
          </div>

          {/* Dispatched Staff Phone Info */}
          {dispatchInfo && (
            <div className="p-5 bg-blue-50 border border-blue-200 rounded-2xl text-left max-w-lg mx-auto space-y-3 text-xs">
              <div className="flex items-center gap-2 font-extrabold text-blue-950">
                <UserCheck className="w-4 h-4 text-blue-600" />
                <span>Nhân Viên Phụ Trách Đã Nhận Thông Báo Qua SĐT</span>
              </div>
              <div className="bg-white p-3.5 rounded-xl border border-blue-100 space-y-1">
                <p><strong>Nhân viên tiếp nhận:</strong> {dispatchInfo.staffName}</p>
                <p>
                  <strong>Số điện thoại trực tiếp:</strong>{' '}
                  <a href={`tel:${dispatchInfo.staffPhone}`} className="font-mono font-bold text-blue-700 hover:underline">
                    {dispatchInfo.staffPhone}
                  </a>
                </p>
                <p className="text-[11px] text-slate-500 pt-1">
                  Nội dung thông báo đã chuyển: <em>{dispatchInfo.smsPreview}</em>
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={`tel:${dispatchInfo.staffPhone}`}
                  className="py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center justify-center gap-1.5 transition"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>Gọi ngay {dispatchInfo.staffPhone}</span>
                </a>
                <a
                  href={dispatchInfo.zaloUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="py-2.5 px-3 bg-white hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold rounded-xl flex items-center justify-center gap-1.5 transition"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Nhắn Zalo nhân viên</span>
                </a>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
            <button
              onClick={() => onNavigate('account')}
              className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition shadow cursor-pointer"
            >
              Theo Dõi Phản Hồi Trong Tài Khoản
            </button>
            <button
              onClick={() => {
                setSubmittedCode(null);
                setDispatchInfo(null);
                setTechnicalRequirements('');
                setAdditionalNotes('');
              }}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow cursor-pointer"
            >
              Tạo Yêu Cầu Báo Giá Khác
            </button>
            <button
              onClick={() => onNavigate('products')}
              className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
            >
              Xem Sản Phẩm
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Page Header */}
      <div className="bg-gradient-to-r from-blue-900 via-slate-900 to-blue-950 rounded-2xl p-6 sm:p-10 text-white relative overflow-hidden shadow-lg">
        <div className="max-w-3xl relative z-10 space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-800/80 text-cyan-300 text-xs font-semibold">
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Hệ Thống Tiếp Nhận Báo Giá Doanh Nghiệp</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            YÊU CẦU BÁO GIÁ HẠT HÚT ẨM NAM VIỆT
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Chọn sản phẩm, bật chế độ báo giá gấp nếu cần xử lý ngay và chọn nhân viên kinh doanh phụ trách để nhận phản hồi trực tiếp qua điện thoại, Zalo và tài khoản website.
          </p>
        </div>
      </div>

      {errors.submit && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errors.submit}</span>
        </div>
      )}

      {/* Main Quotation Split View */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Side: Product Selection & Technical Info */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Package className="w-5 h-5 text-blue-600" />
                  <span>Danh Sách Sản Phẩm Cần Báo Giá ({items.length})</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Chọn quy cách, khối lượng và đơn vị tính cho từng mặt hàng
                </p>
              </div>

              {items.length > 0 && (
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs text-red-600 hover:underline font-semibold cursor-pointer"
                >
                  Xóa toàn bộ
                </button>
              )}
            </div>

            {errors.items && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errors.items}</span>
              </div>
            )}

            {/* Selected Items */}
            {items.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 space-y-3">
                <Package className="w-10 h-10 text-slate-400 mx-auto" />
                <h4 className="font-bold text-xs text-slate-700">Chưa có sản phẩm nào trong danh sách</h4>
                <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                  Quý khách vui lòng chọn thêm sản phẩm từ hộp chọn bên dưới hoặc quay lại trang danh mục.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {items.map(item => (
                  <div
                    key={item.productId}
                    className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={item.imageUrl}
                        alt={item.productName}
                        className="w-12 h-12 rounded-lg object-cover bg-white border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">
                          {item.productCode}
                        </span>
                        <h4 className="font-bold text-xs text-slate-900 truncate mt-0.5">
                          {item.productName}
                        </h4>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Quy cách: {item.packagingType}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
                      <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden bg-white">
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={e => updateQuantity(item.productId, Math.max(1, parseInt(e.target.value) || 1))}
                          className="w-16 text-center text-xs font-bold py-1.5 focus:outline-none"
                        />
                      </div>

                      <select
                        value={item.unit}
                        onChange={e => updateUnit(item.productId, e.target.value as any)}
                        className="bg-white border border-slate-300 rounded-lg py-1.5 px-2 text-xs font-medium text-slate-700 focus:outline-none"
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

                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        className="p-1.5 text-slate-400 hover:text-red-600 transition cursor-pointer"
                        title="Xóa dòng này"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Quick Add Product Dropdown */}
            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-2 items-center">
              <select
                value={quickAddProductId}
                onChange={e => setQuickAddProductId(e.target.value)}
                className="w-full sm:flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500"
              >
                {products.map(p => (
                  <option key={p.id} value={p.id}>
                    [{p.code}] {p.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleAddQuickProduct}
                className="w-full sm:w-auto px-4 py-2 bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm sản phẩm này</span>
              </button>
            </div>
          </div>

          {/* Intended Use & Tech Requirements */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-3">
              Mục Đích Sử Dụng & Yêu Cầu Kỹ Thuật Riêng
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Mục đích sử dụng chính:
                </label>
                <select
                  value={intendedUse}
                  onChange={e => setIntendedUse(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500"
                >
                  <option value="May mặc & Da giày">Dệt may & Da giày xuất khẩu</option>
                  <option value="Linh kiện điện tử & Bán dẫn">Linh kiện điện tử & Bán dẫn</option>
                  <option value="Nông sản & Thực phẩm khô">Nông sản, Cà phê & Thực phẩm</option>
                  <option value="Dược phẩm & Y tế">Dược phẩm & Thiết bị y tế</option>
                  <option value="Treo container đường biển">Treo container xuất khẩu đường biển</option>
                  <option value="Kính hộp & Cơ khí chính xác">Kính hộp & Khí nén công nghiệp</option>
                  <option value="Khác">Ứng dụng bảo quản khác</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Tiêu chuẩn / Chứng chỉ yêu cầu:
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: RoHS, REACH, DMF-Free, Mil-D..."
                  value={technicalRequirements}
                  onChange={e => setTechnicalRequirements(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Nội dung bổ sung / Tiến độ giao hàng yêu cầu:
                </label>
                <textarea
                  rows={2}
                  placeholder="Ví dụ: Cần giao trước ngày 20, chia làm 2 đợt..."
                  value={additionalNotes}
                  onChange={e => setAdditionalNotes(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Đính kèm file thông số / Bản vẽ quy cách (nếu có):
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="file"
                    id="quoteFile"
                    className="hidden"
                    onChange={e => {
                      if (e.target.files && e.target.files[0]) {
                        setAttachmentName(e.target.files[0].name);
                      }
                    }}
                  />
                  <label
                    htmlFor="quoteFile"
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer flex items-center gap-2 transition"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Chọn tệp đính kèm (PDF, DOCX, XLSX, JPG, PNG)</span>
                  </label>
                  {attachmentName && (
                    <span className="text-xs text-blue-700 font-mono font-medium truncate max-w-xs">
                      {attachmentName}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Staff Selector & Urgent Mode */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <PhoneCall className="w-4 h-4 text-blue-600" />
                  <span>Chọn Nhân Viên Báo Giá & Mức Độ Ưu Tiên</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Hệ thống gửi thông báo đồng thời lên Trang Quản Trị và SĐT nhân viên bạn chọn
                </p>
              </div>
            </div>

            {/* Urgent Toggle */}
            <label
              className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition ${
                isUrgent
                  ? 'bg-rose-50 border-rose-300 text-rose-900'
                  : 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-800'
              }`}
            >
              <input
                type="checkbox"
                checked={isUrgent}
                onChange={e => setIsUrgent(e.target.checked)}
                className="w-4 h-4 mt-0.5 text-rose-600 rounded border-slate-300"
              />
              <div className="flex-1 text-xs">
                <div className="font-extrabold flex items-center gap-1.5">
                  <AlertTriangle className={`w-4 h-4 ${isUrgent ? 'text-rose-600' : 'text-amber-600'}`} />
                  <span>Đơn cần BÁO GIÁ GẤP (Cảnh báo khẩn cấp cho Quản trị & Nhân viên)</span>
                </div>
                <p className="text-[11px] opacity-80 mt-0.5">
                  Đánh dấu ưu tiên xử lý ngay nếu bạn cần chốt giá gấp trong 15 phút hoặc kịp lịch đóng hàng.
                </p>
              </div>
            </label>

            {/* Staff Cards with Direct Phone Numbers */}
            {staffList.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {staffList.map(st => {
                  const selected = assignedStaffId === st.id;
                  return (
                    <label
                      key={st.id}
                      className={`p-3.5 rounded-xl border cursor-pointer transition flex items-start gap-3 text-xs ${
                        selected
                          ? 'bg-blue-50/70 border-blue-600 ring-1 ring-blue-500'
                          : 'bg-white border-slate-200 hover:border-blue-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="assignedStaffId"
                        checked={selected}
                        onChange={() => setAssignedStaffId(st.id)}
                        className="mt-1 w-4 h-4 text-blue-600"
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="font-extrabold text-slate-900">{st.fullName}</div>
                        <div className="text-[11px] text-slate-600">{st.roleTitle}</div>
                        <div className="text-[11px] text-slate-500">Khu vực: {st.region}</div>
                        <div className="pt-1 flex items-center gap-2 font-mono font-bold text-blue-700">
                          <PhoneCall className="w-3 h-3" />
                          <span>{st.phoneNumber}</span>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Customer Information & Submission */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-5">
            <h3 className="text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3">
              Thông Tin Doanh Nghiệp Nhận Báo Giá
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Họ và tên người liên hệ <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: Nguyễn Văn Minh"
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  className={`w-full bg-slate-50 border rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:bg-white transition ${
                    errors.customerName ? 'border-red-500' : 'border-slate-200 focus:border-blue-500'
                  }`}
                />
                {errors.customerName && (
                  <p className="text-[11px] text-red-500 mt-1">{errors.customerName}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Tên công ty / Tên nhà máy
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: Công ty May Xuất Khẩu Sông Hồng"
                  value={companyName}
                  onChange={e => setCompanyName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Số điện thoại liên hệ <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  placeholder="Ví dụ: 0912345678 (10 số)"
                  value={phoneNumber}
                  onChange={e => setPhoneNumber(e.target.value)}
                  className={`w-full bg-slate-50 border rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:bg-white transition ${
                    errors.phoneNumber ? 'border-red-500' : 'border-slate-200 focus:border-blue-500'
                  }`}
                />
                {errors.phoneNumber && (
                  <p className="text-[11px] text-red-500 mt-1">{errors.phoneNumber}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Địa chỉ email nhận bảng báo giá <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  placeholder="Ví dụ: purchasing@songhonggarment.vn"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className={`w-full bg-slate-50 border rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:bg-white transition ${
                    errors.email ? 'border-red-500' : 'border-slate-200 focus:border-blue-500'
                  }`}
                />
                {errors.email && (
                  <p className="text-[11px] text-red-500 mt-1">{errors.email}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Địa chỉ nhận hàng / Khu công nghiệp <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: Lô C3, KCN Quế Võ, Bắc Ninh"
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  className={`w-full bg-slate-50 border rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white transition ${
                    errors.address ? 'border-red-500' : 'border-slate-200 focus:border-blue-500'
                  }`}
                />
                {errors.address && (
                  <p className="text-[11px] text-red-500 mt-1">{errors.address}</p>
                )}
              </div>
            </div>

            <div className="pt-2 text-[11px] text-slate-500 leading-relaxed border-t border-slate-100 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Nam Việt cam kết bảo mật 100% thông tin doanh nghiệp và gửi thông báo phản hồi báo giá trực tiếp vào tài khoản/email của quý khách.
              </span>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full py-3.5 text-white rounded-xl font-extrabold text-xs sm:text-sm shadow-lg flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer ${
                isUrgent
                  ? 'bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-700 hover:to-amber-700 shadow-rose-500/25'
                  : 'bg-gradient-to-r from-blue-700 via-blue-600 to-cyan-600 hover:from-blue-800 hover:to-cyan-700 shadow-blue-500/25'
              }`}
            >
              {isSubmitting ? (
                <span>Đang xử lý & Chuyển thông báo...</span>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>{isUrgent ? 'GỬI YÊU CẦU BÁO GIÁ GẤP NGAY' : 'GỬI YÊU CẦU BÁO GIÁ NGAY'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
