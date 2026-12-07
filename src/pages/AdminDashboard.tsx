import React, { useState, useEffect, useCallback } from 'react';
import {
  Lock,
  LogOut,
  Package,
  FileSpreadsheet,
  Layers,
  Search,
  Plus,
  Trash2,
  Edit,
  CheckCircle2,
  AlertCircle,
  Eye,
  RefreshCw,
  Save,
  Key,
  X,
  FileDown,
  ShoppingCart,
  AlertTriangle,
  Bell,
  PhoneCall,
  Send,
  UserCheck,
  QrCode,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../services/api.ts';
import {
  Product,
  Category,
  QuotationRequest,
  QuotationStatus,
  CompanyInfo,
  DashboardSummary,
  CustomerOrder,
  OrderStatus,
  SalesStaff,
  NotificationItem,
} from '../types/index.ts';

interface AdminDashboardProps {
  onNavigateHome: () => void;
  onDataChanged?: () => void;
}

type AdminTab = 'orders' | 'quotations' | 'products' | 'categories' | 'staff' | 'account';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onNavigateHome,
  onDataChanged,
}) => {
  const { isAuthenticated, adminUser, login, logout, token } = useAuth();

  // Login Form State (Empty by default — never expose Admin credentials in UI)
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Active Admin Tab
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');

  // Non-blocking inline Toast & Confirm Modal
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    message: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast(prev => (prev?.text === text ? null : prev));
    }, 5000);
  }, []);

  // Dashboard Data State
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [quotations, setQuotations] = useState<QuotationRequest[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [staffList, setStaffList] = useState<SalesStaff[]>([]);
  const [adminNotifications, setAdminNotifications] = useState<NotificationItem[]>([]);
  const [staffNotifications, setStaffNotifications] = useState<NotificationItem[]>([]);
  const [refreshLoading, setRefreshLoading] = useState(false);

  // Orders Filtering & Detail Modal State
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [selectedOrder, setSelectedOrder] = useState<CustomerOrder | null>(null);
  const [orderInternalNotesDraft, setOrderInternalNotesDraft] = useState('');
  const [orderIsPaidDraft, setOrderIsPaidDraft] = useState(false);

  // Quotation Filtering & Reply Modal
  const [quoteSearch, setQuoteSearch] = useState('');
  const [quoteStatusFilter, setQuoteStatusFilter] = useState<QuotationStatus | 'all'>('all');
  const [staffFilter, setStaffFilter] = useState<string>('all');
  const [urgentOnlyFilter, setUrgentOnlyFilter] = useState(false);
  const [selectedQuotation, setSelectedQuotation] = useState<QuotationRequest | null>(null);
  const [internalNoteDraft, setInternalNoteDraft] = useState('');
  const [finalPriceDraft, setFinalPriceDraft] = useState<string>('');
  const [adminReplyDraft, setAdminReplyDraft] = useState('');
  const [replyStatusDraft, setReplyStatusDraft] = useState<QuotationStatus>('da_gui_bao_gia');
  const [sendingReply, setSendingReply] = useState(false);

  // Product Editing / Creation Modal
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);

  // Category Modal
  const [editingCategory, setEditingCategory] = useState<Partial<Category> | null>(null);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);

  // Staff Modal / Inline Editor & Reset Password
  const [editingStaff, setEditingStaff] = useState<(Partial<SalesStaff> & { password?: string }) | null>(null);
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [resetPassModal, setResetPassModal] = useState<{
    staffId: string;
    fullName: string;
    phoneNumber: string;
  } | null>(null);
  const [resetPassValue, setResetPassValue] = useState('NamViet@123');
  const [resettingPass, setResettingPass] = useState(false);

  // Password Change
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [passMessage, setPassMessage] = useState<{ success: boolean; text: string } | null>(null);

  // Load All Admin Data
  const loadData = useCallback(async () => {
    setRefreshLoading(true);
    try {
      const [sumRes, ordRes, quotRes, prodRes, catRes, compRes, stRes] = await Promise.all([
        api.getDashboardSummary(),
        api.getOrders(),
        api.getQuotations(),
        api.getProducts({ includeInactive: true, limit: 100 }),
        api.getCategories(),
        api.getCompanyInfo(),
        api.getSalesStaff(true),
      ]);

      setSummary(sumRes);
      setOrders(ordRes);
      setQuotations(quotRes);
      setProducts(prodRes.products);
      setCategories(catRes);
      setCompany(compRes);
      setStaffList(stRes);

      if (token) {
        const [admNotifs, stNotifs] = await Promise.all([
          api.getAdminNotifications(token),
          api.getStaffNotifications(token),
        ]);
        setAdminNotifications(admNotifs);
        setStaffNotifications(stNotifs);
      }
    } catch (e: any) {
      console.error('Error loading admin data:', e);
      showToast('error', 'Không thể tải đầy đủ dữ liệu quản trị: ' + (e?.message || 'Không thể kết nối đến máy chủ. Vui lòng thử lại sau.'));
    } finally {
      setRefreshLoading(false);
    }
  }, [token, showToast]);

  useEffect(() => {
    if (isAuthenticated) {
      loadData();
    }
  }, [isAuthenticated, loadData]);

  // --- Order Handlers ---
  const handleUpdateOrderStatus = async (orderId: string, newStatus: OrderStatus, note?: string) => {
    try {
      const updated = await api.updateOrderStatus(orderId, newStatus, note);
      setOrders(prev => prev.map(o => (o.id === orderId ? updated : o)));
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder(updated);
      }
      showToast('success', 'Đã cập nhật trạng thái đơn hàng và thông báo cho khách hàng.');
      loadData();
    } catch (e: any) {
      showToast('error', 'Lỗi cập nhật trạng thái đơn hàng: ' + e.message);
    }
  };

  const handleSaveOrderDetails = async (orderId: string) => {
    try {
      const updated = await api.updateOrderDetails(orderId, {
        internalNotes: orderInternalNotesDraft,
        isPaid: orderIsPaidDraft,
      });
      setOrders(prev => prev.map(o => (o.id === orderId ? updated : o)));
      setSelectedOrder(updated);
      showToast('success', 'Đã lưu ghi chú nội bộ và tình trạng thanh toán.');
      loadData();
    } catch (e: any) {
      showToast('error', 'Lỗi cập nhật đơn hàng: ' + e.message);
    }
  };

  const handleDeleteOrder = (orderId: string, orderCode: string) => {
    setConfirmModal({
      title: 'Xác nhận xóa đơn hàng',
      message: `Bạn có chắc chắn muốn xóa vĩnh viễn đơn hàng ${orderCode}?`,
      onConfirm: async () => {
        try {
          await api.deleteOrder(orderId);
          setOrders(prev => prev.filter(o => o.id !== orderId));
          if (selectedOrder?.id === orderId) setSelectedOrder(null);
          showToast('success', `Đã xóa đơn hàng ${orderCode}.`);
          loadData();
        } catch (e: any) {
          showToast('error', 'Lỗi khi xóa đơn hàng: ' + e.message);
        }
      },
    });
  };

  const openOrderDetailModal = (order: CustomerOrder) => {
    setSelectedOrder(order);
    setOrderInternalNotesDraft(order.internalNotes || '');
    setOrderIsPaidDraft(!!order.isPaid);
  };

  const orderStatusMap: Record<OrderStatus, { label: string; color: string }> = {
    cho_xac_nhan: { label: 'Chờ xác nhận', color: 'bg-amber-100 text-amber-800 border-amber-300' },
    da_xac_nhan: { label: 'Đã xác nhận', color: 'bg-blue-100 text-blue-800 border-blue-300' },
    dang_giao_hang: { label: 'Đang giao hàng', color: 'bg-indigo-100 text-indigo-800 border-indigo-300' },
    da_giao_hang: { label: 'Đã giao thành công', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
    da_huy: { label: 'Đã hủy đơn', color: 'bg-rose-100 text-rose-800 border-rose-300' },
  };

  const filteredOrders = orders.filter(o => {
    if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
    if (orderSearch.trim()) {
      const s = orderSearch.toLowerCase().trim();
      return (
        o.orderCode.toLowerCase().includes(s) ||
        o.customerName.toLowerCase().includes(s) ||
        (o.companyName && o.companyName.toLowerCase().includes(s)) ||
        o.phoneNumber.includes(s) ||
        (o.email && o.email.toLowerCase().includes(s)) ||
        o.address.toLowerCase().includes(s)
      );
    }
    return true;
  });

  // Handle Login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError('');

    const res = await login(loginEmail, loginPassword);
    if (!res.success) {
      setLoginError(res.message || 'Email hoặc mật khẩu không chính xác.');
    }
    setLoginLoading(false);
  };

  // --- Quotation Handlers ---
  const openQuotationModal = (q: QuotationRequest) => {
    setSelectedQuotation(q);
    setInternalNoteDraft(q.internalNotes || '');
    setFinalPriceDraft(q.quotedTotalAmount ? String(q.quotedTotalAmount) : '');
    setAdminReplyDraft(
      q.adminReplyNote ||
        `Kính gửi Quý khách ${q.customerName}, Nam Việt xin gửi bảng báo giá chi tiết cho yêu cầu ${q.requestCode}. Hàng sẵn kho, giao trong 24 - 48h, đầy đủ CO/CQ và hóa đơn VAT.`
    );
    setReplyStatusDraft(q.status === 'moi_tiep_nhan' ? 'da_gui_bao_gia' : q.status);
  };

  const handleUpdateStatus = async (quoteId: string, newStatus: QuotationStatus) => {
    try {
      const updated = await api.updateQuotationStatus(quoteId, newStatus);
      setQuotations(prev => prev.map(q => (q.id === quoteId ? updated : q)));
      setSelectedQuotation(updated);
      showToast('success', 'Đã cập nhật trạng thái yêu cầu báo giá.');
      loadData();
    } catch (e: any) {
      showToast('error', 'Lỗi cập nhật trạng thái: ' + e.message);
    }
  };

  const handleSendQuotationReply = async (quoteId: string) => {
    if (!adminReplyDraft.trim() && !finalPriceDraft) {
      showToast('error', 'Vui lòng nhập nội dung phản hồi báo giá hoặc tổng giá trị báo giá.');
      return;
    }
    setSendingReply(true);
    try {
      const numPrice = finalPriceDraft ? parseFloat(finalPriceDraft) : null;
      const res = await api.replyQuotation(
        quoteId,
        {
          quotedTotalAmount: numPrice,
          adminReplyNote: adminReplyDraft.trim(),
          internalNotes: internalNoteDraft.trim() || undefined,
          status: replyStatusDraft,
        },
        token || undefined
      );

      if (res.success && res.data) {
        setQuotations(prev => prev.map(q => (q.id === quoteId ? res.data! : q)));
        setSelectedQuotation(res.data);
        showToast(
          'success',
          `${res.message} ${res.emailNote ? `(${res.emailNote})` : ''}`.trim()
        );
        loadData();
      } else {
        showToast('error', res.message || 'Không thể gửi phản hồi báo giá.');
      }
    } catch (e: any) {
      showToast('error', 'Lỗi gửi phản hồi: ' + e.message);
    } finally {
      setSendingReply(false);
    }
  };

  const handleDeleteQuotation = (quoteId: string, requestCode: string) => {
    setConfirmModal({
      title: 'Xác nhận xóa yêu cầu báo giá',
      message: `Bạn có chắc chắn muốn xóa yêu cầu báo giá ${requestCode}?`,
      onConfirm: async () => {
        try {
          await api.deleteQuotation(quoteId);
          setQuotations(prev => prev.filter(q => q.id !== quoteId));
          if (selectedQuotation?.id === quoteId) setSelectedQuotation(null);
          showToast('success', `Đã xóa yêu cầu báo giá ${requestCode}.`);
          loadData();
        } catch (e: any) {
          showToast('error', 'Lỗi xóa báo giá: ' + e.message);
        }
      },
    });
  };

  // --- Product Handlers ---
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    try {
      if (editingProduct.id) {
        const updated = await api.updateProduct(editingProduct.id, editingProduct);
        setProducts(prev => prev.map(p => (p.id === updated.id ? updated : p)));
        showToast('success', `Đã cập nhật sản phẩm ${updated.code}.`);
      } else {
        const created = await api.createProduct(editingProduct);
        setProducts(prev => [created, ...prev]);
        showToast('success', `Đã thêm sản phẩm mới ${created.code}.`);
      }
      setIsProductModalOpen(false);
      setEditingProduct(null);
      loadData();
      onDataChanged?.();
    } catch (e: any) {
      showToast('error', 'Lỗi lưu sản phẩm: ' + e.message);
    }
  };

  const handleToggleProductActive = async (product: Product) => {
    try {
      const updated = await api.updateProduct(product.id, { isActive: !product.isActive });
      setProducts(prev => prev.map(p => (p.id === updated.id ? updated : p)));
      showToast('success', updated.isActive ? `Đã kích hoạt lại ${updated.code}.` : `Đã tạm ngưng ${updated.code}.`);
      loadData();
      onDataChanged?.();
    } catch (e: any) {
      showToast('error', 'Lỗi cập nhật trạng thái sản phẩm: ' + e.message);
    }
  };

  const handleDeleteProduct = (id: string, name: string) => {
    setConfirmModal({
      title: 'Xác nhận xóa vĩnh viễn sản phẩm',
      message: `Bạn có chắc chắn muốn xóa sản phẩm "${name}" khỏi cơ sở dữ liệu? (Nếu chỉ muốn ẩn tạm thời, hãy dùng nút "Tạm ngưng").`,
      onConfirm: async () => {
        try {
          await api.deleteProduct(id, true);
          setProducts(prev => prev.filter(p => p.id !== id));
          showToast('success', `Đã xóa vĩnh viễn sản phẩm "${name}".`);
          loadData();
          onDataChanged?.();
        } catch (e: any) {
          showToast('error', 'Lỗi xóa sản phẩm: ' + e.message);
        }
      },
    });
  };

  // --- Category Handlers ---
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    try {
      if (editingCategory.id) {
        const updated = await api.updateCategory(editingCategory.id, editingCategory);
        setCategories(prev => prev.map(c => (c.id === updated.id ? updated : c)));
        showToast('success', `Đã cập nhật danh mục "${updated.name}".`);
      } else {
        const created = await api.createCategory(editingCategory);
        setCategories(prev => [...prev, created]);
        showToast('success', `Đã thêm danh mục "${created.name}".`);
      }
      setIsCategoryModalOpen(false);
      setEditingCategory(null);
      loadData();
      onDataChanged?.();
    } catch (e: any) {
      showToast('error', 'Lỗi lưu danh mục: ' + e.message);
    }
  };

  const handleDeleteCategory = (id: string, name: string) => {
    setConfirmModal({
      title: 'Xác nhận xóa danh mục',
      message: `Bạn có chắc chắn muốn xóa danh mục "${name}"?`,
      onConfirm: async () => {
        try {
          await api.deleteCategory(id);
          setCategories(prev => prev.filter(c => c.id !== id));
          showToast('success', `Đã xóa danh mục "${name}".`);
          loadData();
          onDataChanged?.();
        } catch (e: any) {
          showToast('error', 'Lỗi xóa danh mục: ' + e.message);
        }
      },
    });
  };

  // --- Sales Staff Handlers ---
  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff || !token) return;
    try {
      if (editingStaff.id) {
        const updated = await api.updateSalesStaff(token, editingStaff.id, editingStaff);
        setStaffList(prev => prev.map(s => (s.id === updated.id ? updated : s)));
        showToast('success', `Đã cập nhật nhân viên ${updated.fullName} (${updated.phoneNumber}).`);
      } else {
        const created = await api.createSalesStaff(token, editingStaff);
        setStaffList(prev => [...prev, created]);
        showToast('success', `Đã thêm nhân viên mới ${created.fullName}.`);
      }
      setIsStaffModalOpen(false);
      setEditingStaff(null);
      loadData();
    } catch (e: any) {
      showToast('error', 'Lỗi lưu nhân viên: ' + e.message);
    }
  };

  const handleDeleteStaff = (id: string, name: string) => {
    if (!token) return;
    setConfirmModal({
      title: 'Xác nhận xóa nhân viên',
      message: `Bạn có chắc chắn muốn xóa nhân viên "${name}" khỏi danh sách tiếp nhận báo giá?`,
      onConfirm: async () => {
        try {
          await api.deleteSalesStaff(token, id);
          setStaffList(prev => prev.filter(s => s.id !== id));
          showToast('success', `Đã xóa nhân viên ${name}.`);
          loadData();
        } catch (e: any) {
          showToast('error', 'Lỗi xóa nhân viên: ' + e.message);
        }
      },
    });
  };

  const handleResetStaffPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !resetPassModal) return;
    setResettingPass(true);
    try {
      const res = await api.resetStaffPassword(token, resetPassModal.staffId, resetPassValue);
      if (res.success) {
        showToast('success', `Đã đặt lại mật khẩu cho nhân viên ${resetPassModal.fullName} (${resetPassModal.phoneNumber}).`);
        setResetPassModal(null);
        setResetPassValue('NamViet@123');
      } else {
        showToast('error', res.message || 'Lỗi đặt lại mật khẩu');
      }
    } catch (e: any) {
      showToast('error', 'Lỗi đặt lại mật khẩu: ' + e.message);
    } finally {
      setResettingPass(false);
    }
  };

  const handleMarkAdminNotifsRead = async () => {
    if (!token) return;
    await api.markAllNotificationsRead('admin', token);
    setAdminNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    loadData();
  };

  // --- Operational Contact & Bank Settings Save ---
  const handleSaveOperationalSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    try {
      const updated = await api.updateCompanyInfo({
        hotline: company.hotline,
        salesEmail: company.salesEmail,
        businessHours: company.businessHours,
        headquarters: company.headquarters,
        factoryAddress: company.factoryAddress,
        taxCode: company.taxCode,
        bankName: company.bankName,
        bankCode: company.bankCode,
        bankBin: company.bankBin,
        bankAccountNo: company.bankAccountNo,
        bankAccountName: company.bankAccountName,
      });
      setCompany(updated);
      onDataChanged?.();
      showToast('success', 'Đã lưu cấu hình Hotline, Kho hàng và Tài khoản ngân hàng VietQR.');
    } catch (e: any) {
      showToast('error', 'Lỗi lưu cấu hình: ' + e.message);
    }
  };

  // --- Password Change ---
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      const res = await api.changePassword(token, oldPass, newPass);
      if (res.success) {
        setPassMessage({ success: true, text: 'Đổi mật khẩu thành công!' });
        setOldPass('');
        setNewPass('');
      } else {
        setPassMessage({ success: false, text: res.message || 'Lỗi đổi mật khẩu' });
      }
    } catch (e: any) {
      setPassMessage({ success: false, text: e.message });
    }
  };

  // Filtered Quotations (Urgent first + optional Staff Filter)
  const filteredQuotations = quotations
    .filter(q => {
      if (urgentOnlyFilter && !q.isUrgent) return false;
      if (quoteStatusFilter !== 'all' && q.status !== quoteStatusFilter) return false;
      if (staffFilter !== 'all') {
        if (staffFilter === 'unassigned') {
          if (q.assignedStaffId) return false;
        } else if (q.assignedStaffId !== staffFilter) {
          return false;
        }
      }
      if (quoteSearch.trim()) {
        const s = quoteSearch.toLowerCase().trim();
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

  const unreadAdminCount = adminNotifications.filter(n => !n.isRead).length;

  const statusMap: Record<QuotationStatus, { label: string; color: string }> = {
    moi_tiep_nhan: { label: 'Mới tiếp nhận', color: 'bg-blue-100 text-blue-800 border-blue-300' },
    dang_xu_ly: { label: 'Đang xử lý', color: 'bg-amber-100 text-amber-800 border-amber-300' },
    da_lien_he: { label: 'Đã liên hệ', color: 'bg-purple-100 text-purple-800 border-purple-300' },
    da_gui_bao_gia: { label: 'Đã gửi báo giá', color: 'bg-cyan-100 text-cyan-800 border-cyan-300' },
    da_hoan_thanh: { label: 'Đã hoàn thành', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
    da_huy: { label: 'Đã hủy', color: 'bg-rose-100 text-rose-800 border-rose-300' },
  };

  // ADMIN LOGIN SCREEN (Standalone — no exposed credentials, no links to Staff portal)
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-slate-100">
        <div className="w-full max-w-md bg-white rounded-3xl p-8 border border-slate-200/80 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 bg-slate-900 text-white rounded-2xl flex items-center justify-center mx-auto shadow-lg">
              <Lock className="w-7 h-7 text-cyan-400" />
            </div>
            <h1 className="text-xl font-extrabold text-slate-900">
              ĐĂNG NHẬP TRANG QUẢN TRỊ
            </h1>
            <p className="text-xs text-slate-500">
              Cổng Vận Hành Đơn Hàng, Báo Giá & Kho Sản Phẩm Nam Việt
            </p>
          </div>

          {loginError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-800 mb-1">Email Quản trị:</label>
              <input
                type="email"
                required
                placeholder="Nhập email quản trị viên"
                value={loginEmail}
                onChange={e => setLoginEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white transition"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">Mật khẩu:</label>
              <input
                type="password"
                required
                placeholder="Nhập mật khẩu"
                value={loginPassword}
                onChange={e => setLoginPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white transition"
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full py-3 bg-slate-900 hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {loginLoading ? 'Đang xác thực...' : 'ĐĂNG NHẬP HỆ THỐNG'}
            </button>
          </form>

          <div className="text-center pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onNavigateHome}
              className="text-xs text-slate-500 hover:text-blue-600 transition cursor-pointer pt-1"
            >
              ← Quay lại Trang Khách Hàng
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-5">
      {/* Inline Non-Blocking Toast Banner */}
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

      {/* Top Admin Bar */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4 shadow-lg">
        <div className="flex items-center gap-3">
          <img
            src="/assets/aistudio/Logo_7b0835a1.png"
            alt="Nam Việt Desiccant"
            className="h-10 sm:h-11 w-auto object-contain bg-white/95 p-1 rounded-xl shadow"
          />
          <div>
            <h1 className="font-extrabold text-base text-white">
              QUẢN TRỊ VẬN HÀNH NAM VIỆT
            </h1>
            <p className="text-xs text-slate-400">
              Đăng nhập: <strong className="text-white">{adminUser?.fullName}</strong> ({adminUser?.email})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadData}
            disabled={refreshLoading}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition border border-slate-700 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshLoading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>

          <button
            onClick={logout}
            className="px-3 py-2 bg-rose-900/60 hover:bg-rose-800 text-rose-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition border border-rose-700/60 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>

      {/* Urgent Quotation Alert Banner */}
      {activeUrgentQuotes.length > 0 && (
        <div className="bg-rose-50 border border-rose-300 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xs sm:text-sm font-extrabold text-rose-950">
                CÓ {activeUrgentQuotes.length} YÊU CẦU BÁO GIÁ GẤP CẦN XỬ LÝ NGAY!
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
              setUrgentOnlyFilter(true);
            }}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer"
          >
            Xem & Báo Giá Ngay
          </button>
        </div>
      )}

      {/* Essential KPI Summary Cards */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
          <div className="p-4 bg-blue-600 text-white rounded-xl shadow-sm">
            <span className="text-blue-100 block mb-1 font-medium">Đơn hàng trực tiếp</span>
            <div className="text-xl font-extrabold tabular-nums">{orders.length}</div>
            <div className="text-[11px] text-blue-100 mt-1 font-semibold">
              {orders.filter(o => o.status === 'cho_xac_nhan').length} chờ xác nhận
            </div>
          </div>

          <div className="p-4 bg-emerald-700 text-white rounded-xl shadow-sm">
            <span className="text-emerald-100 block mb-1 font-medium">Doanh thu đơn hàng</span>
            <div className="text-xl font-black tabular-nums">
              {new Intl.NumberFormat('vi-VN').format(
                orders.filter(o => o.status !== 'da_huy').reduce((s, o) => s + o.totalAmount, 0)
              )}{' '}
              đ
            </div>
            <div className="text-[11px] text-emerald-100 mt-1">
              {orders.filter(o => o.isPaid).length} đơn đã thanh toán
            </div>
          </div>

          <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
            <span className="text-slate-500 block mb-1">Yêu cầu báo giá</span>
            <div className="text-xl font-extrabold text-slate-900 tabular-nums">{quotations.length}</div>
            <div className="text-[11px] mt-1 font-bold flex items-center gap-2">
              <span className="text-blue-700">{summary.newQuotations} mới</span>
              {activeUrgentQuotes.length > 0 && (
                <span className="text-rose-600">• {activeUrgentQuotes.length} GẤP</span>
              )}
            </div>
          </div>

          <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
            <span className="text-slate-500 block mb-1">Sản phẩm & Danh mục</span>
            <div className="text-xl font-extrabold text-slate-900 tabular-nums">{summary.totalProducts}</div>
            <div className="text-[11px] text-emerald-600 mt-1 font-semibold">
              {summary.activeProducts} đang bán • {summary.totalCategories} danh mục
            </div>
          </div>

          <div className="p-4 bg-slate-900 text-white rounded-xl shadow-sm">
            <span className="text-slate-400 block mb-1">Nhân viên & Thông báo</span>
            <div className="text-xl font-extrabold text-cyan-400 tabular-nums">{staffList.length} NV</div>
            <div className="text-[11px] text-slate-300 mt-1">
              {unreadAdminCount} thông báo chưa đọc
            </div>
          </div>
        </div>
      )}

      {/* Streamlined Tab Navigation (Only Essential Operational Tabs) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-200 text-xs font-bold">
        <button
          onClick={() => setActiveTab('orders')}
          className={`px-4 py-2.5 rounded-xl flex items-center gap-2 transition whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'orders'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <ShoppingCart className="w-4 h-4" />
          <span>Đơn Hàng ({orders.length})</span>
          {orders.filter(o => o.status === 'cho_xac_nhan').length > 0 && (
            <span className="bg-amber-400 text-slate-950 text-[10px] font-black px-1.5 py-0.2 rounded-full">
              {orders.filter(o => o.status === 'cho_xac_nhan').length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('quotations')}
          className={`px-4 py-2.5 rounded-xl flex items-center gap-2 transition whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'quotations'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Báo Giá ({quotations.length})</span>
          {activeUrgentQuotes.length > 0 && (
            <span className="bg-rose-600 text-white text-[10px] font-black px-1.5 py-0.2 rounded-full">
              {activeUrgentQuotes.length} GẤP
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('products')}
          className={`px-4 py-2.5 rounded-xl flex items-center gap-2 transition whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'products'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Sản Phẩm ({products.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('categories')}
          className={`px-4 py-2.5 rounded-xl flex items-center gap-2 transition whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'categories'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Danh Mục ({categories.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('staff')}
          className={`px-4 py-2.5 rounded-xl flex items-center gap-2 transition whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'staff'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <PhoneCall className="w-4 h-4" />
          <span>NV Báo Giá & Thông Báo</span>
          {unreadAdminCount > 0 && (
            <span className="bg-rose-600 text-white text-[10px] font-black px-1.5 py-0.2 rounded-full">
              {unreadAdminCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('account')}
          className={`px-4 py-2.5 rounded-xl flex items-center gap-2 transition whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'account'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Key className="w-4 h-4" />
          <span>Tài Khoản & VietQR</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: ORDERS MANAGEMENT */}
      {/* ========================================================================= */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="relative w-full md:w-96">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Tìm theo Mã ĐH, Tên khách, SĐT, Địa chỉ..."
                value={orderSearch}
                onChange={e => setOrderSearch(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
              <select
                value={orderStatusFilter}
                onChange={e => setOrderStatusFilter(e.target.value as any)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none"
              >
                <option value="all">Tất cả trạng thái ({orders.length})</option>
                <option value="cho_xac_nhan">Chờ xác nhận ({orders.filter(o => o.status === 'cho_xac_nhan').length})</option>
                <option value="da_xac_nhan">Đã xác nhận ({orders.filter(o => o.status === 'da_xac_nhan').length})</option>
                <option value="dang_giao_hang">Đang giao hàng ({orders.filter(o => o.status === 'dang_giao_hang').length})</option>
                <option value="da_giao_hang">Đã giao thành công ({orders.filter(o => o.status === 'da_giao_hang').length})</option>
                <option value="da_huy">Đã hủy đơn ({orders.filter(o => o.status === 'da_huy').length})</option>
              </select>

              <a
                href={api.getExportOrdersExcelUrl()}
                download
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Xuất Excel (.xlsx)</span>
              </a>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white uppercase text-[11px] font-bold">
                    <th className="py-3 px-4">Mã Đơn Hàng</th>
                    <th className="py-3 px-4">Thời Gian Đặt</th>
                    <th className="py-3 px-4">Khách Hàng & SĐT</th>
                    <th className="py-3 px-4">Địa Chỉ Nhận Hàng</th>
                    <th className="py-3 px-4">Hàng Hóa</th>
                    <th className="py-3 px-4 text-right">Tổng Tiền</th>
                    <th className="py-3 px-4">Thanh Toán</th>
                    <th className="py-3 px-4">Trạng Thái</th>
                    <th className="py-3 px-4 text-center">Thao Tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-10 text-center text-slate-400">
                        Không tìm thấy đơn hàng nào phù hợp.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map(order => (
                      <tr key={order.id} className="hover:bg-blue-50/50 transition">
                        <td className="py-3.5 px-4 font-mono font-bold text-blue-700 whitespace-nowrap">
                          {order.orderCode}
                        </td>
                        <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                          {new Date(order.createdAt).toLocaleDateString('vi-VN')}{' '}
                          {new Date(order.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900">{order.customerName}</div>
                          <a href={`tel:${order.phoneNumber}`} className="text-blue-600 hover:underline font-mono text-[11px] block">
                            {order.phoneNumber}
                          </a>
                        </td>
                        <td className="py-3.5 px-4 max-w-[200px]">
                          <p className="text-slate-700 truncate" title={order.address}>
                            {order.address}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 max-w-[210px]">
                          <span className="font-semibold text-slate-800">{order.items.length} món</span>
                          <div className="text-[11px] text-slate-500 truncate mt-0.5">
                            {order.items.map(it => `${it.productName} (${it.quantity} ${it.unit})`).join(', ')}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap tabular-nums">
                          <span className="font-bold text-blue-800 text-sm">
                            {new Intl.NumberFormat('vi-VN').format(order.totalAmount)} đ
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="block text-[11px] font-medium text-slate-700">
                            {order.paymentMethod === 'cod'
                              ? 'COD'
                              : order.paymentMethod === 'bank_transfer'
                              ? 'VietQR'
                              : 'Hóa đơn'}
                          </span>
                          <span
                            className={`inline-block text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              order.isPaid
                                ? 'bg-emerald-100 text-emerald-800'
                                : order.paymentMethod === 'bank_transfer'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {order.isPaid
                              ? 'Đã thanh toán'
                              : order.paymentMethod === 'bank_transfer'
                              ? 'Chờ quét QR'
                              : 'Chưa thu tiền'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                              orderStatusMap[order.status]?.color || 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {orderStatusMap[order.status]?.label || order.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => openOrderDetailModal(order)}
                              className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold transition flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Xử lý</span>
                            </button>
                            <button
                              onClick={() => handleDeleteOrder(order.id, order.orderCode)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                              title="Xóa đơn hàng"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* ORDER DETAIL MODAL */}
          {selectedOrder && (
            <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
                <div className="flex items-start justify-between pb-4 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-black text-blue-700 font-mono">{selectedOrder.orderCode}</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${orderStatusMap[selectedOrder.status]?.color}`}>
                        {orderStatusMap[selectedOrder.status]?.label}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Đặt lúc: {new Date(selectedOrder.createdAt).toLocaleString('vi-VN')}
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedOrder(null)}
                    className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs">
                  <div>
                    <span className="text-slate-400 block font-medium">Khách hàng nhận hàng</span>
                    <strong className="text-slate-900 text-sm block mt-0.5">{selectedOrder.customerName}</strong>
                    <p className="mt-1">SĐT: <strong className="text-blue-700">{selectedOrder.phoneNumber}</strong></p>
                    {selectedOrder.email && <p>Email: {selectedOrder.email}</p>}
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium">Địa chỉ giao hàng</span>
                    <p className="text-slate-800 font-semibold mt-0.5">{selectedOrder.address}</p>
                    {selectedOrder.notes && (
                      <p className="mt-1 text-amber-700 italic">Ghi chú khách: "{selectedOrder.notes}"</p>
                    )}
                  </div>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3">Sản phẩm</th>
                        <th className="py-2.5 px-3 text-right">Đơn giá</th>
                        <th className="py-2.5 px-3 text-center">SL</th>
                        <th className="py-2.5 px-3 text-right">Thành tiền</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {selectedOrder.items.map(item => (
                        <tr key={item.id}>
                          <td className="py-3 px-3">
                            <div className="font-bold text-slate-900">{item.productName}</div>
                            <span className="text-[11px] text-slate-500">{item.packagingType}</span>
                          </td>
                          <td className="py-3 px-3 text-right">{new Intl.NumberFormat('vi-VN').format(item.price)} đ/{item.unit}</td>
                          <td className="py-3 px-3 text-center font-bold">{item.quantity}</td>
                          <td className="py-3 px-3 text-right font-bold text-blue-700">
                            {new Intl.NumberFormat('vi-VN').format(item.lineTotal)} đ
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="p-4 bg-blue-50/60 rounded-2xl border border-blue-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 block">Tổng thanh toán ({selectedOrder.paymentMethod}):</span>
                    <strong className="text-blue-800 text-base font-black tabular-nums">
                      {new Intl.NumberFormat('vi-VN').format(selectedOrder.totalAmount)} đ
                    </strong>
                  </div>
                  <label className="flex items-center space-x-2 cursor-pointer font-bold text-slate-800">
                    <input
                      type="checkbox"
                      checked={orderIsPaidDraft}
                      onChange={e => setOrderIsPaidDraft(e.target.checked)}
                      className="w-4 h-4 text-emerald-600 rounded border-slate-300"
                    />
                    <span>Đã xác nhận thanh toán tiền</span>
                  </label>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                  <h4 className="font-bold text-xs text-slate-800">Chuyển trạng thái đơn hàng (gửi thông báo khách):</h4>
                  <div className="flex flex-wrap gap-2">
                    {(['cho_xac_nhan', 'da_xac_nhan', 'dang_giao_hang', 'da_giao_hang', 'da_huy'] as OrderStatus[]).map(st => (
                      <button
                        key={st}
                        onClick={() => handleUpdateOrderStatus(selectedOrder.id, st)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                          selectedOrder.status === st
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {orderStatusMap[st].label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-800">Ghi chú nội bộ kho vận / Kế toán:</label>
                  <textarea
                    rows={2}
                    value={orderInternalNotesDraft}
                    onChange={e => setOrderInternalNotesDraft(e.target.value)}
                    placeholder="Mã vận đơn, ghi chú đối soát chuyển khoản..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs text-slate-900"
                  />
                  <div className="flex justify-end">
                    <button
                      onClick={() => handleSaveOrderDetails(selectedOrder.id)}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Lưu Chi Tiết Đơn Hàng</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: QUOTATION MANAGEMENT (WITH URGENT PRIORITY & DIRECT REPLY) */}
      {/* ========================================================================= */}
      {activeTab === 'quotations' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Tìm theo Mã Báo Giá, Tên, SĐT, Email..."
                value={quoteSearch}
                onChange={e => setQuoteSearch(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={urgentOnlyFilter}
                  onChange={e => setUrgentOnlyFilter(e.target.checked)}
                  className="w-3.5 h-3.5 text-rose-600 rounded"
                />
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                <span>Chỉ xem đơn GẤP ({activeUrgentQuotes.length})</span>
              </label>

              <select
                value={staffFilter}
                onChange={e => setStaffFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none"
              >
                <option value="all">Tất cả nhân viên ({quotations.length})</option>
                {staffList.map(st => (
                  <option key={st.id} value={st.id}>
                    NV: {st.fullName} ({quotations.filter(q => q.assignedStaffId === st.id).length})
                  </option>
                ))}
              </select>

              <select
                value={quoteStatusFilter}
                onChange={e => setQuoteStatusFilter(e.target.value as any)}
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

              <a
                href={api.getExportExcelUrl()}
                download
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Xuất Excel (.xlsx)</span>
              </a>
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
                    <th className="py-3 px-4">Sản Phẩm</th>
                    <th className="py-3 px-4">NV Phụ Trách</th>
                    <th className="py-3 px-4">Trạng Thái</th>
                    <th className="py-3 px-4 text-center">Thao Tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredQuotations.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        Không tìm thấy yêu cầu báo giá nào phù hợp.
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
                          <div className="text-[11px] text-slate-500 truncate max-w-[190px]">{q.companyName || 'Cá nhân'}</div>
                        </td>

                        <td className="py-3.5 px-4">
                          <a href={`tel:${q.phoneNumber}`} className="text-blue-600 font-semibold hover:underline block font-mono">
                            {q.phoneNumber}
                          </a>
                          <span className="text-[11px] text-slate-500">{q.email}</span>
                        </td>

                        <td className="py-3.5 px-4 max-w-[200px]">
                          <span className="font-semibold text-slate-800">{q.items.length} mặt hàng</span>
                          <div className="text-[11px] text-slate-500 truncate">
                            {q.items.map(i => `${i.productCode} (${i.quantity} ${i.unit})`).join(', ')}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {q.assignedStaffName ? (
                            <div>
                              <span className="font-bold text-slate-800 block">{q.assignedStaffName}</span>
                              {q.assignedStaffPhone && (
                                <span className="text-[11px] font-mono text-blue-700">{q.assignedStaffPhone}</span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400">Chưa phân công</span>
                          )}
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
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => openQuotationModal(q)}
                              className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-600 hover:text-white text-blue-700 rounded-lg font-bold text-xs transition flex items-center gap-1 cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Báo giá</span>
                            </button>

                            <button
                              onClick={() => handleDeleteQuotation(q.id, q.requestCode)}
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg transition cursor-pointer"
                              title="Xóa báo giá"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Quotation Detail & Customer Reply Modal */}
          {selectedQuotation && (
            <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-8 space-y-5 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-start border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-extrabold text-blue-700 text-lg">{selectedQuotation.requestCode}</span>
                      {selectedQuotation.isUrgent && (
                        <span className="px-2 py-0.5 bg-rose-600 text-white text-xs font-black rounded">BÁO GIÁ GẤP</span>
                      )}
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusMap[selectedQuotation.status]?.color}`}>
                        {statusMap[selectedQuotation.status]?.label}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Tiếp nhận: {new Date(selectedQuotation.createdAt).toLocaleString('vi-VN')}
                      {selectedQuotation.assignedStaffName && ` • NV phụ trách: ${selectedQuotation.assignedStaffName} (${selectedQuotation.assignedStaffPhone || ''})`}
                    </p>
                  </div>

                  <button
                    onClick={() => setSelectedQuotation(null)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Customer Info */}
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 block">Khách hàng:</span>
                    <strong className="text-slate-900">{selectedQuotation.customerName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Doanh nghiệp:</span>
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
                    <span className="text-slate-500 block">Địa chỉ:</span>
                    <strong className="text-slate-900">{selectedQuotation.address}</strong>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-500 block">Yêu cầu kỹ thuật / Ghi chú:</span>
                    <p className="text-slate-800">
                      {selectedQuotation.technicalRequirements || 'Tiêu chuẩn chung'}{' '}
                      {selectedQuotation.additionalNotes ? `— ${selectedQuotation.additionalNotes}` : ''}
                    </p>
                  </div>
                </div>

                {/* Products */}
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
                  {selectedQuotation.items.map(item => (
                    <div key={item.id} className="p-3 bg-white flex justify-between items-center gap-2">
                      <div>
                        <span className="font-mono font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded text-[11px]">
                          {item.productCode}
                        </span>
                        <span className="font-bold text-slate-900 ml-2">{item.productName}</span>
                        <span className="text-slate-500 ml-2">({item.packagingType})</span>
                      </div>
                      <span className="text-sm font-extrabold text-blue-800 tabular-nums">
                        {item.quantity} {item.unit}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Quick Status Buttons */}
                <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                  <span className="font-bold text-xs text-slate-800 block">Chuyển nhanh trạng thái:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {(['moi_tiep_nhan', 'dang_xu_ly', 'da_lien_he', 'da_gui_bao_gia', 'da_hoan_thanh', 'da_huy'] as QuotationStatus[]).map(st => (
                      <button
                        key={st}
                        onClick={() => handleUpdateStatus(selectedQuotation.id, st)}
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

                {/* Reply & Notify Customer Form (Never throws SMTP alert errors) */}
                <div className="p-5 bg-blue-50/70 rounded-2xl border border-blue-200 space-y-3 text-xs">
                  <div className="font-extrabold text-blue-950 flex items-center gap-2">
                    <Send className="w-4 h-4 text-blue-600" />
                    <span>Gửi Phản Hồi Báo Giá Tới Khách Hàng (Thông báo Tài khoản + Email)</span>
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
                    <label className="block font-bold text-slate-800 mb-1">Nội dung báo giá gửi cho khách hàng:</label>
                    <textarea
                      rows={3}
                      value={adminReplyDraft}
                      onChange={e => setAdminReplyDraft(e.target.value)}
                      placeholder="Nhập đơn giá chi tiết, chiết khấu, tiến độ giao hàng..."
                      className="w-full bg-white border border-slate-300 rounded-xl p-3 text-xs text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Ghi chú nội bộ (chỉ Admin xem):</label>
                    <input
                      type="text"
                      value={internalNoteDraft}
                      onChange={e => setInternalNoteDraft(e.target.value)}
                      placeholder="Ghi chú nội bộ kinh doanh..."
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800"
                    />
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      onClick={() => handleSendQuotationReply(selectedQuotation.id)}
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
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: PRODUCT MANAGEMENT */}
      {/* ========================================================================= */}
      {activeTab === 'products' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-200">
            <div>
              <h2 className="font-extrabold text-sm text-slate-900">Quản Lý Sản Phẩm Hút Ẩm</h2>
              <p className="text-xs text-slate-500">Thêm mới, chỉnh sửa đơn giá và trạng thái tồn kho</p>
            </div>
            <button
              onClick={() => {
                setEditingProduct({
                  name: '',
                  code: '',
                  categoryId: categories[0]?.id || 'cat-1',
                  shortDescription: '',
                  description: '',
                  imageUrl: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=800&q=80',
                  basePrice: 28000,
                  priceUnit: 'kg',
                  stockStatus: 'in_stock',
                  stockQuantityNote: 'Sẵn hàng kho',
                  isFeatured: false,
                  isActive: true,
                  specs: [{ property: 'Hàm lượng SiO2', value: '≥ 99.2%' }],
                  packaging: [{ size: 'Bao 25kg', material: 'Bao PP dệt có lót PE', packingType: 'Bao nguyên kiện' }],
                  applications: ['May mặc, da giày, linh kiện điện tử'],
                  advantages: ['Hút ẩm nhanh, không độc hại'],
                  storageInstructions: 'Bảo quản nơi khô ráo thoáng mát.',
                });
                setIsProductModalOpen(true);
              }}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm Sản Phẩm Mới</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white uppercase text-[11px] font-bold">
                    <th className="py-3 px-4">Mã SP</th>
                    <th className="py-3 px-4">Tên Sản Phẩm</th>
                    <th className="py-3 px-4">Danh Mục</th>
                    <th className="py-3 px-4">Đơn Giá</th>
                    <th className="py-3 px-4">Kho Hàng</th>
                    <th className="py-3 px-4 text-center">Thao Tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map(p => (
                    <tr key={p.id} className="hover:bg-slate-50 transition">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <img src={p.imageUrl} alt="" className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0" />
                          <span className="font-mono font-bold text-blue-700 text-[11px]">{p.code}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900 max-w-xs">
                        <div className="truncate">{p.name}</div>
                        {!p.isActive && (
                          <span className="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.2 rounded font-semibold">
                            Đang tạm ngưng
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{p.categoryName}</td>
                      <td className="py-3 px-4 font-bold text-blue-700 tabular-nums whitespace-nowrap">
                        {p.basePrice ? `${new Intl.NumberFormat('vi-VN').format(p.basePrice)} đ / ${p.priceUnit}` : 'Liên hệ'}
                      </td>
                      <td className="py-3 px-4 text-emerald-700 font-semibold">{p.stockQuantityNote}</td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => {
                              setEditingProduct(p);
                              setIsProductModalOpen(true);
                            }}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition cursor-pointer"
                            title="Sửa sản phẩm"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleToggleProductActive(p)}
                            className={`px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                              p.isActive ? 'text-amber-700 hover:bg-amber-50' : 'text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            {p.isActive ? 'Tạm ngưng' : 'Mở bán'}
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(p.id, p.name)}
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {isProductModalOpen && editingProduct && (
            <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-4 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                  <h3 className="font-extrabold text-base text-slate-900">
                    {editingProduct.id ? 'Chỉnh Sửa Sản Phẩm' : 'Thêm Sản Phẩm Mới'}
                  </h3>
                  <button onClick={() => setIsProductModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-800 mb-1">Mã sản phẩm:</label>
                      <input
                        type="text"
                        required
                        value={editingProduct.code || ''}
                        onChange={e => setEditingProduct({ ...editingProduct, code: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-800 mb-1">Danh mục:</label>
                      <select
                        value={editingProduct.categoryId || ''}
                        onChange={e => setEditingProduct({ ...editingProduct, categoryId: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                      >
                        {categories.map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-800 mb-1">Tên đầy đủ sản phẩm:</label>
                      <input
                        type="text"
                        required
                        value={editingProduct.name || ''}
                        onChange={e => setEditingProduct({ ...editingProduct, name: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-800 mb-1">Đường dẫn ảnh (URL):</label>
                      <input
                        type="url"
                        required
                        value={editingProduct.imageUrl || ''}
                        onChange={e => setEditingProduct({ ...editingProduct, imageUrl: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-800 mb-1">Đơn giá (VNĐ):</label>
                      <input
                        type="number"
                        value={editingProduct.basePrice ?? ''}
                        onChange={e => setEditingProduct({ ...editingProduct, basePrice: e.target.value ? parseFloat(e.target.value) : null })}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-800 mb-1">Đơn vị tính:</label>
                      <input
                        type="text"
                        value={editingProduct.priceUnit || 'kg'}
                        onChange={e => setEditingProduct({ ...editingProduct, priceUnit: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-800 mb-1">Mô tả ngắn:</label>
                      <input
                        type="text"
                        value={editingProduct.shortDescription || ''}
                        onChange={e => setEditingProduct({ ...editingProduct, shortDescription: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-800 mb-1">Mô tả chi tiết:</label>
                      <textarea
                        rows={3}
                        value={editingProduct.description || ''}
                        onChange={e => setEditingProduct({ ...editingProduct, description: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="featCheck"
                        checked={!!editingProduct.isFeatured}
                        onChange={e => setEditingProduct({ ...editingProduct, isFeatured: e.target.checked })}
                      />
                      <label htmlFor="featCheck" className="font-bold text-slate-800">
                        Hiển thị nổi bật trang chủ
                      </label>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setIsProductModalOpen(false)}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold cursor-pointer"
                    >
                      Hủy bỏ
                    </button>
                    <button type="submit" className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow cursor-pointer">
                      Lưu Sản Phẩm
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: CATEGORY MANAGEMENT */}
      {/* ========================================================================= */}
      {activeTab === 'categories' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-200">
            <div>
              <h2 className="font-extrabold text-sm text-slate-900">Quản Lý Danh Mục Hàng Hóa</h2>
              <p className="text-xs text-slate-500">Thêm mới, đổi tên và sắp xếp thứ tự hiển thị</p>
            </div>
            <button
              onClick={() => {
                setEditingCategory({ name: '', description: '', orderIndex: categories.length + 1, isActive: true });
                setIsCategoryModalOpen(true);
              }}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm Danh Mục</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {categories.map(c => (
              <div key={c.id} className="p-4 bg-white rounded-2xl border border-slate-200 flex justify-between items-start gap-4 shadow-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-slate-900">{c.name}</span>
                    <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded">Thứ tự: {c.orderIndex}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{c.description}</p>
                  <div className="text-[11px] text-blue-600 font-semibold mt-2">{c.productCount || 0} sản phẩm</div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setEditingCategory(c);
                      setIsCategoryModalOpen(true);
                    }}
                    className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteCategory(c.id, c.name)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {isCategoryModalOpen && editingCategory && (
            <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200">
                <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                  <h3 className="font-extrabold text-sm text-slate-900">
                    {editingCategory.id ? 'Sửa Danh Mục' : 'Thêm Danh Mục Mới'}
                  </h3>
                  <button onClick={() => setIsCategoryModalOpen(false)} className="cursor-pointer">
                    <X className="w-5 h-5 text-slate-400" />
                  </button>
                </div>
                <form onSubmit={handleSaveCategory} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Tên danh mục:</label>
                    <input
                      type="text"
                      required
                      value={editingCategory.name || ''}
                      onChange={e => setEditingCategory({ ...editingCategory, name: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Mô tả ngắn:</label>
                    <textarea
                      rows={2}
                      value={editingCategory.description || ''}
                      onChange={e => setEditingCategory({ ...editingCategory, description: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Thứ tự:</label>
                    <input
                      type="number"
                      value={editingCategory.orderIndex || 1}
                      onChange={e => setEditingCategory({ ...editingCategory, orderIndex: parseInt(e.target.value) || 1 })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={() => setIsCategoryModalOpen(false)} className="px-4 py-2 bg-slate-100 rounded-xl font-bold cursor-pointer">
                      Hủy
                    </button>
                    <button type="submit" className="px-5 py-2 bg-blue-600 text-white rounded-xl font-bold cursor-pointer">
                      Lưu Danh Mục
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: SALES STAFF PHONE ROUTING & DISPATCH NOTIFICATIONS */}
      {/* ========================================================================= */}
      {activeTab === 'staff' && (
        <div className="space-y-6">
          {/* Staff Directory CRUD */}
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-blue-600" />
                  <span>Nhân Viên Kinh Doanh Tiếp Nhận Báo Giá Qua Số Điện Thoại</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Khách hàng có thể chọn trực tiếp nhân viên và SĐT tương ứng khi gửi báo giá. Hệ thống tự động gửi thông báo điều phối ngay tới SĐT nhân viên đó.
                </p>
              </div>
              <button
                onClick={() => {
                  setEditingStaff({
                    fullName: '',
                    roleTitle: 'Chuyên viên Báo giá Doanh nghiệp',
                    phoneNumber: '',
                    region: 'Toàn quốc',
                    email: '',
                    isActive: true,
                    isDefault: false,
                  });
                  setIsStaffModalOpen(true);
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm SĐT Nhân Viên</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              {staffList.map(st => (
                <div
                  key={st.id}
                  className={`p-4 rounded-2xl border space-y-2.5 flex flex-col justify-between ${
                    st.isActive ? 'bg-slate-50 border-slate-200' : 'bg-slate-100 border-slate-200 opacity-60'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5 flex-wrap">
                          <span>{st.fullName}</span>
                          {st.isDefault && (
                            <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-bold">Mặc định</span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600">{st.roleTitle}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => {
                            setEditingStaff(st);
                            setIsStaffModalOpen(true);
                          }}
                          className="p-1.5 text-blue-600 hover:bg-blue-100 rounded-lg cursor-pointer"
                          title="Chỉnh sửa nhân viên"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteStaff(st.id, st.fullName)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                          title="Xóa nhân viên"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="font-mono font-bold text-blue-700 flex items-center gap-1.5">
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>{st.phoneNumber}</span>
                    </div>
                    <p className="text-[11px] text-slate-500">Khu vực: {st.region}</p>
                  </div>

                  <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500 font-medium">
                      {quotations.filter(q => q.assignedStaffId === st.id).length} đơn BG
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setResetPassValue('NamViet@123');
                        setResetPassModal({
                          staffId: st.id,
                          fullName: st.fullName,
                          phoneNumber: st.phoneNumber,
                        });
                      }}
                      className="px-2.5 py-1 bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-300 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Key className="w-3 h-3" />
                      <span>Đặt lại MK</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Live Logs: Staff Phone Dispatch & Admin Alerts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Staff Phone Dispatch Log */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 space-y-3 text-xs">
              <h3 className="font-extrabold text-slate-900 border-b border-slate-100 pb-2.5 flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-emerald-600" />
                <span>Nhật Ký Điều Phối Tới SĐT Nhân Viên ({staffNotifications.length})</span>
              </h3>
              {staffNotifications.length === 0 ? (
                <p className="py-8 text-center text-slate-400">Chưa có thông báo điều phối SĐT nào.</p>
              ) : (
                <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                  {staffNotifications.map(n => (
                    <div key={n.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">{n.title}</span>
                        <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          SĐT: {n.recipientPhone}
                        </span>
                      </div>
                      <p className="text-slate-600 leading-relaxed">{n.message}</p>
                      <div className="text-[10px] text-slate-400 flex justify-between">
                        <span>Trạng thái gửi: {n.channelStatus.phoneDispatch === 'dispatched' ? 'Đã đẩy webhook SĐT' : 'Đã ghi log tức thời'}</span>
                        <span>{new Date(n.createdAt).toLocaleString('vi-VN')}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Admin Notification Center */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h3 className="font-extrabold text-slate-900 flex items-center gap-2">
                  <Bell className="w-4 h-4 text-rose-600" />
                  <span>Thông Báo Khẩn & Đơn Hàng Mới ({adminNotifications.length})</span>
                </h3>
                {unreadAdminCount > 0 && (
                  <button onClick={handleMarkAdminNotifsRead} className="text-blue-600 font-bold hover:underline cursor-pointer">
                    Đánh dấu đã đọc hết
                  </button>
                )}
              </div>
              {adminNotifications.length === 0 ? (
                <p className="py-8 text-center text-slate-400">Chưa có thông báo quản trị nào.</p>
              ) : (
                <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                  {adminNotifications.map(n => (
                    <div
                      key={n.id}
                      className={`p-3 rounded-xl border space-y-1 ${
                        n.isRead ? 'bg-white border-slate-200' : 'bg-rose-50/70 border-rose-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">{n.title}</span>
                        <span className="text-[10px] text-slate-400">{new Date(n.createdAt).toLocaleString('vi-VN')}</span>
                      </div>
                      <p className="text-slate-700 leading-relaxed">{n.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Staff Edit/Create Modal */}
          {isStaffModalOpen && editingStaff && (
            <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200 text-xs">
                <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                  <h3 className="font-extrabold text-sm text-slate-900">
                    {editingStaff.id ? 'Cập Nhật Nhân Viên Báo Giá' : 'Thêm Nhân Viên Báo Giá Mới'}
                  </h3>
                  <button onClick={() => setIsStaffModalOpen(false)} className="cursor-pointer">
                    <X className="w-5 h-5 text-slate-400" />
                  </button>
                </div>
                <form onSubmit={handleSaveStaff} className="space-y-3">
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Họ và tên nhân viên:</label>
                    <input
                      type="text"
                      required
                      value={editingStaff.fullName || ''}
                      onChange={e => setEditingStaff({ ...editingStaff, fullName: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Số điện thoại nhận thông báo & Zalo:</label>
                    <input
                      type="tel"
                      required
                      value={editingStaff.phoneNumber || ''}
                      onChange={e => setEditingStaff({ ...editingStaff, phoneNumber: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Chức danh:</label>
                    <input
                      type="text"
                      value={editingStaff.roleTitle || ''}
                      onChange={e => setEditingStaff({ ...editingStaff, roleTitle: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Khu vực phụ trách:</label>
                    <input
                      type="text"
                      value={editingStaff.region || ''}
                      onChange={e => setEditingStaff({ ...editingStaff, region: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                    />
                  </div>
                  {!editingStaff.id && (
                    <div>
                      <label className="block font-bold text-slate-800 mb-1">
                        Mật khẩu cổng nhân viên (Mặc định: NamViet@123):
                      </label>
                      <input
                        type="text"
                        placeholder="NamViet@123"
                        value={editingStaff.password || ''}
                        onChange={e => setEditingStaff({ ...editingStaff, password: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono"
                      />
                    </div>
                  )}
                  <div className="flex items-center gap-4 pt-1">
                    <label className="flex items-center gap-2 font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingStaff.isActive !== false}
                        onChange={e => setEditingStaff({ ...editingStaff, isActive: e.target.checked })}
                      />
                      <span>Đang hoạt động</span>
                    </label>
                    <label className="flex items-center gap-2 font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!editingStaff.isDefault}
                        onChange={e => setEditingStaff({ ...editingStaff, isDefault: e.target.checked })}
                      />
                      <span>Đặt làm mặc định</span>
                    </label>
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={() => setIsStaffModalOpen(false)} className="px-4 py-2 bg-slate-100 rounded-xl font-bold cursor-pointer">
                      Hủy
                    </button>
                    <button type="submit" className="px-5 py-2 bg-blue-600 text-white rounded-xl font-bold cursor-pointer">
                      Lưu Nhân Viên
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Admin Reset Staff Password Modal */}
          {resetPassModal && (
            <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl border border-slate-200 text-xs">
                <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                  <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5">
                    <Key className="w-4 h-4 text-blue-600" />
                    <span>Đặt Lại Mật Khẩu Nhân Viên</span>
                  </h3>
                  <button onClick={() => setResetPassModal(null)} className="cursor-pointer text-slate-400">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <p className="text-slate-600">
                  Nhân viên: <strong className="text-slate-900">{resetPassModal.fullName}</strong> ({resetPassModal.phoneNumber})
                </p>
                <form onSubmit={handleResetStaffPassword} className="space-y-3">
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Mật khẩu mới (tối thiểu 6 ký tự):</label>
                    <input
                      type="text"
                      required
                      minLength={6}
                      value={resetPassValue}
                      onChange={e => setResetPassValue(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono font-bold text-slate-900"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setResetPassModal(null)}
                      className="px-4 py-2 bg-slate-100 rounded-xl font-bold cursor-pointer"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      disabled={resettingPass}
                      className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold cursor-pointer"
                    >
                      {resettingPass ? 'Đang lưu...' : 'Lưu Mật Khẩu Mới'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: ACCOUNT PASSWORD & OPERATIONAL CONTACT / VIETQR SETTINGS */}
      {/* ========================================================================= */}
      {activeTab === 'account' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start text-xs">
          {/* Operational Bank QR & Contact Settings */}
          {company && (
            <form
              onSubmit={handleSaveOperationalSettings}
              className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <QrCode className="w-4 h-4 text-blue-600" />
                    <span>Tài Khoản Ngân Hàng VietQR & Thông Tin Liên Hệ</span>
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Cấu hình số tài khoản nhận thanh toán QR tự động khớp số tiền và Hotline/Email công ty
                  </p>
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Lưu Cấu Hình</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Ngân hàng nhận tiền:</label>
                  <input
                    type="text"
                    value={company.bankName || ''}
                    onChange={e => setCompany({ ...company, bankName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Mã BIN VietQR (VD: 970407 Techcombank):</label>
                  <input
                    type="text"
                    value={company.bankBin || ''}
                    onChange={e => setCompany({ ...company, bankBin: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Số tài khoản công ty:</label>
                  <input
                    type="text"
                    value={company.bankAccountNo || ''}
                    onChange={e => setCompany({ ...company, bankAccountNo: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono font-bold text-blue-700"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Tên chủ tài khoản (Không dấu):</label>
                  <input
                    type="text"
                    value={company.bankAccountName || ''}
                    onChange={e => setCompany({ ...company, bankAccountName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Hotline công ty:</label>
                  <input
                    type="text"
                    value={company.hotline}
                    onChange={e => setCompany({ ...company, hotline: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Email kinh doanh:</label>
                  <input
                    type="email"
                    value={company.salesEmail}
                    onChange={e => setCompany({ ...company, salesEmail: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Mã số thuế:</label>
                  <input
                    type="text"
                    value={company.taxCode}
                    onChange={e => setCompany({ ...company, taxCode: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Thời gian hoạt động:</label>
                  <input
                    type="text"
                    value={company.businessHours}
                    onChange={e => setCompany({ ...company, businessHours: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-800 mb-1">Địa chỉ kho TP.HCM & Kho Hà Nội:</label>
                  <textarea
                    rows={2}
                    value={company.factoryAddress}
                    onChange={e => setCompany({ ...company, factoryAddress: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
              </div>
            </form>
          )}

          {/* Change Admin Password */}
          <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-2">
              Đổi Mật Khẩu Quản Trị Viên
            </h2>

            {passMessage && (
              <div
                className={`p-3 rounded-xl border ${
                  passMessage.success
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                {passMessage.text}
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
                <label className="block font-bold text-slate-800 mb-1">Mật khẩu mới (Tối thiểu 6 ký tự):</label>
                <input
                  type="password"
                  required
                  value={newPass}
                  onChange={e => setNewPass(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-slate-900 hover:bg-blue-700 text-white font-bold rounded-xl shadow transition cursor-pointer"
              >
                Cập Nhật Mật Khẩu
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Inline Confirmation Modal (Replaces window.confirm) */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs">
            <h3 className="text-sm font-extrabold text-slate-900">{confirmModal.title}</h3>
            <p className="text-slate-600 leading-relaxed">{confirmModal.message}</p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
              >
                Hủy
              </button>
              <button
                onClick={async () => {
                  const fn = confirmModal.onConfirm;
                  setConfirmModal(null);
                  await fn();
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl cursor-pointer"
              >
                Xác Nhận Xóa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
