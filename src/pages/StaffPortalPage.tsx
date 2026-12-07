import React, { useState, useEffect, useCallback } from 'react';
import {
  UserCheck,
  Lock,
  LogOut,
  RefreshCw,
  FileSpreadsheet,
  Bell,
  Search,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Send,
  X,
  Key,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import { useStaffAuth } from '../context/StaffAuthContext.tsx';
import { api } from '../services/api.ts';
import {
  QuotationRequest,
  QuotationStatus,
  NotificationItem,
} from '../types/index.ts';

interface StaffPortalPageProps {
  onNavigate: (view: string, param?: string) => void;
}

export const StaffPortalPage: React.FC<StaffPortalPageProps> = ({ onNavigate }) => {
  const {
    staffToken,
    staffUser,
    isStaffAuthenticated,
    loginStaff,
    logoutStaff,
  } = useStaffAuth();

  // Login State (Empty by default — never expose staff accounts or default password publicly)
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Staff Workspace Data (Strictly isolated to logged-in staff)
  const [quotations, setQuotations] = useState<QuotationRequest[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // Toast feedback
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast(prev => (prev?.text === text ? null : prev));
    }, 5000);
  }, []);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<QuotationStatus | 'all'>('all');
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [activeTab, setActiveTab] = useState<'quotations' | 'notifications'>('quotations');

  // Quotation Detail & Reply Modal
  const [selectedQuotation, setSelectedQuotation] = useState<QuotationRequest | null>(null);
  const [finalPriceDraft, setFinalPriceDraft] = useState('');
  const [replyNoteDraft, setReplyNoteDraft] = useState('');
  const [internalNoteDraft, setInternalNoteDraft] = useState('');
  const [replyStatusDraft, setReplyStatusDraft] = useState<QuotationStatus>('da_gui_bao_gia');
  const [sendingReply, setSendingReply] = useState(false);

  // Change Own Password Modal
  const [isPassModalOpen, setIsPassModalOpen] = useState(false);
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [passStatus, setPassStatus] = useState<{ success: boolean; text: string } | null>(null);
  const [savingPass, setSavingPass] = useState(false);

  const loadStaffWorkspace = useCallback(async () => {
    if (!staffToken) return;
    setLoadingData(true);
    try {
      const [quots, notifs] = await Promise.all([
        api.getStaffPortalQuotations(staffToken),
        api.getStaffPortalNotifications(staffToken),
      ]);
      setQuotations(quots);
      setNotifications(notifs);
    } catch (e: any) {
      showToast('error', 'Không thể tải dữ liệu báo giá: ' + e.message);
    } finally {
      setLoadingData(false);
    }
  }, [staffToken, showToast]);

  useEffect(() => {
    if (isStaffAuthenticated) {
      loadStaffWorkspace();
    }
  }, [isStaffAuthenticated, loadStaffWorkspace]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError('');
    const res = await loginStaff(identifier.trim(), password);
    if (!res.success) {
      setLoginError(res.message || 'Số điện thoại hoặc mật khẩu không đúng.');
    }
    setLoginLoading(false);
  };

  const openQuotationModal = (q: QuotationRequest) => {
    setSelectedQuotation(q);
    setFinalPriceDraft(q.quotedTotalAmount ? String(q.quotedTotalAmount) : '');
    setInternalNoteDraft(q.internalNotes || '');
    setReplyNoteDraft(
      q.adminReplyNote ||
        `Kính gửi Quý khách ${q.customerName}, ${staffUser?.fullName || 'Nhân viên kinh doanh'} (${staffUser?.phoneNumber || ''}) - Nam Việt xin gửi bảng báo giá chi tiết cho yêu cầu ${q.requestCode}. Hàng sẵn kho, giao trong 24 - 48h, đầy đủ CO/CQ và hóa đơn VAT.`
    );
    setReplyStatusDraft(q.status === 'moi_tiep_nhan' ? 'da_gui_bao_gia' : q.status);
  };

  const handleQuickStatusUpdate = async (quoteId: string, status: QuotationStatus) => {
    if (!staffToken) return;
    try {
      const updated = await api.updateStaffQuotationStatus(quoteId, status, undefined, staffToken);
      setQuotations(prev => prev.map(q => (q.id === quoteId ? updated : q)));
      setSelectedQuotation(updated);
      showToast('success', 'Đã cập nhật trạng thái báo giá thành công.');
    } catch (e: any) {
      showToast('error', 'Lỗi cập nhật trạng thái: ' + e.message);
    }
  };

  const handleSendReply = async (quoteId: string) => {
    if (!staffToken) return;
    if (!replyNoteDraft.trim() && !finalPriceDraft) {
      showToast('error', 'Vui lòng nhập nội dung báo giá hoặc tổng giá trị báo giá.');
      return;
    }
    setSendingReply(true);
    try {
      const numPrice = finalPriceDraft ? parseFloat(finalPriceDraft) : null;
      const res = await api.replyStaffQuotation(
        quoteId,
        {
          quotedTotalAmount: numPrice,
          adminReplyNote: replyNoteDraft.trim(),
          internalNotes: internalNoteDraft.trim() || undefined,
          status: replyStatusDraft,
        },
        staffToken
      );

      if (res.success && res.data) {
        setQuotations(prev => prev.map(q => (q.id === quoteId ? res.data! : q)));
        setSelectedQuotation(res.data);
        showToast(
          'success',
          `${res.message}${res.emailNote ? ` (${res.emailNote})` : ''}`
        );
        loadStaffWorkspace();
      } else {
        showToast('error', res.message || 'Không thể gửi phản hồi báo giá.');
      }
    } catch (e: any) {
      showToast('error', 'Lỗi gửi phản hồi: ' + e.message);
    } finally {
      setSendingReply(false);
    }
  };

  const handleMarkNotifRead = async (id: string) => {
    if (!staffToken) return;
    const ok = await api.markStaffNotificationRead(id, staffToken);
    if (ok) {
      setNotifications(prev => prev.map(n => (n.id === id ? { ...n, isRead: true } : n)));
    }
  };

  const handleMarkAllRead = async () => {
    if (!staffToken) return;
    const ok = await api.markAllStaffNotificationsRead(staffToken);
    if (ok) {
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      showToast('success', 'Đã đánh dấu đã đọc tất cả thông báo.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffToken) return;
    setSavingPass(true);
    setPassStatus(null);
    try {
      const res = await api.changeStaffPassword(staffToken, oldPass, newPass);
      setPassStatus({ success: res.success, text: res.message });
      if (res.success) {
        setOldPass('');
        setNewPass('');
      }
    } catch (e: any) {
      setPassStatus({ success: false, text: e?.message || 'Không thể đổi mật khẩu. Vui lòng thử lại sau.' });
    } finally {
      setSavingPass(false);
    }
  };

  const statusMap: Record<QuotationStatus, { label: string; color: string }> = {
    moi_tiep_nhan: { label: 'Mới tiếp nhận', color: 'bg-blue-100 text-blue-800 border-blue-300' },
    dang_xu_ly: { label: 'Đang xử lý', color: 'bg-amber-100 text-amber-800 border-amber-300' },
    da_lien_he: { label: 'Đã liên hệ', color: 'bg-purple-100 text-purple-800 border-purple-300' },
    da_gui_bao_gia: { label: 'Đã gửi báo giá', color: 'bg-cyan-100 text-cyan-800 border-cyan-300' },
    da_hoan_thanh: { label: 'Đã hoàn thành', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
    da_huy: { label: 'Đã hủy', color: 'bg-rose-100 text-rose-800 border-rose-300' },
  };

  const filteredQuotations = quotations
    .filter(q => {
      if (urgentOnly && !q.isUrgent) return false;
      if (statusFilter !== 'all' && q.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const s = searchQuery.toLowerCase().trim();
        return (
          q.requestCode.toLowerCase().includes(s) ||
          q.customerName.toLowerCase().includes(s) ||
          q.companyName.toLowerCase().includes(s) ||
          q.phoneNumber.includes(s) ||
          q.email.toLowerCase().includes(s)
        );
      }
      return true;
    })
    .sort((a, b) => {
      const aUrgent = a.isUrgent && a.status !== 'da_hoan_thanh' && a.status !== 'da_huy' ? 1 : 0;
      const bUrgent = b.isUrgent && b.status !== 'da_hoan_thanh' && b.status !== 'da_huy' ? 1 : 0;
      if (aUrgent !== bUrgent) return bUrgent - aUrgent;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const activeUrgentQuotes = quotations.filter(
    q => q.isUrgent && q.status !== 'da_hoan_thanh' && q.status !== 'da_huy'
  );
  const unreadNotifsCount = notifications.filter(n => !n.isRead).length;

  // =========================================================================
  // LOGIN VIEW FOR SALES STAFF (Standalone — no exposed staff list or Admin link)
  // =========================================================================
  if (!isStaffAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-slate-100">
        <div className="w-full max-w-md bg-white rounded-3xl p-7 sm:p-9 border border-slate-200/80 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 bg-blue-600 text-white rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-blue-500/30">
              <UserCheck className="w-7 h-7" />
            </div>
            <h1 className="text-xl font-extrabold text-slate-900">
              CỔNG NHÂN VIÊN BÁO GIÁ NAM VIỆT
            </h1>
            <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
              Đăng nhập bằng Số điện thoại nhân viên để tiếp nhận và phản hồi các yêu cầu báo giá được phân công riêng cho bạn.
            </p>
          </div>

          {loginError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-800 mb-1">Số điện thoại nhân viên:</label>
              <input
                type="text"
                required
                placeholder="Nhập số điện thoại nhân viên"
                value={identifier}
                onChange={e => setIdentifier(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-mono font-semibold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white transition"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">Mật khẩu:</label>
              <input
                type="password"
                required
                placeholder="Nhập mật khẩu"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white transition"
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>{loginLoading ? 'Đang xác thực tài khoản...' : 'ĐĂNG NHẬP TRANG BÁO GIÁ CÁ NHÂN'}</span>
            </button>
          </form>

          <div className="pt-3 border-t border-slate-100 text-center text-xs">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="text-slate-500 hover:text-blue-600 transition cursor-pointer"
            >
              ← Quay lại Trang Khách Hàng
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // AUTHENTICATED ISOLATED STAFF PORTAL (QUOTATIONS ASSIGNED ONLY TO THIS STAFF)
  // =========================================================================
  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-5">
      {/* Inline Toast */}
      {toast && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 shadow-sm ${
            toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
          <button onClick={() => setToast(null)} className="p-1 opacity-70 hover:opacity-100 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Staff Header Bar */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white rounded-2xl p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4 shadow-lg">
        <div className="flex items-center gap-3.5">
          <img
            src="/assets/aistudio/Logo_7b0835a1.png"
            alt="Nam Việt Desiccant"
            className="h-11 w-auto object-contain bg-white/95 p-1 rounded-xl shadow"
          />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-extrabold text-base text-white">
                TRANG BÁO GIÁ CỦA: {staffUser?.fullName?.toUpperCase()}
              </h1>
              <span className="px-2 py-0.5 bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 rounded-full text-[10px] font-bold">
                Phân quyền riêng
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5 flex flex-wrap items-center gap-2">
              <span className="font-mono font-bold text-cyan-300">{staffUser?.phoneNumber}</span>
              <span>•</span>
              <span>{staffUser?.roleTitle}</span>
              <span>•</span>
              <span>{staffUser?.region}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={loadStaffWorkspace}
            disabled={loadingData}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition border border-slate-700 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>

          <button
            onClick={() => {
              setPassStatus(null);
              setIsPassModalOpen(true);
            }}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition border border-slate-700 cursor-pointer"
          >
            <Key className="w-3.5 h-3.5" />
            <span>Đổi mật khẩu</span>
          </button>

          <button
            onClick={logoutStaff}
            className="px-3 py-2 bg-rose-900/60 hover:bg-rose-800 text-rose-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition border border-rose-700/60 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>

      {/* Role Isolation Info Notice */}
      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-blue-900">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
          <span>
            Bạn đang xem <strong>duy nhất các yêu cầu báo giá được khách hàng chọn gửi trực tiếp cho SĐT {staffUser?.phoneNumber}</strong>. Mọi phản hồi của bạn sẽ được gửi tới khách hàng và đồng bộ lên Quản trị tổng.
          </span>
        </div>
      </div>

      {/* Urgent Alert Banner for this Staff */}
      {activeUrgentQuotes.length > 0 && (
        <div className="bg-rose-50 border border-rose-300 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xs sm:text-sm font-extrabold text-rose-950">
                BẠN CÓ {activeUrgentQuotes.length} ĐƠN CẦN BÁO GIÁ GẤP!
              </h2>
              <p className="text-xs text-rose-700">
                {activeUrgentQuotes
                  .slice(0, 2)
                  .map(q => `${q.requestCode} (${q.customerName} - ${q.phoneNumber})`)
                  .join(' • ')}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setActiveTab('quotations');
              setUrgentOnly(true);
            }}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer"
          >
            Xử Lý Đơn Gấp Ngay
          </button>
        </div>
      )}

      {/* Personal Staff KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="p-4 bg-blue-600 text-white rounded-xl shadow-sm">
          <span className="text-blue-100 block mb-1 font-medium">Báo giá được giao cho bạn</span>
          <div className="text-2xl font-extrabold tabular-nums">{quotations.length}</div>
        </div>
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
          <span className="text-slate-500 block mb-1">Chưa xử lý / Mới tiếp nhận</span>
          <div className="text-2xl font-extrabold text-blue-700 tabular-nums">
            {quotations.filter(q => q.status === 'moi_tiep_nhan' || q.status === 'dang_xu_ly').length}
          </div>
        </div>
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
          <span className="text-slate-500 block mb-1">Đơn báo giá GẤP đang chờ</span>
          <div className="text-2xl font-extrabold text-rose-600 tabular-nums">{activeUrgentQuotes.length}</div>
        </div>
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
          <span className="text-slate-500 block mb-1">Thông báo chưa đọc</span>
          <div className="text-2xl font-extrabold text-emerald-700 tabular-nums">{unreadNotifsCount}</div>
        </div>
      </div>

      {/* Only 2 Isolated Staff Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 text-xs font-bold">
        <button
          onClick={() => setActiveTab('quotations')}
          className={`px-4 py-2.5 rounded-xl flex items-center gap-2 transition cursor-pointer ${
            activeTab === 'quotations'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Yêu Cầu Báo Giá Của Tôi ({quotations.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('notifications')}
          className={`px-4 py-2.5 rounded-xl flex items-center gap-2 transition cursor-pointer ${
            activeTab === 'notifications'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Bell className="w-4 h-4" />
          <span>Thông Báo Gửi Riêng Cho Tôi ({notifications.length})</span>
          {unreadNotifsCount > 0 && (
            <span className="bg-rose-600 text-white text-[10px] font-black px-1.5 py-0.2 rounded-full">
              {unreadNotifsCount} mới
            </span>
          )}
        </button>
      </div>

      {/* TAB 1: ASSIGNED QUOTATIONS ONLY */}
      {activeTab === 'quotations' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Tìm theo Mã BG, Tên khách, SĐT, Email..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={urgentOnly}
                  onChange={e => setUrgentOnly(e.target.checked)}
                  className="w-3.5 h-3.5 text-rose-600 rounded"
                />
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                <span>Chỉ xem đơn GẤP ({activeUrgentQuotes.length})</span>
              </label>

              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value as any)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="moi_tiep_nhan">Mới tiếp nhận</option>
                <option value="dang_xu_ly">Đang xử lý</option>
                <option value="da_lien_he">Đã liên hệ</option>
                <option value="da_gui_bao_gia">Đã gửi báo giá</option>
                <option value="da_hoan_thanh">Đã hoàn thành</option>
                <option value="da_huy">Đã hủy</option>
              </select>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white uppercase text-[11px] font-bold">
                    <th className="py-3 px-4">Mã Báo Giá</th>
                    <th className="py-3 px-4">Khách Hàng & Công Ty</th>
                    <th className="py-3 px-4">Liên Hệ</th>
                    <th className="py-3 px-4">Sản Phẩm Yêu Cầu</th>
                    <th className="py-3 px-4">Trạng Thái</th>
                    <th className="py-3 px-4 text-center">Xử Lý & Phản Hồi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredQuotations.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        Hiện chưa có yêu cầu báo giá nào được gửi riêng cho SĐT của bạn.
                      </td>
                    </tr>
                  ) : (
                    filteredQuotations.map(q => (
                      <tr
                        key={q.id}
                        className={`transition ${
                          q.isUrgent && q.status !== 'da_hoan_thanh' && q.status !== 'da_huy'
                            ? 'bg-rose-50/50 hover:bg-rose-50'
                            : 'hover:bg-blue-50/50'
                        }`}
                      >
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-blue-700">{q.requestCode}</span>
                            {q.isUrgent && (
                              <span className="px-1.5 py-0.5 bg-rose-600 text-white text-[10px] font-black rounded">
                                GẤP
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {new Date(q.createdAt).toLocaleDateString('vi-VN')}{' '}
                            {new Date(q.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900">{q.customerName}</div>
                          <div className="text-[11px] text-slate-500 truncate max-w-[200px]">
                            {q.companyName || 'Khách hàng cá nhân'}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <a href={`tel:${q.phoneNumber}`} className="text-blue-600 font-bold hover:underline block font-mono">
                            {q.phoneNumber}
                          </a>
                          <span className="text-[11px] text-slate-500">{q.email}</span>
                        </td>
                        <td className="py-3.5 px-4 max-w-[240px]">
                          <span className="font-semibold text-slate-800">{q.items.length} mặt hàng</span>
                          <div className="text-[11px] text-slate-500 truncate">
                            {q.items.map(i => `${i.productCode} (${i.quantity} ${i.unit})`).join(', ')}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                              statusMap[q.status]?.color || 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {statusMap[q.status]?.label || q.status}
                          </span>
                          {q.quotedTotalAmount && (
                            <div className="text-[11px] font-bold text-emerald-700 mt-0.5 tabular-nums">
                              {new Intl.NumberFormat('vi-VN').format(q.quotedTotalAmount)} đ
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <button
                            onClick={() => openQuotationModal(q)}
                            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-xs transition inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Xem & Báo giá</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ASSIGNED STAFF NOTIFICATIONS */}
      {activeTab === 'notifications' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
              <Bell className="w-4 h-4 text-blue-600" />
              <span>Thông Báo Phân Công Cho SĐT {staffUser?.phoneNumber}</span>
            </h2>
            {unreadNotifsCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg font-bold cursor-pointer"
              >
                Đánh dấu tất cả đã đọc
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="py-12 text-center text-slate-400">Chưa có thông báo nào gửi tới bạn.</div>
          ) : (
            <div className="space-y-3">
              {notifications.map(n => (
                <div
                  key={n.id}
                  onClick={() => !n.isRead && handleMarkNotifRead(n.id)}
                  className={`p-4 rounded-2xl border transition cursor-pointer ${
                    n.isRead
                      ? 'bg-white border-slate-200'
                      : n.type === 'quotation_urgent'
                      ? 'bg-rose-50/70 border-rose-300 shadow-xs'
                      : 'bg-blue-50/70 border-blue-200 shadow-xs'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {!n.isRead && <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" />}
                        <span className="font-extrabold text-slate-900">{n.title}</span>
                      </div>
                      <p className="text-slate-700 leading-relaxed">{n.message}</p>
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-1 whitespace-nowrap">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(n.createdAt).toLocaleString('vi-VN')}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* STAFF QUOTATION DETAIL & REPLY MODAL */}
      {selectedQuotation && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-8 space-y-5 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-extrabold text-blue-700 text-lg">
                    {selectedQuotation.requestCode}
                  </span>
                  {selectedQuotation.isUrgent && (
                    <span className="px-2 py-0.5 bg-rose-600 text-white text-xs font-black rounded">
                      BÁO GIÁ GẤP
                    </span>
                  )}
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                      statusMap[selectedQuotation.status]?.color
                    }`}
                  >
                    {statusMap[selectedQuotation.status]?.label}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Tiếp nhận: {new Date(selectedQuotation.createdAt).toLocaleString('vi-VN')}
                </p>
              </div>
              <button
                onClick={() => setSelectedQuotation(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Customer Details */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-500 block">Khách hàng:</span>
                <strong className="text-slate-900">{selectedQuotation.customerName}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Công ty:</span>
                <strong className="text-slate-900">{selectedQuotation.companyName || 'Cá nhân'}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Số điện thoại:</span>
                <a href={`tel:${selectedQuotation.phoneNumber}`} className="text-blue-700 font-bold hover:underline font-mono">
                  {selectedQuotation.phoneNumber}
                </a>
              </div>
              <div>
                <span className="text-slate-500 block">Email:</span>
                <strong className="text-slate-900">{selectedQuotation.email}</strong>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-500 block">Địa chỉ giao hàng:</span>
                <strong className="text-slate-900">{selectedQuotation.address}</strong>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-500 block">Yêu cầu kỹ thuật & Ghi chú khách hàng:</span>
                <p className="text-slate-800">
                  {selectedQuotation.technicalRequirements || 'Tiêu chuẩn chung'}{' '}
                  {selectedQuotation.additionalNotes ? `— ${selectedQuotation.additionalNotes}` : ''}
                </p>
              </div>
            </div>

            {/* Requested Products */}
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
              {selectedQuotation.items.map(item => (
                <div key={item.id} className="p-3 bg-white flex justify-between items-center gap-2">
                  <div>
                    <span className="font-mono font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded text-[11px]">
                      {item.productCode}
                    </span>
                    <span className="font-bold text-slate-900 ml-2">{item.productName}</span>
                    {item.packagingType && <span className="text-slate-500 ml-2">({item.packagingType})</span>}
                  </div>
                  <span className="text-sm font-extrabold text-blue-800 tabular-nums">
                    {item.quantity} {item.unit}
                  </span>
                </div>
              ))}
            </div>

            {/* Quick Status Switch */}
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <span className="font-bold text-xs text-slate-800 block">Cập nhật nhanh trạng thái xử lý:</span>
              <div className="flex flex-wrap gap-1.5">
                {(['moi_tiep_nhan', 'dang_xu_ly', 'da_lien_he', 'da_gui_bao_gia', 'da_hoan_thanh', 'da_huy'] as QuotationStatus[]).map(st => (
                  <button
                    key={st}
                    onClick={() => handleQuickStatusUpdate(selectedQuotation.id, st)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                      selectedQuotation.status === st
                        ? 'bg-blue-600 text-white'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {statusMap[st].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Reply to Customer (Notifies Customer + Admin Tổng) */}
            <div className="p-5 bg-blue-50/70 rounded-2xl border border-blue-200 space-y-3 text-xs">
              <div className="font-extrabold text-blue-950 flex items-center gap-2">
                <Send className="w-4 h-4 text-blue-600" />
                <span>Gửi Phản Hồi Báo Giá Tới Khách Hàng & Đồng Bộ Quản Trị Tổng</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Tổng giá trị báo giá (VNĐ):</label>
                  <input
                    type="number"
                    placeholder="Ví dụ: 45000000"
                    value={finalPriceDraft}
                    onChange={e => setFinalPriceDraft(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Trạng thái sau khi gửi:</label>
                  <select
                    value={replyStatusDraft}
                    onChange={e => setReplyStatusDraft(e.target.value as QuotationStatus)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    <option value="da_gui_bao_gia">Đã gửi báo giá</option>
                    <option value="da_lien_he">Đã liên hệ</option>
                    <option value="da_hoan_thanh">Đã hoàn thành</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Nội dung báo giá gửi khách hàng:</label>
                <textarea
                  rows={3}
                  value={replyNoteDraft}
                  onChange={e => setReplyNoteDraft(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl p-3 text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Ghi chú nội bộ (lưu chung trên hệ thống):</label>
                <input
                  type="text"
                  value={internalNoteDraft}
                  onChange={e => setInternalNoteDraft(e.target.value)}
                  placeholder="Ghi chú tiến độ, giá vốn..."
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800"
                />
              </div>

              <div className="flex justify-end pt-1">
                <button
                  onClick={() => handleSendReply(selectedQuotation.id)}
                  disabled={sendingReply}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{sendingReply ? 'Đang gửi báo giá...' : 'Gửi Báo Giá Cho Khách Hàng'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CHANGE STAFF PASSWORD MODAL */}
      {isPassModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <Key className="w-4 h-4 text-blue-600" />
                <span>Đổi Mật Khẩu Tài Khoản Nhân Viên</span>
              </h3>
              <button onClick={() => setIsPassModalOpen(false)} className="cursor-pointer text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {passStatus && (
              <div
                className={`p-3 rounded-xl border ${
                  passStatus.success
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                {passStatus.text}
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-3">
              <div>
                <label className="block font-bold text-slate-800 mb-1">Mật khẩu hiện tại:</label>
                <input
                  type="password"
                  required
                  value={oldPass}
                  onChange={e => setOldPass(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-800 mb-1">Mật khẩu mới (tối thiểu 6 ký tự):</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPass}
                  onChange={e => setNewPass(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPassModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 rounded-xl font-bold cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={savingPass}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold cursor-pointer"
                >
                  {savingPass ? 'Đang lưu...' : 'Cập Nhật Mật Khẩu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
