/**
 * Frontend API Client for Nam Viet Desiccant Backend Services
 */

import {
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

const API_BASE = '/api';

async function readJsonResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw new Error(`API request failed with status ${response.status}`);
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.split(';', 1)[0].trim().toLowerCase() !== 'application/json') {
    throw new Error(`Expected application/json response, received ${contentType || 'no content type'}`);
  }

  return response.json();
}

function getStoredCustomerToken(): string | null {
  try {
    return localStorage.getItem('namviet_customer_token');
  } catch {
    return null;
  }
}

function getStoredAdminToken(): string | null {
  try {
    return localStorage.getItem('namviet_admin_token') || localStorage.getItem('namviet_token');
  } catch {
    return null;
  }
}

function getStoredStaffToken(): string | null {
  try {
    return localStorage.getItem('namviet_staff_token');
  } catch {
    return null;
  }
}

function adminHeaders(json = true): Record<string, string> {
  const token = getStoredAdminToken();
  return {
    ...(json ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function staffHeaders(json = true, overrideToken?: string): Record<string, string> {
  const token = overrideToken || getStoredStaffToken();
  return {
    ...(json ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function anyAuthHeaders(json = true): Record<string, string> {
  const token = getStoredCustomerToken() || getStoredAdminToken();
  return {
    ...(json ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export const api = {
  // Admin Auth
  async login(email: string, password: string): Promise<{ success: boolean; token?: string; user?: AdminUser; message?: string }> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    return res.json();
  },

  async getMe(token: string): Promise<{ success: boolean; user?: AdminUser; message?: string }> {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.json();
  },

  async logout(token: string): Promise<void> {
    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (e) {
      console.error(e);
    }
  },

  async changePassword(token: string, oldPassword: string, newPassword: string) {
    const res = await fetch(`${API_BASE}/auth/change-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ oldPassword, newPassword }),
    });
    return res.json();
  },

  // Customer Auth (Bắt buộc khi mua hàng)
  async registerCustomer(payload: {
    fullName: string;
    phoneNumber: string;
    email: string;
    password: string;
    companyName?: string;
    taxCode?: string;
    address?: string;
  }): Promise<{ success: boolean; token?: string; user?: CustomerUser; message?: string }> {
    const res = await fetch(`${API_BASE}/customer-auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async loginCustomer(identifier: string, password: string): Promise<{ success: boolean; token?: string; user?: CustomerUser; message?: string }> {
    const res = await fetch(`${API_BASE}/customer-auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password }),
    });
    return res.json();
  },

  async getCustomerMe(token: string): Promise<{ success: boolean; user?: CustomerUser; message?: string }> {
    const res = await fetch(`${API_BASE}/customer-auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.json();
  },

  async updateCustomerProfile(token: string, payload: Partial<CustomerUser>): Promise<{ success: boolean; user?: CustomerUser; message?: string }> {
    const res = await fetch(`${API_BASE}/customer-auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async logoutCustomer(token: string): Promise<void> {
    try {
      await fetch(`${API_BASE}/customer-auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (e) {
      console.error(e);
    }
  },

  // Sales Staff Auth & Dedicated Staff Portal
  async loginStaff(identifier: string, password: string): Promise<{ success: boolean; token?: string; staff?: SalesStaff; message?: string }> {
    const res = await fetch(`${API_BASE}/staff-auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password }),
    });
    return res.json();
  },

  async getStaffMe(token: string): Promise<{ success: boolean; staff?: SalesStaff; message?: string }> {
    const res = await fetch(`${API_BASE}/staff-auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.json();
  },

  async logoutStaff(token: string): Promise<void> {
    try {
      await fetch(`${API_BASE}/staff-auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (e) {
      console.error(e);
    }
  },

  async changeStaffPassword(token: string, oldPassword: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/staff-auth/change-password`, {
      method: 'POST',
      headers: staffHeaders(true, token),
      body: JSON.stringify({ oldPassword, newPassword }),
    });
    return res.json();
  },

  async resetStaffPassword(token: string, staffId: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/staff/${staffId}/reset-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ newPassword }),
    });
    return res.json();
  },

  async getStaffPortalQuotations(token?: string): Promise<QuotationRequest[]> {
    const res = await fetch(`${API_BASE}/staff-portal/quotations`, {
      headers: staffHeaders(false, token),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message || 'Không thể tải danh sách báo giá nhân viên');
    return json.data || [];
  },

  async getStaffPortalNotifications(token?: string): Promise<NotificationItem[]> {
    const res = await fetch(`${API_BASE}/staff-portal/notifications`, {
      headers: staffHeaders(false, token),
    });
    const json = await res.json();
    return json.data || [];
  },

  async updateStaffQuotationStatus(id: string, status: QuotationStatus, note?: string, token?: string): Promise<QuotationRequest> {
    const res = await fetch(`${API_BASE}/staff-portal/quotations/${id}/status`, {
      method: 'PUT',
      headers: staffHeaders(true, token),
      body: JSON.stringify({ status, note }),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message || 'Lỗi cập nhật trạng thái');
    return json.data;
  },

  async replyStaffQuotation(
    id: string,
    payload: {
      quotedTotalAmount?: number | null;
      adminReplyNote: string;
      internalNotes?: string;
      status?: QuotationStatus;
    },
    token?: string
  ): Promise<{
    success: boolean;
    message: string;
    data?: QuotationRequest;
    notification?: NotificationItem;
    emailNote?: string;
  }> {
    const res = await fetch(`${API_BASE}/staff-portal/quotations/${id}/reply`, {
      method: 'POST',
      headers: staffHeaders(true, token),
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async markStaffNotificationRead(id: string, token?: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/staff-portal/notifications/${id}/read`, {
      method: 'POST',
      headers: staffHeaders(false, token),
    });
    const json = await res.json();
    return json.success;
  },

  async markAllStaffNotificationsRead(token?: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/staff-portal/notifications/read-all`, {
      method: 'POST',
      headers: staffHeaders(false, token),
    });
    const json = await res.json();
    return json.success;
  },

  // Sales Staff (Nhân viên báo giá)
  async getSalesStaff(all = false): Promise<SalesStaff[]> {
    const res = await fetch(`${API_BASE}/staff?all=${all}`, all ? { headers: adminHeaders(false) } : undefined);
    const json = await res.json();
    return json.data || [];
  },

  async createSalesStaff(token: string, payload: Partial<SalesStaff> & { password?: string }): Promise<SalesStaff> {
    const res = await fetch(`${API_BASE}/staff`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message || 'Lỗi khi thêm nhân viên');
    return json.data;
  },

  async updateSalesStaff(token: string, id: string, payload: Partial<SalesStaff> & { password?: string }): Promise<SalesStaff> {
    const res = await fetch(`${API_BASE}/staff/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message || 'Lỗi khi cập nhật nhân viên');
    return json.data;
  },

  async deleteSalesStaff(token: string, id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/staff/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await res.json();
    return json.success;
  },

  // Categories
  async getCategories(): Promise<Category[]> {
    const res = await fetch(`${API_BASE}/categories`);
    const data = await readJsonResponse<{ data?: Category[] }>(res);
    return data.data || [];
  },

  async createCategory(payload: Partial<Category>): Promise<Category> {
    const res = await fetch(`${API_BASE}/categories`, {
      method: 'POST',
      headers: adminHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message || 'Lỗi khi tạo danh mục');
    return data.data;
  },

  async updateCategory(id: string, payload: Partial<Category>): Promise<Category> {
    const res = await fetch(`${API_BASE}/categories/${id}`, {
      method: 'PUT',
      headers: adminHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message || 'Lỗi khi cập nhật danh mục');
    return data.data;
  },

  async deleteCategory(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/categories/${id}`, {
      method: 'DELETE',
      headers: adminHeaders(false),
    });
    const data = await res.json();
    return data.success;
  },

  // Products
  async getProducts(params?: {
    category?: string;
    search?: string;
    featured?: boolean;
    includeInactive?: boolean;
    sortBy?: string;
    page?: number;
    limit?: number;
  }): Promise<{ products: Product[]; total: number; page: number; totalPages: number }> {
    const query = new URLSearchParams();
    if (params?.category) query.set('category', params.category);
    if (params?.search) query.set('search', params.search);
    if (params?.featured !== undefined) query.set('featured', String(params.featured));
    if (params?.includeInactive) query.set('includeInactive', 'true');
    if (params?.sortBy) query.set('sortBy', params.sortBy);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));

    const res = await fetch(`${API_BASE}/products?${query.toString()}`);
    const json = await readJsonResponse<{
      data?: Product[];
      pagination?: { total?: number; page?: number; totalPages?: number };
    }>(res);
    return {
      products: json.data || [],
      total: json.pagination?.total || 0,
      page: json.pagination?.page || 1,
      totalPages: json.pagination?.totalPages || 1,
    };
  },

  async getProductById(id: string): Promise<Product & { priceTiers?: ProductPriceTier[] }> {
    const res = await fetch(`${API_BASE}/products/${id}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.message || 'Không tìm thấy sản phẩm');
    return json.data;
  },

  async createProduct(payload: Partial<Product>): Promise<Product> {
    const res = await fetch(`${API_BASE}/products`, {
      method: 'POST',
      headers: adminHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message || 'Lỗi tạo sản phẩm');
    return data.data;
  },

  async updateProduct(id: string, payload: Partial<Product>): Promise<Product> {
    const res = await fetch(`${API_BASE}/products/${id}`, {
      method: 'PUT',
      headers: adminHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message || 'Lỗi cập nhật sản phẩm');
    return data.data;
  },

  async deleteProduct(id: string, permanent = false): Promise<boolean> {
    const res = await fetch(`${API_BASE}/products/${id}?permanent=${permanent}`, {
      method: 'DELETE',
      headers: adminHeaders(false),
    });
    const data = await res.json();
    return data.success;
  },

  // Prices
  async getAllPrices(): Promise<ProductPriceTier[]> {
    const res = await fetch(`${API_BASE}/prices`);
    const json = await readJsonResponse<{ data?: ProductPriceTier[] }>(res);
    return json.data || [];
  },

  async createPriceTier(payload: Partial<ProductPriceTier>): Promise<ProductPriceTier> {
    const res = await fetch(`${API_BASE}/prices`, {
      method: 'POST',
      headers: adminHeaders(),
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message);
    return json.data;
  },

  async updatePriceTier(id: string, payload: Partial<ProductPriceTier>): Promise<ProductPriceTier> {
    const res = await fetch(`${API_BASE}/prices/${id}`, {
      method: 'PUT',
      headers: adminHeaders(),
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message);
    return json.data;
  },

  async deletePriceTier(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/prices/${id}`, {
      method: 'DELETE',
      headers: adminHeaders(false),
    });
    const json = await res.json();
    return json.success;
  },

  // Quotations
  async submitQuotation(payload: {
    customerName: string;
    companyName?: string;
    phoneNumber: string;
    email: string;
    address: string;
    intendedUse?: string;
    technicalRequirements?: string;
    additionalNotes?: string;
    attachmentName?: string;
    isUrgent?: boolean;
    assignedStaffId?: string;
    items: {
      productId: string;
      productCode?: string;
      productName?: string;
      packagingType?: string;
      quantity: number;
      unit?: string;
      note?: string;
    }[];
  }): Promise<{
    success: boolean;
    message: string;
    data?: QuotationRequest;
    staffDispatchInfo?: {
      staffId?: string;
      staffName: string;
      staffPhone: string;
      zaloUrl: string;
      smsPreview: string;
      dispatchStatus: 'dispatched' | 'logged';
    };
  }> {
    const custToken = getStoredCustomerToken();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (custToken) headers.Authorization = `Bearer ${custToken}`;

    const res = await fetch(`${API_BASE}/quotations`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async getMyQuotations(token: string): Promise<QuotationRequest[]> {
    const res = await fetch(`${API_BASE}/quotations/my`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await res.json();
    return json.data || [];
  },

  async lookupQuotation(code: string, phone: string): Promise<QuotationRequest[]> {
    const q = new URLSearchParams({ code, phone });
    const res = await fetch(`${API_BASE}/quotations/lookup?${q.toString()}`);
    const json = await res.json();
    return json.data || [];
  },

  async getQuotations(params?: {
    status?: QuotationStatus | 'all';
    search?: string;
    startDate?: string;
    endDate?: string;
    urgentOnly?: boolean;
    staffId?: string;
  }): Promise<QuotationRequest[]> {
    const query = new URLSearchParams();
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.search) query.set('search', params.search);
    if (params?.startDate) query.set('startDate', params.startDate);
    if (params?.endDate) query.set('endDate', params.endDate);
    if (params?.urgentOnly) query.set('urgentOnly', 'true');
    if (params?.staffId && params.staffId !== 'all') query.set('staffId', params.staffId);

    const res = await fetch(`${API_BASE}/quotations?${query.toString()}`, {
      headers: adminHeaders(false),
    });
    const json = await res.json();
    return json.data || [];
  },

  async getQuotationById(id: string): Promise<QuotationRequest> {
    const res = await fetch(`${API_BASE}/quotations/${id}`, {
      headers: adminHeaders(false),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message);
    return json.data;
  },

  async updateQuotationStatus(id: string, status: QuotationStatus, note?: string): Promise<QuotationRequest> {
    const res = await fetch(`${API_BASE}/quotations/${id}/status`, {
      method: 'PUT',
      headers: adminHeaders(),
      body: JSON.stringify({ status, note }),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message);
    return json.data;
  },

  async updateQuotationDetails(id: string, updates: {
    internalNotes?: string;
    adminReplyNote?: string;
    quotedTotalAmount?: number | null;
    assignedStaff?: string;
    assignedStaffId?: string;
  }): Promise<QuotationRequest> {
    const res = await fetch(`${API_BASE}/quotations/${id}`, {
      method: 'PUT',
      headers: adminHeaders(),
      body: JSON.stringify(updates),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message);
    return json.data;
  },

  async replyQuotation(
    id: string,
    payload: {
      quotedTotalAmount?: number | null;
      adminReplyNote: string;
      internalNotes?: string;
      status?: QuotationStatus;
    },
    adminToken?: string
  ): Promise<{
    success: boolean;
    message: string;
    data?: QuotationRequest;
    notification?: NotificationItem;
    emailNote?: string;
  }> {
    const token = adminToken || getStoredAdminToken();
    const res = await fetch(`${API_BASE}/quotations/${id}/reply`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async deleteQuotation(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/quotations/${id}`, {
      method: 'DELETE',
      headers: adminHeaders(false),
    });
    const json = await res.json();
    return json.success;
  },

  getExportExcelUrl(): string {
    const token = getStoredAdminToken();
    return token ? `${API_BASE}/quotations/export/excel?token=${encodeURIComponent(token)}` : `${API_BASE}/quotations/export/excel`;
  },

  // Company Info
  async getCompanyInfo(): Promise<CompanyInfo> {
    const res = await fetch(`${API_BASE}/company`);
    const json = await readJsonResponse<{ data: CompanyInfo }>(res);
    return json.data;
  },

  async updateCompanyInfo(payload: Partial<CompanyInfo>): Promise<CompanyInfo> {
    const res = await fetch(`${API_BASE}/company`, {
      method: 'PUT',
      headers: adminHeaders(),
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message);
    return json.data;
  },

  // Testimonials
  async getTestimonials(all = false): Promise<CustomerTestimonial[]> {
    const res = await fetch(`${API_BASE}/testimonials?all=${all}`);
    const json = await res.json();
    return json.data || [];
  },

  async createTestimonial(payload: Partial<CustomerTestimonial>): Promise<CustomerTestimonial> {
    const res = await fetch(`${API_BASE}/testimonials`, {
      method: 'POST',
      headers: adminHeaders(),
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message || 'Lỗi thêm đánh giá');
    return json.data;
  },

  async deleteTestimonial(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/testimonials/${id}`, {
      method: 'DELETE',
      headers: adminHeaders(false),
    });
    const json = await res.json();
    return json.success;
  },

  // Contact
  async submitContact(payload: {
    fullName: string;
    companyName?: string;
    phone: string;
    email: string;
    subject?: string;
    message: string;
  }): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/contact-messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async getContactMessages(): Promise<ContactMessage[]> {
    const res = await fetch(`${API_BASE}/contact-messages`, {
      headers: adminHeaders(false),
    });
    const json = await res.json();
    return json.data || [];
  },

  // Dashboard
  async getDashboardSummary(): Promise<DashboardSummary> {
    const res = await fetch(`${API_BASE}/dashboard/summary`, {
      headers: adminHeaders(false),
    });
    const json = await res.json();
    return json.data;
  },

  // Orders & VietQR Payments
  async createOrder(
    payload: {
      customerName: string;
      phoneNumber: string;
      email?: string;
      companyName?: string;
      taxCode?: string;
      address: string;
      notes?: string;
      paymentMethod: PaymentMethod;
      items: {
        productId: string;
        productCode?: string;
        productName?: string;
        imageUrl?: string;
        packagingType?: string;
        price: number;
        quantity: number;
        unit?: string;
      }[];
    },
    customerToken?: string
  ): Promise<{
    success: boolean;
    code?: string;
    message: string;
    data?: CustomerOrder;
    paymentQR?: PaymentQRResponse;
  }> {
    const token = customerToken || getStoredCustomerToken();
    const res = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async generatePaymentQR(payload: {
    orderId?: string;
    orderCode?: string;
    amount?: number;
  }): Promise<{ success: boolean; data?: PaymentQRResponse; message?: string }> {
    const res = await fetch(`${API_BASE}/payments/qr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async confirmOrderPayment(orderId: string, note?: string): Promise<{ success: boolean; data?: CustomerOrder; message?: string }> {
    const res = await fetch(`${API_BASE}/orders/${orderId}/confirm-payment`, {
      method: 'POST',
      headers: anyAuthHeaders(),
      body: JSON.stringify({ note }),
    });
    return res.json();
  },

  async getMyOrders(token: string): Promise<CustomerOrder[]> {
    const res = await fetch(`${API_BASE}/orders/my`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await res.json();
    return json.data || [];
  },

  async lookupOrder(code: string, phone: string): Promise<CustomerOrder[]> {
    const q = new URLSearchParams({ code, phone });
    const res = await fetch(`${API_BASE}/orders/lookup?${q.toString()}`);
    const json = await res.json();
    return json.data || [];
  },

  async getOrders(params?: {
    status?: OrderStatus | 'all';
    search?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<CustomerOrder[]> {
    const query = new URLSearchParams();
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.search) query.set('search', params.search);
    if (params?.startDate) query.set('startDate', params.startDate);
    if (params?.endDate) query.set('endDate', params.endDate);

    const res = await fetch(`${API_BASE}/orders?${query.toString()}`, {
      headers: adminHeaders(false),
    });
    const json = await res.json();
    return json.data || [];
  },

  async getOrderById(id: string): Promise<CustomerOrder> {
    const res = await fetch(`${API_BASE}/orders/${id}`, {
      headers: anyAuthHeaders(false),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message || 'Không tìm thấy đơn hàng');
    return json.data;
  },

  async updateOrderStatus(id: string, status: OrderStatus, note?: string): Promise<CustomerOrder> {
    const res = await fetch(`${API_BASE}/orders/${id}/status`, {
      method: 'PUT',
      headers: adminHeaders(),
      body: JSON.stringify({ status, note }),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message || 'Lỗi cập nhật trạng thái đơn hàng');
    return json.data;
  },

  async updateOrderDetails(id: string, updates: {
    internalNotes?: string;
    isPaid?: boolean;
    notes?: string;
    address?: string;
  }): Promise<CustomerOrder> {
    const res = await fetch(`${API_BASE}/orders/${id}`, {
      method: 'PUT',
      headers: adminHeaders(),
      body: JSON.stringify(updates),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message || 'Lỗi cập nhật đơn hàng');
    return json.data;
  },

  async deleteOrder(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/orders/${id}`, {
      method: 'DELETE',
      headers: adminHeaders(false),
    });
    const json = await res.json();
    return json.success;
  },

  getExportOrdersExcelUrl(): string {
    const token = getStoredAdminToken();
    return token ? `${API_BASE}/orders/export/excel?token=${encodeURIComponent(token)}` : `${API_BASE}/orders/export/excel`;
  },

  // Notifications
  async getCustomerNotifications(token: string): Promise<NotificationItem[]> {
    const res = await fetch(`${API_BASE}/notifications/customer`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await res.json();
    return json.data || [];
  },

  async getAdminNotifications(token: string): Promise<NotificationItem[]> {
    const res = await fetch(`${API_BASE}/notifications/admin`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await res.json();
    return json.data || [];
  },

  async getStaffNotifications(token: string): Promise<NotificationItem[]> {
    const res = await fetch(`${API_BASE}/notifications/staff`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await res.json();
    return json.data || [];
  },

  async markNotificationRead(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/notifications/${id}/read`, {
      method: 'POST',
      headers: anyAuthHeaders(false),
    });
    const json = await res.json();
    return json.success;
  },

  async markAllNotificationsRead(recipientType: 'customer' | 'staff' | 'admin', token?: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/notifications/read-all`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ recipientType }),
    });
    const json = await res.json();
    return json.success;
  },
};
