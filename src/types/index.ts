/**
 * Shared Type Definitions for Nam Viet Desiccant E-Commerce Platform
 */

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  iconName?: string;
  orderIndex: number;
  isActive: boolean;
  productCount?: number;
}

export interface TechnicalSpec {
  property: string;
  value: string;
}

export interface PackagingOption {
  size: string;
  material: string;
  packingType: string;
}

export interface ProductPriceTier {
  id: string;
  productId: string;
  tierName: string; // "Bán lẻ", "Bán sỉ (Đại lý)", "Đơn hàng dự án / Container"
  minQuantity: number;
  maxQuantity?: number;
  unit: string; // "kg", "bao 25kg", "thùng", "tấn", "gói"
  price: number | null; // null if "Liên hệ để nhận báo giá"
  formattedPrice?: string;
  note?: string;
}

export interface Product {
  id: string;
  code: string; // e.g. "NV-SG-01"
  name: string;
  slug: string;
  categoryId: string;
  categoryName?: string;
  description: string;
  shortDescription: string;
  imageUrl: string;
  additionalImages?: string[];
  specs: TechnicalSpec[];
  packaging: PackagingOption[];
  applications: string[];
  advantages: string[];
  storageInstructions: string;
  basePrice: number | null; // null if contact for price
  priceUnit: string; // "kg", "gói", "bao"
  stockStatus: 'in_stock' | 'low_stock' | 'out_of_stock' | 'made_to_order';
  stockQuantityNote: string;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type QuotationStatus =
  | 'moi_tiep_nhan' // Mới tiếp nhận
  | 'dang_xu_ly' // Đang xử lý
  | 'da_lien_he' // Đã liên hệ khách hàng
  | 'da_gui_bao_gia' // Đã gửi báo giá
  | 'da_hoan_thanh' // Đã hoàn thành
  | 'da_huy'; // Đã hủy

export interface QuotationItem {
  id: string;
  productId: string;
  productCode: string;
  productName: string;
  packagingType?: string;
  quantity: number;
  unit: 'kg' | 'bao' | 'thùng' | 'kiện' | 'tấn' | 'gói' | 'dây' | 'thẻ';
  targetPrice?: number;
  note?: string;
}

export interface SalesStaff {
  id: string;
  fullName: string;
  roleTitle: string;
  phoneNumber: string;
  zaloUrl?: string;
  email?: string;
  region: string;
  isActive: boolean;
  isDefault?: boolean;
}

export interface QuotationRequest {
  id: string;
  requestCode: string; // e.g. "NV-202611-1042"
  customerId?: string;
  customerName: string;
  companyName: string;
  phoneNumber: string;
  email: string;
  address: string;
  intendedUse: string; // Mục đích sử dụng (Xuất khẩu, Da giày, Điện tử, Nông sản, ...)
  technicalRequirements?: string;
  additionalNotes?: string;
  attachmentName?: string;
  isUrgent?: boolean;
  assignedStaffId?: string;
  assignedStaffName?: string;
  assignedStaffPhone?: string;
  items: QuotationItem[];
  status: QuotationStatus;
  statusHistory?: { status: QuotationStatus; changedAt: string; note?: string }[];
  internalNotes?: string;
  adminReplyNote?: string;
  quotedTotalAmount?: number | null;
  quotedAt?: string;
  assignedStaff?: string;
  staffNotifiedAt?: string;
  customerNotifiedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyInfo {
  companyName: string;
  brandName: string;
  logoUrl?: string;
  taxCode: string;
  headquarters: string;
  factoryAddress: string;
  hotline: string;
  businessPhone: string;
  salesEmail: string;
  technicalEmail: string;
  businessHours: string;
  website: string;
  zaloPhone: string;
  zaloUrl: string;
  messengerUrl: string;
  facebookUrl: string;
  googleMapsEmbed: string;
  bankName?: string;
  bankCode?: string;
  bankBin?: string;
  bankAccountNo?: string;
  bankAccountName?: string;
  introTitle: string;
  introText: string;
  vision: string;
  mission: string;
  coreValues: { title: string; desc: string }[];
  qualityCommitment: string[];
  factoryCapacity: string;
  experienceYearsNote: string;
  advantages: { id: string; title: string; desc: string; icon: string }[];
}

export interface CustomerTestimonial {
  id: string;
  customerName: string;
  companyName: string;
  position: string;
  industry: string;
  feedback: string;
  rating: number;
  isDisplayed: boolean;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  fullName: string;
  companyName?: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  status: 'unread' | 'read' | 'replied';
  createdAt: string;
}

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: 'super_admin' | 'sales_manager' | 'staff';
  lastLogin?: string;
  createdAt: string;
}

export interface CustomerUser {
  id: string;
  fullName: string;
  phoneNumber: string;
  email: string;
  companyName?: string;
  taxCode?: string;
  address?: string;
  lastLogin?: string;
  createdAt: string;
}

export type OrderStatus =
  | 'cho_xac_nhan'
  | 'da_xac_nhan'
  | 'dang_giao_hang'
  | 'da_giao_hang'
  | 'da_huy';

export type PaymentMethod =
  | 'cod'
  | 'bank_transfer'
  | 'company_invoice';

export type PaymentStatus =
  | 'chua_thanh_toan'
  | 'cho_thanh_toan'
  | 'da_thanh_toan';

export interface OrderItem {
  id: string;
  productId: string;
  productCode: string;
  productName: string;
  imageUrl: string;
  packagingType?: string;
  price: number;
  quantity: number;
  unit: string;
  lineTotal: number;
}

export interface CustomerOrder {
  id: string;
  orderCode: string; // e.g. "NV-DH-202611-1001"
  customerId?: string;
  customerName: string;
  phoneNumber: string;
  email?: string;
  companyName?: string;
  taxCode?: string;
  address: string;
  notes?: string;
  paymentMethod: PaymentMethod;
  paymentStatus?: PaymentStatus;
  isPaid: boolean;
  paidAt?: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  discount: number;
  totalAmount: number;
  statusHistory?: { status: OrderStatus; changedAt: string; note?: string }[];
  internalNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  recipientType: 'customer' | 'staff' | 'admin';
  recipientId?: string;
  recipientPhone?: string;
  recipientEmail?: string;
  title: string;
  message: string;
  type:
    | 'quotation_new'
    | 'quotation_urgent'
    | 'quotation_replied'
    | 'order_new'
    | 'order_paid'
    | 'order_status';
  relatedId?: string;
  relatedCode?: string;
  isRead: boolean;
  channelStatus: {
    inApp: boolean;
    email: 'sent' | 'logged' | 'skipped' | 'failed';
    emailNote?: string;
    phoneDispatch: 'dispatched' | 'logged';
  };
  createdAt: string;
}

export interface PaymentQRResponse {
  orderId: string;
  orderCode: string;
  amount: number;
  bankName: string;
  bankCode: string;
  bankBin: string;
  accountNo: string;
  accountName: string;
  transferContent: string;
  vietqrImageUrl: string;
  qrDataUrl: string;
  emvPayload: string;
}

export interface DashboardSummary {
  totalProducts: number;
  activeProducts: number;
  totalCategories: number;
  newQuotations: number;
  urgentQuotations: number;
  processingQuotations: number;
  completedQuotations: number;
  totalQuotations: number;
  totalContactMessages: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  totalRevenue: number;
  unreadAdminNotifications: number;
  recentQuotations: QuotationRequest[];
  recentOrders?: CustomerOrder[];
}
