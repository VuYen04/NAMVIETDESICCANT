/**
 * Frontend API Client for Nam Viet Desiccant
 * - Supports VITE_API_URL prefix for production deployments
 * - Safe JSON parsing and friendly Vietnamese error messages
 */

import type {
  Category,
  Product,
  ProductPriceTier,
  QuotationRequest,
  QuotationStatus,
  CompanyInfo,
  CustomerTestimonial,
  ContactMessage,
  AdminUser,
  CustomerUser,
  SalesStaff,
  NotificationItem,
  PaymentQRResponse,
  DashboardSummary,
  CustomerOrder,
  OrderStatus,
  PaymentMethod,
} from '../types/index.ts';

const RAW_API_BASE = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
export const API_BASE = RAW_API_BASE
  ? (RAW_API_BASE.endsWith('/api') ? RAW_API_BASE : `${RAW_API_BASE}/api`)
  : '/api';

const FRIENDLY_NETWORK_ERROR = 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng hoặc thử lại sau.';
const FRIENDLY_SERVER_ERROR = 'Hệ thống đang tạm gián đoạn. Vui lòng thử lại sau ít phút.';
const FRIENDLY_BAD_RESPONSE = 'Máy chủ phản hồi không hợp lệ. Vui lòng thử lại sau hoặc liên hệ Nam Việt để được hỗ trợ.';

function buildApiUrl(path: string): string {
  if (!path) return API_BASE;
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE}${normalized}`;
}

function isJsonContentType(contentType: string | null): boolean {
  const value = (contentType || '').split(';', 1)[0].trim().toLowerCase();
  return value === 'application/json' || value.endsWith('+json');
}

async function parseResponseBody(response: Response): Promise<any> {
  const contentType = response.headers.get('content-type');
  const text = await response.text();
  if (!text) return null;

  if (isJsonContentType(contentType)) {
    try {
      return JSON.parse(text);
    } catch {
      throw new Error(FRIENDLY_BAD_RESPONSE);
    }
  }

  // Some servers omit content-type; try JSON first.
  try {
    return JSON.parse(text);
  } catch {
    if (!response.ok) {
      if (response.status === 404) throw new Error('Không tìm thấy dịch vụ yêu cầu. Vui lòng thử lại sau.');
      if (response.status >= 500) throw new Error(FRIENDLY_SERVER_ERROR);
      throw new Error(FRIENDLY_BAD_RESPONSE);
    }
    throw new Error(FRIENDLY_BAD_RESPONSE);
  }
}

function extractErrorMessage(payload: any, fallback: string): string {
  if (!payload) return fallback;
  if (typeof payload === 'string' && payload.trim()) return payload;
  if (typeof payload.message === 'string' && payload.message.trim()) return payload.message;
  if (typeof payload.error === 'string' && payload.error.trim()) return payload.error;
  if (typeof payload.title === 'string' && payload.title.trim()) return payload.title;
  // ASP.NET validation problem details
  if (payload.errors && typeof payload.errors === 'object') {
    const first = Object.values(payload.errors as Record<string, unknown>)
      .flatMap((v) => (Array.isArray(v) ? v : [v]))
      .find((x) => typeof x === 'string' && (x as string).trim());
    if (typeof first === 'string') return first;
  }
  return fallback;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(buildApiUrl(path), init);
  } catch (err) {
    console.error('API network error:', err);
    throw new Error(FRIENDLY_NETWORK_ERROR);
  }

  const payload = await parseResponseBody(response);

  if (!response.ok) {
    const msg = extractErrorMessage(
      payload,
      response.status >= 500 ? FRIENDLY_SERVER_ERROR : `Yêu cầu không thành công (mã ${response.status}).`
    );
    const error = new Error(msg) as Error & { status?: number; payload?: any };
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return (payload ?? ({} as T)) as T;
}

async function requestResult<T>(path: string, init?: RequestInit): Promise<{ ok: boolean; data: T | null; message?: string; status?: number; raw?: any }> {
  try {
    const data = await request<T>(path, init);
    return { ok: true, data, raw: data };
  } catch (err: any) {
    return { ok: false, data: null, message: err?.message || FRIENDLY_SERVER_ERROR, status: err?.status, raw: err?.payload };
  }
}

function getStoredCustomerToken(): string | null {
  try { return localStorage.getItem('namviet_customer_token'); } catch { return null; }
}
function getStoredAdminToken(): string | null {
  try { return localStorage.getItem('namviet_admin_token') || localStorage.getItem('namviet_token'); } catch { return null; }
}
function getStoredStaffToken(): string | null {
  try { return localStorage.getItem('namviet_staff_token'); } catch { return null; }
}

function adminHeaders(json = true): Record<string, string> {
  const token = getStoredAdminToken();
  return { ...(json ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}
function staffHeaders(json = true, overrideToken?: string): Record<string, string> {
  const token = overrideToken || getStoredStaffToken();
  return { ...(json ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}
function anyAuthHeaders(json = true): Record<string, string> {
  const token = getStoredCustomerToken() || getStoredAdminToken() || getStoredStaffToken();
  return { ...(json ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

function normalizeList<T>(payload: any): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && Array.isArray(payload.data)) return payload.data as T[];
  if (payload && Array.isArray(payload.items)) return payload.items as T[];
  if (payload && Array.isArray(payload.results)) return payload.results as T[];
  return [];
}
function normalizeObject<T>(payload: any): T {
  if (payload && typeof payload === 'object' && payload.data && !Array.isArray(payload.data)) return payload.data as T;
  return payload as T;
}

export const api = {
  // Admin Auth
  async login(email: string, password: string): Promise<{ success: boolean; token?: string; user?: AdminUser; message?: string }> {
    const r = await requestResult<any>('/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
    if (!r.ok) return { success: false, message: r.message };
    const d = r.data || {};
    return { success: d.success !== false, token: d.token, user: d.user, message: d.message };
  },
  async getMe(token: string): Promise<{ success: boolean; user?: AdminUser; message?: string }> {
    const r = await requestResult<any>('/auth/me', { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) return { success: false, message: r.message };
    const d = r.data || {};
    return { success: d.success !== false, user: d.user, message: d.message };
  },
  async logout(token: string): Promise<void> {
    await requestResult('/auth/logout', { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
  },
  async changePassword(token: string, oldPassword: string, newPassword: string) {
    const r = await requestResult<any>('/auth/change-password', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ oldPassword, newPassword }) });
    if (!r.ok) return { success: false, message: r.message };
    return r.data || { success: true };
  },

  // Customer Auth
  async registerCustomer(payload: { fullName: string; phoneNumber: string; email: string; password: string; companyName?: string; taxCode?: string; address?: string; }): Promise<{ success: boolean; token?: string; user?: CustomerUser; message?: string }> {
    const r = await requestResult<any>('/customer-auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (!r.ok) return { success: false, message: r.message };
    const d = r.data || {};
    return { success: d.success !== false, token: d.token, user: d.user, message: d.message };
  },
  async loginCustomer(identifier: string, password: string): Promise<{ success: boolean; token?: string; user?: CustomerUser; message?: string }> {
    const r = await requestResult<any>('/customer-auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ identifier, password }) });
    if (!r.ok) return { success: false, message: r.message };
    const d = r.data || {};
    return { success: d.success !== false, token: d.token, user: d.user, message: d.message };
  },
  async getCustomerMe(token: string): Promise<{ success: boolean; user?: CustomerUser; message?: string }> {
    const r = await requestResult<any>('/customer-auth/me', { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) return { success: false, message: r.message };
    const d = r.data || {};
    return { success: d.success !== false, user: d.user, message: d.message };
  },
  async updateCustomerProfile(token: string, payload: Partial<CustomerUser>): Promise<{ success: boolean; user?: CustomerUser; message?: string }> {
    const r = await requestResult<any>('/customer-auth/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) });
    if (!r.ok) return { success: false, message: r.message };
    const d = r.data || {};
    return { success: d.success !== false, user: d.user, message: d.message };
  },
  async logoutCustomer(token: string): Promise<void> {
    await requestResult('/customer-auth/logout', { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
  },

  // Staff Auth
  async loginStaff(identifier: string, password: string): Promise<{ success: boolean; token?: string; staff?: SalesStaff; message?: string }> {
    const r = await requestResult<any>('/staff-auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ identifier, password }) });
    if (!r.ok) return { success: false, message: r.message };
    const d = r.data || {};
    return { success: d.success !== false, token: d.token, staff: d.staff, message: d.message };
  },
  async getStaffMe(token: string): Promise<{ success: boolean; staff?: SalesStaff; message?: string }> {
    const r = await requestResult<any>('/staff-auth/me', { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) return { success: false, message: r.message };
    const d = r.data || {};
    return { success: d.success !== false, staff: d.staff, message: d.message };
  },
  async logoutStaff(token: string): Promise<void> {
    await requestResult('/staff-auth/logout', { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
  },
  async changeStaffPassword(token: string, oldPassword: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    const r = await requestResult<any>('/staff-auth/change-password', { method: 'POST', headers: staffHeaders(true, token), body: JSON.stringify({ oldPassword, newPassword }) });
    if (!r.ok) return { success: false, message: r.message || 'Không thể đổi mật khẩu.' };
    const d = r.data || {};
    return { success: d.success !== false, message: d.message || 'Đổi mật khẩu thành công.' };
  },
  async resetStaffPassword(token: string, staffId: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    const r = await requestResult<any>(`/staff/${staffId}/reset-password`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ newPassword }) });
    if (!r.ok) return { success: false, message: r.message || 'Không thể đặt lại mật khẩu.' };
    const d = r.data || {};
    return { success: d.success !== false, message: d.message || 'Đã đặt lại mật khẩu.' };
  },

  async getStaffPortalQuotations(token?: string): Promise<QuotationRequest[]> {
    const d = await request<any>('/staff-portal/quotations', { headers: staffHeaders(false, token) });
    if (d && d.success === false) throw new Error(d.message || 'Không thể tải danh sách báo giá nhân viên.');
    return normalizeList<QuotationRequest>(d);
  },
  async getStaffPortalNotifications(token?: string): Promise<NotificationItem[]> {
    const d = await request<any>('/staff-portal/notifications', { headers: staffHeaders(false, token) });
    return normalizeList<NotificationItem>(d);
  },
  async updateStaffQuotationStatus(id: string, status: QuotationStatus, note?: string, token?: string): Promise<QuotationRequest> {
    const d = await request<any>(`/staff-portal/quotations/${id}/status`, { method: 'PUT', headers: staffHeaders(true, token), body: JSON.stringify({ status, note }) });
    if (d && d.success === false) throw new Error(d.message || 'Không thể cập nhật trạng thái báo giá.');
    return normalizeObject<QuotationRequest>(d);
  },
  async replyStaffQuotation(id: string, payload: { quotedTotalAmount?: number | null; adminReplyNote: string; internalNotes?: string; status?: QuotationStatus; }, token?: string): Promise<{ success: boolean; message: string; data?: QuotationRequest; notification?: NotificationItem; emailNote?: string; }> {
    const r = await requestResult<any>(`/staff-portal/quotations/${id}/reply`, { method: 'POST', headers: staffHeaders(true, token), body: JSON.stringify(payload) });
    if (!r.ok) return { success: false, message: r.message || 'Không thể gửi phản hồi báo giá.' };
    const d = r.data || {};
    return { success: d.success !== false, message: d.message || 'Đã gửi phản hồi báo giá.', data: d.data, notification: d.notification, emailNote: d.emailNote };
  },
  async markStaffNotificationRead(id: string, token?: string): Promise<boolean> {
    const r = await requestResult<any>(`/staff-portal/notifications/${id}/read`, { method: 'POST', headers: staffHeaders(false, token) });
    return !!(r.ok && (r.data?.success !== false));
  },
  async markAllStaffNotificationsRead(token?: string): Promise<boolean> {
    const r = await requestResult<any>('/staff-portal/notifications/read-all', { method: 'POST', headers: staffHeaders(false, token) });
    return !!(r.ok && (r.data?.success !== false));
  },

  // Staff management
  async getSalesStaff(all = false): Promise<SalesStaff[]> {
    const d = await request<any>(`/staff?all=${all}`, all ? { headers: adminHeaders(false) } : undefined);
    return normalizeList<SalesStaff>(d);
  },
  async createSalesStaff(_token: string, payload: Partial<SalesStaff> & { password?: string }): Promise<SalesStaff> {
    const d = await request<any>('/staff', { method: 'POST', headers: adminHeaders(), body: JSON.stringify(payload) });
    if (d?.success === false) throw new Error(d.message || 'Không thể thêm nhân viên.');
    return normalizeObject<SalesStaff>(d);
  },
  async updateSalesStaff(_token: string, id: string, payload: Partial<SalesStaff> & { password?: string }): Promise<SalesStaff> {
    const d = await request<any>(`/staff/${id}`, { method: 'PUT', headers: adminHeaders(), body: JSON.stringify(payload) });
    if (d?.success === false) throw new Error(d.message || 'Không thể cập nhật nhân viên.');
    return normalizeObject<SalesStaff>(d);
  },
  async deleteSalesStaff(_token: string, id: string): Promise<boolean> {
    const r = await requestResult<any>(`/staff/${id}`, { method: 'DELETE', headers: adminHeaders(false) });
    return !!(r.ok && (r.data?.success !== false));
  },

  // Categories
  async getCategories(): Promise<Category[]> {
    const d = await request<any>('/categories');
    return normalizeList<Category>(d);
  },
  async createCategory(payload: Partial<Category>): Promise<Category> {
    const d = await request<any>('/categories', { method: 'POST', headers: adminHeaders(), body: JSON.stringify(payload) });
    if (d?.success === false) throw new Error(d.message || 'Không thể tạo danh mục.');
    return normalizeObject<Category>(d);
  },
  async updateCategory(id: string, payload: Partial<Category>): Promise<Category> {
    const d = await request<any>(`/categories/${id}`, { method: 'PUT', headers: adminHeaders(), body: JSON.stringify(payload) });
    if (d?.success === false) throw new Error(d.message || 'Không thể cập nhật danh mục.');
    return normalizeObject<Category>(d);
  },
  async deleteCategory(id: string): Promise<boolean> {
    const r = await requestResult<any>(`/categories/${id}`, { method: 'DELETE', headers: adminHeaders(false) });
    return !!(r.ok && (r.data?.success !== false));
  },

  // Products
  async getProducts(params?: { category?: string; search?: string; featured?: boolean; includeInactive?: boolean; sortBy?: string; page?: number; limit?: number; }): Promise<{ products: Product[]; total: number; page: number; totalPages: number }> {
    const query = new URLSearchParams();
    if (params?.category) query.set('category', params.category);
    if (params?.search) query.set('search', params.search);
    if (params?.featured !== undefined) query.set('featured', String(params.featured));
    if (params?.includeInactive) query.set('includeInactive', 'true');
    if (params?.sortBy) query.set('sortBy', params.sortBy);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const d = await request<any>(`/products?${query.toString()}`);
    const products = normalizeList<Product>(d);
    return {
      products,
      total: d?.pagination?.total ?? d?.total ?? products.length,
      page: d?.pagination?.page ?? d?.page ?? 1,
      totalPages: d?.pagination?.totalPages ?? d?.totalPages ?? 1,
    };
  },
  async getProductById(id: string): Promise<Product & { priceTiers?: ProductPriceTier[] }> {
    const d = await request<any>(`/products/${encodeURIComponent(id)}`);
    if (d?.success === false) throw new Error(d.message || 'Không tìm thấy sản phẩm.');
    return normalizeObject<Product & { priceTiers?: ProductPriceTier[] }>(d);
  },
  async createProduct(payload: Partial<Product>): Promise<Product> {
    const d = await request<any>('/products', { method: 'POST', headers: adminHeaders(), body: JSON.stringify(payload) });
    if (d?.success === false) throw new Error(d.message || 'Không thể tạo sản phẩm.');
    return normalizeObject<Product>(d);
  },
  async updateProduct(id: string, payload: Partial<Product>): Promise<Product> {
    const d = await request<any>(`/products/${encodeURIComponent(id)}`, { method: 'PUT', headers: adminHeaders(), body: JSON.stringify(payload) });
    if (d?.success === false) throw new Error(d.message || 'Không thể cập nhật sản phẩm.');
    return normalizeObject<Product>(d);
  },
  async deleteProduct(id: string, permanent = false): Promise<boolean> {
    const r = await requestResult<any>(`/products/${encodeURIComponent(id)}?permanent=${permanent}`, { method: 'DELETE', headers: adminHeaders(false) });
    return !!(r.ok && (r.data?.success !== false));
  },

  // Prices
  async getAllPrices(): Promise<ProductPriceTier[]> {
    const d = await request<any>('/prices');
    return normalizeList<ProductPriceTier>(d);
  },
  async createPriceTier(payload: Partial<ProductPriceTier>): Promise<ProductPriceTier> {
    const d = await request<any>('/prices', { method: 'POST', headers: adminHeaders(), body: JSON.stringify(payload) });
    if (d?.success === false) throw new Error(d.message || 'Không thể thêm mức giá.');
    return normalizeObject<ProductPriceTier>(d);
  },
  async updatePriceTier(id: string, payload: Partial<ProductPriceTier>): Promise<ProductPriceTier> {
    const d = await request<any>(`/prices/${encodeURIComponent(id)}`, { method: 'PUT', headers: adminHeaders(), body: JSON.stringify(payload) });
    if (d?.success === false) throw new Error(d.message || 'Không thể cập nhật mức giá.');
    return normalizeObject<ProductPriceTier>(d);
  },
  async deletePriceTier(id: string): Promise<boolean> {
    const r = await requestResult<any>(`/prices/${encodeURIComponent(id)}`, { method: 'DELETE', headers: adminHeaders(false) });
    return !!(r.ok && (r.data?.success !== false));
  },

  // Quotations
  async submitQuotation(payload: { customerName: string; companyName?: string; phoneNumber: string; email: string; address: string; intendedUse?: string; technicalRequirements?: string; additionalNotes?: string; attachmentName?: string; isUrgent?: boolean; assignedStaffId?: string; items: { productId: string; productCode?: string; productName?: string; packagingType?: string; quantity: number; unit?: string; note?: string; }[]; }): Promise<{ success: boolean; message: string; data?: QuotationRequest; staffDispatchInfo?: { staffId?: string; staffName: string; staffPhone: string; zaloUrl: string; smsPreview: string; dispatchStatus: 'dispatched' | 'logged'; }; }> {
    const custToken = getStoredCustomerToken();
    const r = await requestResult<any>('/quotations', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(custToken ? { Authorization: `Bearer ${custToken}` } : {}) }, body: JSON.stringify(payload) });
    if (!r.ok) return { success: false, message: r.message || 'Không thể gửi yêu cầu báo giá. Vui lòng thử lại.' };
    const d = r.data || {};
    return { success: d.success !== false, message: d.message || 'Đã gửi yêu cầu báo giá thành công.', data: d.data, staffDispatchInfo: d.staffDispatchInfo };
  },
  async getMyQuotations(token: string): Promise<QuotationRequest[]> {
    const d = await request<any>('/quotations/my', { headers: { Authorization: `Bearer ${token}` } });
    return normalizeList<QuotationRequest>(d);
  },
  async lookupQuotation(code: string, phone: string): Promise<QuotationRequest[]> {
    const q = new URLSearchParams({ code, phone });
    const d = await request<any>(`/quotations/lookup?${q.toString()}`);
    return normalizeList<QuotationRequest>(d);
  },
  async getQuotations(params?: { status?: QuotationStatus | 'all'; search?: string; startDate?: string; endDate?: string; urgentOnly?: boolean; staffId?: string; }): Promise<QuotationRequest[]> {
    const query = new URLSearchParams();
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.search) query.set('search', params.search);
    if (params?.startDate) query.set('startDate', params.startDate);
    if (params?.endDate) query.set('endDate', params.endDate);
    if (params?.urgentOnly) query.set('urgentOnly', 'true');
    if (params?.staffId && params.staffId !== 'all') query.set('staffId', params.staffId);
    const d = await request<any>(`/quotations?${query.toString()}`, { headers: adminHeaders(false) });
    return normalizeList<QuotationRequest>(d);
  },
  async getQuotationById(id: string): Promise<QuotationRequest> {
    const d = await request<any>(`/quotations/${encodeURIComponent(id)}`, { headers: adminHeaders(false) });
    if (d?.success === false) throw new Error(d.message || 'Không tìm thấy báo giá.');
    return normalizeObject<QuotationRequest>(d);
  },
  async updateQuotationStatus(id: string, status: QuotationStatus, note?: string): Promise<QuotationRequest> {
    const d = await request<any>(`/quotations/${encodeURIComponent(id)}/status`, { method: 'PUT', headers: adminHeaders(), body: JSON.stringify({ status, note }) });
    if (d?.success === false) throw new Error(d.message || 'Không thể cập nhật trạng thái báo giá.');
    return normalizeObject<QuotationRequest>(d);
  },
  async updateQuotationDetails(id: string, updates: { internalNotes?: string; adminReplyNote?: string; quotedTotalAmount?: number | null; assignedStaff?: string; assignedStaffId?: string; }): Promise<QuotationRequest> {
    const d = await request<any>(`/quotations/${encodeURIComponent(id)}`, { method: 'PUT', headers: adminHeaders(), body: JSON.stringify(updates) });
    if (d?.success === false) throw new Error(d.message || 'Không thể cập nhật báo giá.');
    return normalizeObject<QuotationRequest>(d);
  },
  async replyQuotation(id: string, payload: { quotedTotalAmount?: number | null; adminReplyNote: string; internalNotes?: string; status?: QuotationStatus; }, adminToken?: string): Promise<{ success: boolean; message: string; data?: QuotationRequest; notification?: NotificationItem; emailNote?: string; }> {
    const token = adminToken || getStoredAdminToken();
    const r = await requestResult<any>(`/quotations/${encodeURIComponent(id)}/reply`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(payload) });
    if (!r.ok) return { success: false, message: r.message || 'Không thể gửi báo giá cho khách hàng.' };
    const d = r.data || {};
    return { success: d.success !== false, message: d.message || 'Đã gửi báo giá.', data: d.data, notification: d.notification, emailNote: d.emailNote };
  },
  async deleteQuotation(id: string): Promise<boolean> {
    const r = await requestResult<any>(`/quotations/${encodeURIComponent(id)}`, { method: 'DELETE', headers: adminHeaders(false) });
    return !!(r.ok && (r.data?.success !== false));
  },
  getExportExcelUrl(): string {
    const token = getStoredAdminToken();
    return buildApiUrl(token ? `/quotations/export/excel?token=${encodeURIComponent(token)}` : '/quotations/export/excel');
  },

  // Company
  async getCompanyInfo(): Promise<CompanyInfo> {
    const d = await request<any>('/company');
    return normalizeObject<CompanyInfo>(d);
  },
  async updateCompanyInfo(payload: Partial<CompanyInfo>): Promise<CompanyInfo> {
    const d = await request<any>('/company', { method: 'PUT', headers: adminHeaders(), body: JSON.stringify(payload) });
    if (d?.success === false) throw new Error(d.message || 'Không thể cập nhật thông tin công ty.');
    return normalizeObject<CompanyInfo>(d);
  },

  // Testimonials
  async getTestimonials(all = false): Promise<CustomerTestimonial[]> {
    const d = await request<any>(`/testimonials?all=${all}`);
    return normalizeList<CustomerTestimonial>(d);
  },
  async createTestimonial(payload: Partial<CustomerTestimonial>): Promise<CustomerTestimonial> {
    const d = await request<any>('/testimonials', { method: 'POST', headers: adminHeaders(), body: JSON.stringify(payload) });
    if (d?.success === false) throw new Error(d.message || 'Không thể thêm đánh giá.');
    return normalizeObject<CustomerTestimonial>(d);
  },
  async deleteTestimonial(id: string): Promise<boolean> {
    const r = await requestResult<any>(`/testimonials/${encodeURIComponent(id)}`, { method: 'DELETE', headers: adminHeaders(false) });
    return !!(r.ok && (r.data?.success !== false));
  },

  // Contact
  async submitContact(payload: { fullName: string; companyName?: string; phone: string; email: string; subject?: string; message: string; }): Promise<{ success: boolean; message: string }> {
    const r = await requestResult<any>('/contact-messages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (!r.ok) return { success: false, message: r.message || 'Không thể gửi tin nhắn. Vui lòng thử lại.' };
    const d = r.data || {};
    return { success: d.success !== false, message: d.message || 'Đã gửi tin nhắn thành công.' };
  },
  async getContactMessages(): Promise<ContactMessage[]> {
    const d = await request<any>('/contact-messages', { headers: adminHeaders(false) });
    return normalizeList<ContactMessage>(d);
  },

  // Dashboard
  async getDashboardSummary(): Promise<DashboardSummary> {
    const d = await request<any>('/dashboard/summary', { headers: adminHeaders(false) });
    return normalizeObject<DashboardSummary>(d);
  },

  // Orders
  async createOrder(payload: { customerName: string; phoneNumber: string; email?: string; companyName?: string; taxCode?: string; address: string; notes?: string; paymentMethod: PaymentMethod; items: { productId: string; productCode?: string; productName?: string; imageUrl?: string; packagingType?: string; price: number; quantity: number; unit?: string; }[]; }, customerToken?: string): Promise<{ success: boolean; code?: string; message: string; data?: CustomerOrder; paymentQR?: PaymentQRResponse; }> {
    const token = customerToken || getStoredCustomerToken();
    const r = await requestResult<any>('/orders', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(payload) });
    if (!r.ok) return { success: false, message: r.message || 'Không thể tạo đơn hàng. Vui lòng thử lại.' };
    const d = r.data || {};
    return { success: d.success !== false, code: d.code, message: d.message || 'Đặt hàng thành công.', data: d.data, paymentQR: d.paymentQR };
  },
  async generatePaymentQR(payload: { orderId?: string; orderCode?: string; amount?: number; }): Promise<{ success: boolean; data?: PaymentQRResponse; message?: string }> {
    const r = await requestResult<any>('/payments/qr', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (!r.ok) return { success: false, message: r.message || 'Không thể tạo mã QR thanh toán.' };
    const d = r.data || {};
    return { success: d.success !== false, data: d.data, message: d.message };
  },
  async confirmOrderPayment(orderId: string, note?: string): Promise<{ success: boolean; data?: CustomerOrder; message?: string }> {
    const r = await requestResult<any>(`/orders/${encodeURIComponent(orderId)}/confirm-payment`, { method: 'POST', headers: anyAuthHeaders(), body: JSON.stringify({ note }) });
    if (!r.ok) return { success: false, message: r.message || 'Không thể xác nhận thanh toán.' };
    const d = r.data || {};
    return { success: d.success !== false, data: d.data, message: d.message };
  },
  async getMyOrders(token: string): Promise<CustomerOrder[]> {
    const d = await request<any>('/orders/my', { headers: { Authorization: `Bearer ${token}` } });
    return normalizeList<CustomerOrder>(d);
  },
  async lookupOrder(code: string, phone: string): Promise<CustomerOrder[]> {
    const q = new URLSearchParams({ code, phone });
    const d = await request<any>(`/orders/lookup?${q.toString()}`);
    return normalizeList<CustomerOrder>(d);
  },
  async getOrders(params?: { status?: OrderStatus | 'all'; search?: string; startDate?: string; endDate?: string; }): Promise<CustomerOrder[]> {
    const query = new URLSearchParams();
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.search) query.set('search', params.search);
    if (params?.startDate) query.set('startDate', params.startDate);
    if (params?.endDate) query.set('endDate', params.endDate);
    const d = await request<any>(`/orders?${query.toString()}`, { headers: adminHeaders(false) });
    return normalizeList<CustomerOrder>(d);
  },
  async getOrderById(id: string): Promise<CustomerOrder> {
    const d = await request<any>(`/orders/${encodeURIComponent(id)}`, { headers: anyAuthHeaders(false) });
    if (d?.success === false) throw new Error(d.message || 'Không tìm thấy đơn hàng.');
    return normalizeObject<CustomerOrder>(d);
  },
  async updateOrderStatus(id: string, status: OrderStatus, note?: string): Promise<CustomerOrder> {
    const d = await request<any>(`/orders/${encodeURIComponent(id)}/status`, { method: 'PUT', headers: adminHeaders(), body: JSON.stringify({ status, note }) });
    if (d?.success === false) throw new Error(d.message || 'Không thể cập nhật trạng thái đơn hàng.');
    return normalizeObject<CustomerOrder>(d);
  },
  async updateOrderDetails(id: string, updates: { internalNotes?: string; isPaid?: boolean; notes?: string; address?: string; }): Promise<CustomerOrder> {
    const d = await request<any>(`/orders/${encodeURIComponent(id)}`, { method: 'PUT', headers: adminHeaders(), body: JSON.stringify(updates) });
    if (d?.success === false) throw new Error(d.message || 'Không thể cập nhật đơn hàng.');
    return normalizeObject<CustomerOrder>(d);
  },
  async deleteOrder(id: string): Promise<boolean> {
    const r = await requestResult<any>(`/orders/${encodeURIComponent(id)}`, { method: 'DELETE', headers: adminHeaders(false) });
    return !!(r.ok && (r.data?.success !== false));
  },
  getExportOrdersExcelUrl(): string {
    const token = getStoredAdminToken();
    return buildApiUrl(token ? `/orders/export/excel?token=${encodeURIComponent(token)}` : '/orders/export/excel');
  },

  // Notifications
  async getCustomerNotifications(token: string): Promise<NotificationItem[]> {
    const d = await request<any>('/notifications/customer', { headers: { Authorization: `Bearer ${token}` } });
    return normalizeList<NotificationItem>(d);
  },
  async getAdminNotifications(token: string): Promise<NotificationItem[]> {
    const d = await request<any>('/notifications/admin', { headers: { Authorization: `Bearer ${token}` } });
    return normalizeList<NotificationItem>(d);
  },
  async getStaffNotifications(token: string): Promise<NotificationItem[]> {
    const d = await request<any>('/notifications/staff', { headers: { Authorization: `Bearer ${token}` } });
    return normalizeList<NotificationItem>(d);
  },
  async markNotificationRead(id: string): Promise<boolean> {
    const r = await requestResult<any>(`/notifications/${encodeURIComponent(id)}/read`, { method: 'POST', headers: anyAuthHeaders(false) });
    return !!(r.ok && (r.data?.success !== false));
  },
  async markAllNotificationsRead(recipientType: 'customer' | 'staff' | 'admin', token?: string): Promise<boolean> {
    const r = await requestResult<any>('/notifications/read-all', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ recipientType }) });
    return !!(r.ok && (r.data?.success !== false));
  },
};
