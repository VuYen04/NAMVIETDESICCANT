import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import * as XLSX from 'xlsx';
import QRCode from 'qrcode';
import nodemailer from 'nodemailer';
import { db } from './src/backend/db.ts';
import { PaymentQRResponse } from './src/types/index.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// CORS & Security headers
app.use((req: Request, res: Response, next: NextFunction) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
    return;
  }
  next();
});

// ==========================================
// VALIDATION HELPERS
// ==========================================
const VALID_PAYMENT_METHODS = ['cod', 'bank_transfer', 'company_invoice'] as const;
const VALID_ORDER_STATUSES = ['cho_xac_nhan', 'da_xac_nhan', 'dang_giao_hang', 'da_giao_hang', 'da_huy'] as const;
const VALID_QUOTATION_STATUSES = ['moi_tiep_nhan', 'dang_xu_ly', 'da_lien_he', 'da_gui_bao_gia', 'da_hoan_thanh', 'da_huy'] as const;
const VALID_CONTACT_STATUSES = ['unread', 'read', 'replied'] as const;

function cleanPhoneDigits(phone?: string): string {
  return String(phone || '').replace(/\D/g, '');
}

function isValidVnPhone(phone?: string): boolean {
  const digits = cleanPhoneDigits(phone);
  return /^(0[3|5|7|8|9])[0-9]{8}$/.test(digits);
}

function isValidEmail(email?: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

// ==========================================
// STATELESS HMAC-SHA256 TOKENS (SURVIVE SERVER RESTARTS)
// ==========================================
const TOKEN_SECRET = process.env.SESSION_SECRET || 'namviet_desiccant_hmac_secret_2026_prod';
const revokedTokens = new Set<string>();

type TokenPayload =
  | { type: 'admin'; userId: string; email: string; expiresAt: number }
  | { type: 'customer'; customerId: string; email: string; phoneNumber: string; expiresAt: number }
  | { type: 'staff'; staffId: string; phoneNumber: string; fullName: string; expiresAt: number };

function signToken(payload: TokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  return `nv_${payload.type}.${encoded}.${sig}`;
}

function verifyToken<T extends TokenPayload['type']>(
  token: string | null,
  expectedType?: T
): Extract<TokenPayload, { type: T }> | null {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  if (sig !== expectedSig) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed || typeof parsed.expiresAt !== 'number' || parsed.expiresAt < Date.now()) return null;
    if (expectedType && parsed.type !== expectedType) return null;
    return parsed as Extract<TokenPayload, { type: T }>;
  } catch {
    return null;
  }
}

function generateAdminToken(userId: string, email: string): string {
  return signToken({
    type: 'admin',
    userId,
    email,
    expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
  });
}

function generateCustomerToken(customerId: string, email: string, phoneNumber: string): string {
  return signToken({
    type: 'customer',
    customerId,
    email,
    phoneNumber,
    expiresAt: Date.now() + 14 * 24 * 60 * 60 * 1000,
  });
}

function generateStaffToken(staffId: string, phoneNumber: string, fullName: string): string {
  return signToken({
    type: 'staff',
    staffId,
    phoneNumber,
    fullName,
    expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
  });
}

function extractBearerOrQueryToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }
  if (typeof req.query.token === 'string' && req.query.token.trim()) {
    return req.query.token.trim();
  }
  return null;
}

function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerOrQueryToken(req);
  if (!token) {
    res.status(401).json({ success: false, message: 'Yêu cầu đăng nhập quản trị viên (Thiếu Bearer Token).' });
    return;
  }
  const session = verifyToken(token, 'admin');
  if (!session) {
    res.status(401).json({ success: false, message: 'Phiên đăng nhập quản trị đã hết hạn hoặc không hợp lệ.' });
    return;
  }
  (req as any).user = session;
  next();
}

function requireStaffAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      message: 'Vui lòng đăng nhập tài khoản Nhân viên Báo giá.',
    });
    return;
  }
  const token = authHeader.substring(7);
  const session = verifyToken(token, 'staff');
  if (!session) {
    res.status(401).json({
      success: false,
      message: 'Phiên đăng nhập nhân viên đã hết hạn hoặc không hợp lệ.',
    });
    return;
  }
  const staff = db.getSalesStaffById(session.staffId);
  if (!staff || !staff.isActive) {
    res.status(401).json({
      success: false,
      message: 'Tài khoản nhân viên không tồn tại hoặc đang bị tạm khóa.',
    });
    return;
  }
  (req as any).staff = staff;
  next();
}

function requireCustomerAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      code: 'CUSTOMER_AUTH_REQUIRED',
      message: 'Vui lòng đăng nhập tài khoản khách hàng trước khi thực hiện thao tác này.',
    });
    return;
  }
  const token = authHeader.substring(7);
  const session = verifyToken(token, 'customer');
  if (!session) {
    res.status(401).json({
      success: false,
      code: 'CUSTOMER_AUTH_EXPIRED',
      message: 'Phiên đăng nhập khách hàng đã hết hạn. Vui lòng đăng nhập lại.',
    });
    return;
  }
  const customer = db.getCustomerById(session.customerId);
  if (!customer) {
    res.status(401).json({
      success: false,
      code: 'CUSTOMER_NOT_FOUND',
      message: 'Tài khoản khách hàng không tồn tại. Vui lòng đăng nhập lại.',
    });
    return;
  }
  (req as any).customer = customer;
  next();
}

function requireCustomerOrAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      message: 'Yêu cầu đăng nhập để truy cập tài nguyên này.',
    });
    return;
  }
  const token = authHeader.substring(7);
  const adminSession = verifyToken(token, 'admin');
  if (adminSession) {
    (req as any).user = adminSession;
    (req as any).isAdmin = true;
    next();
    return;
  }
  const custSession = verifyToken(token, 'customer');
  if (custSession) {
    const customer = db.getCustomerById(custSession.customerId);
    if (customer) {
      (req as any).customer = customer;
      next();
      return;
    }
  }
  res.status(401).json({ success: false, message: 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ.' });
}

function optionalCustomerAuth(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    const session = verifyToken(token, 'customer');
    if (session) {
      const customer = db.getCustomerById(session.customerId);
      if (customer) {
        (req as any).customer = customer;
      }
    }
  }
  next();
}

// ==========================================
// VIETQR EMVCo CRC-16 + QR HELPER
// ==========================================
function tlv(tag: string, value: string): string {
  const len = Buffer.byteLength(value, 'utf8').toString().padStart(2, '0');
  return `${tag}${len}${value}`;
}

function crc16Ccitt(str: string): string {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function buildVietQrPayload(params: {
  bankBin: string;
  accountNo: string;
  amount: number;
  description: string;
}): string {
  const cleanAmount = Math.max(0, Math.round(params.amount)).toString();
  const cleanDesc = params.description
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .trim()
    .slice(0, 50);

  const bankInfo = tlv('00', params.bankBin) + tlv('01', params.accountNo);
  const merchantAccountInfo = tlv('00', 'A000000727') + tlv('01', bankInfo) + tlv('02', 'QRIBFTTA');
  const additionalData = tlv('08', cleanDesc);

  const payloadWithoutCrc =
    tlv('00', '01') +
    tlv('01', cleanAmount !== '0' ? '12' : '11') +
    tlv('38', merchantAccountInfo) +
    tlv('53', '704') +
    (cleanAmount !== '0' ? tlv('54', cleanAmount) : '') +
    tlv('58', 'VN') +
    tlv('62', additionalData) +
    '6304';

  return payloadWithoutCrc + crc16Ccitt(payloadWithoutCrc);
}

async function generateOrderQrData(orderIdOrAmount: {
  orderId?: string;
  orderCode?: string;
  amount?: number;
}): Promise<PaymentQRResponse> {
  const company = db.getCompanyInfo();
  const bankName = company.bankName || 'Techcombank (Ngân hàng TMCP Kỹ Thương Việt Nam)';
  const bankCode = company.bankCode || 'TCB';
  const bankBin = company.bankBin || '970407';
  const accountNo = company.bankAccountNo || '190368889999';
  const accountName = company.bankAccountName || 'CTY TNHH VT & TM NAM VIET';

  let order = orderIdOrAmount.orderId ? db.getOrderById(orderIdOrAmount.orderId) : null;
  if (!order && orderIdOrAmount.orderCode) {
    order = db.getOrderById(orderIdOrAmount.orderCode);
  }

  const finalOrderId = order?.id || orderIdOrAmount.orderId || 'DIRECT-QR';
  const finalOrderCode = order?.orderCode || orderIdOrAmount.orderCode || `NV-DH-${Date.now()}`;
  const finalAmount = order ? order.totalAmount : Math.max(0, Number(orderIdOrAmount.amount) || 0);
  const transferContent = `${finalOrderCode} ${order?.phoneNumber || ''}`.trim();

  const emvPayload = buildVietQrPayload({
    bankBin,
    accountNo,
    amount: finalAmount,
    description: transferContent,
  });

  const qrDataUrl = await QRCode.toDataURL(emvPayload, {
    width: 320,
    margin: 2,
    color: { dark: '#0f172a', light: '#ffffff' },
  });

  const encodedDesc = encodeURIComponent(transferContent);
  const encodedAccName = encodeURIComponent(accountName);
  const vietqrImageUrl = `https://img.vietqr.io/image/${bankBin}-${accountNo}-compact2.png?amount=${Math.round(finalAmount)}&addInfo=${encodedDesc}&accountName=${encodedAccName}`;

  return {
    orderId: finalOrderId,
    orderCode: finalOrderCode,
    amount: finalAmount,
    bankName,
    bankCode,
    bankBin,
    accountNo,
    accountName,
    transferContent,
    vietqrImageUrl,
    qrDataUrl,
    emvPayload,
  };
}

// ==========================================
// OPTIONAL SMTP EMAIL HELPER (NON-BLOCKING)
// ==========================================
async function trySendCustomerEmail(opts: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ status: 'sent' | 'logged' | 'failed'; note: string }> {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    return {
      status: 'logged',
      note: 'Đã gửi thông báo trực tiếp trên hệ thống tài khoản khách hàng (SMTP email chưa cấu hình trên máy chủ).',
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT) || 587,
      secure: Number(SMTP_PORT) === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    });
    await transporter.sendMail({
      from: SMTP_FROM || `"Nam Việt Desiccant" <${SMTP_USER}>`,
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
    });
    return { status: 'sent', note: `Đã gửi email tới ${opts.to} và thông báo trực tuyến.` };
  } catch (err: any) {
    console.warn('Optional SMTP send warning (non-fatal):', err?.message);
    return {
      status: 'logged',
      note: 'Đã gửi báo giá tới tài khoản & thông báo trên web của khách hàng (Email SMTP tạm thời chưa gửi được).',
    };
  }
}

async function dispatchStaffWebhook(payload: Record<string, any>): Promise<'dispatched' | 'logged'> {
  const webhookUrl = process.env.STAFF_WEBHOOK_URL;
  if (!webhookUrl) return 'logged';
  try {
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return 'dispatched';
  } catch (err) {
    console.warn('Staff webhook dispatch warning (non-fatal):', err);
    return 'logged';
  }
}

// ==========================================
// RESTFUL API ROUTES
// ==========================================

// --- HEALTH CHECK ---
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    success: true,
    status: 'ok',
    service: 'nam-viet-desiccant-api',
    timestamp: new Date().toISOString(),
  });
});

// --- ADMIN AUTHENTICATION ---
app.post('/api/auth/login', (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ success: false, message: 'Vui lòng cung cấp email và mật khẩu.' });
      return;
    }

    const user = db.verifyAdminLogin(email, password);
    if (!user) {
      res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không chính xác.' });
      return;
    }

    const token = generateAdminToken(user.id, user.email);
    res.json({
      success: true,
      message: 'Đăng nhập thành công.',
      token,
      user,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/auth/me', requireAuth, (req: Request, res: Response) => {
  const session = (req as any).user;
  const user = db.getAdminById(session.userId);
  if (!user) {
    res.status(404).json({ success: false, message: 'Không tìm thấy thông tin quản trị.' });
    return;
  }
  res.json({ success: true, user });
});

app.post('/api/auth/logout', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    revokedTokens.add(authHeader.substring(7));
  }
  res.json({ success: true, message: 'Đăng xuất thành công.' });
});

app.post('/api/auth/change-password', requireAuth, (req: Request, res: Response) => {
  try {
    const session = (req as any).user;
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) {
      res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ mật khẩu cũ và mật khẩu mới.' });
      return;
    }
    if (newPassword.length < 6) {
      res.status(400).json({ success: false, message: 'Mật khẩu mới phải có tối thiểu 6 ký tự.' });
      return;
    }
    const result = db.changeAdminPassword(session.userId, oldPassword, newPassword);
    if (!result.success) {
      res.status(400).json(result);
      return;
    }
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// --- CUSTOMER AUTHENTICATION (BẮT BUỘC KHI MUA HÀNG) ---
app.post('/api/customer-auth/register', (req: Request, res: Response) => {
  try {
    const { fullName, phoneNumber, email, password, companyName, taxCode, address } = req.body;
    const cleanPhone = (phoneNumber || '').replace(/\D/g, '');

    if (!fullName || !fullName.trim()) {
      res.status(400).json({ success: false, message: 'Vui lòng nhập họ và tên.' });
      return;
    }
    if (!/^(0[3|5|7|8|9])[0-9]{8}$/.test(cleanPhone)) {
      res.status(400).json({ success: false, message: 'Số điện thoại không hợp lệ (10 chữ số, ví dụ: 0908123456).' });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ success: false, message: 'Email không đúng định dạng.' });
      return;
    }
    if (!password || password.length < 6) {
      res.status(400).json({ success: false, message: 'Mật khẩu phải có tối thiểu 6 ký tự.' });
      return;
    }

    const result = db.registerCustomer({
      fullName,
      phoneNumber: cleanPhone,
      email,
      password,
      companyName,
      taxCode,
      address,
    });

    if (!result.success || !result.user) {
      res.status(400).json({ success: false, message: result.message || 'Không thể đăng ký tài khoản.' });
      return;
    }

    const token = generateCustomerToken(result.user.id, result.user.email, result.user.phoneNumber);
    res.status(201).json({
      success: true,
      message: 'Đăng ký tài khoản khách hàng thành công!',
      token,
      user: result.user,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.post('/api/customer-auth/login', (req: Request, res: Response) => {
  try {
    const identifier = req.body.identifier || req.body.email || req.body.phoneNumber || '';
    const { password } = req.body;

    if (!identifier || !password) {
      res.status(400).json({ success: false, message: 'Vui lòng nhập email/số điện thoại và mật khẩu.' });
      return;
    }

    const user = db.verifyCustomerLogin(identifier, password);
    if (!user) {
      res.status(401).json({ success: false, message: 'Email/Số điện thoại hoặc mật khẩu không chính xác.' });
      return;
    }

    const token = generateCustomerToken(user.id, user.email, user.phoneNumber);
    res.json({
      success: true,
      message: 'Đăng nhập tài khoản thành công.',
      token,
      user,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/customer-auth/me', requireCustomerAuth, (req: Request, res: Response) => {
  res.json({ success: true, user: (req as any).customer });
});

app.put('/api/customer-auth/profile', requireCustomerAuth, (req: Request, res: Response) => {
  const customer = (req as any).customer;
  if (req.body.phoneNumber !== undefined && !isValidVnPhone(req.body.phoneNumber)) {
    res.status(400).json({ success: false, message: 'Số điện thoại không hợp lệ (10 chữ số, ví dụ: 0908123456).' });
    return;
  }
  if (req.body.fullName !== undefined && !String(req.body.fullName).trim()) {
    res.status(400).json({ success: false, message: 'Họ và tên không được để trống.' });
    return;
  }
  const updated = db.updateCustomerProfile(customer.id, req.body);
  if (!updated) {
    res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản.' });
    return;
  }
  res.json({ success: true, message: 'Cập nhật thông tin cá nhân thành công.', user: updated });
});

app.post('/api/customer-auth/logout', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    revokedTokens.add(authHeader.substring(7));
  }
  res.json({ success: true, message: 'Đã đăng xuất tài khoản khách hàng.' });
});

// --- SALES STAFF AUTH & DEDICATED STAFF PORTAL (CHỈ XEM ĐƠN BÁO GIÁ ĐƯỢC PHÂN CÔNG) ---
app.post('/api/staff-auth/login', (req: Request, res: Response) => {
  try {
    const identifier = req.body.identifier || req.body.phoneNumber || req.body.email || '';
    const { password } = req.body;
    if (!identifier || !password) {
      res.status(400).json({ success: false, message: 'Vui lòng nhập số điện thoại nhân viên và mật khẩu.' });
      return;
    }
    const staff = db.verifyStaffLogin(identifier, password);
    if (!staff) {
      res.status(401).json({ success: false, message: 'Số điện thoại hoặc mật khẩu nhân viên không chính xác.' });
      return;
    }
    const token = generateStaffToken(staff.id, staff.phoneNumber, staff.fullName);
    res.json({
      success: true,
      message: `Chào mừng ${staff.fullName} đăng nhập Cổng Báo Giá Nhân Viên.`,
      token,
      staff,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get('/api/staff-auth/me', requireStaffAuth, (req: Request, res: Response) => {
  res.json({ success: true, staff: (req as any).staff });
});

app.post('/api/staff-auth/logout', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    revokedTokens.add(authHeader.substring(7));
  }
  res.json({ success: true, message: 'Đã đăng xuất tài khoản nhân viên.' });
});

app.post('/api/staff-auth/change-password', requireStaffAuth, (req: Request, res: Response) => {
  const staff = (req as any).staff;
  const { oldPassword, newPassword } = req.body;
  if (!oldPassword || !newPassword || newPassword.length < 6) {
    res.status(400).json({ success: false, message: 'Mật khẩu mới phải có tối thiểu 6 ký tự.' });
    return;
  }
  const result = db.changeStaffPassword(staff.id, oldPassword, newPassword);
  if (!result.success) {
    res.status(400).json(result);
    return;
  }
  res.json(result);
});

app.get('/api/staff-portal/quotations', requireStaffAuth, (req: Request, res: Response) => {
  const staff = (req as any).staff;
  const list = db.getQuotationsByStaff(staff.id, staff.phoneNumber);
  res.json({ success: true, data: list, total: list.length });
});

app.get('/api/staff-portal/notifications', requireStaffAuth, (req: Request, res: Response) => {
  const staff = (req as any).staff;
  const list = db.getNotifications({
    recipientType: 'staff',
    recipientId: staff.id,
    phoneNumber: staff.phoneNumber,
  });
  res.json({ success: true, data: list });
});

app.post('/api/staff-portal/notifications/:id/read', requireStaffAuth, (req: Request, res: Response) => {
  const updated = db.markNotificationRead(req.params.id);
  if (!updated) {
    res.status(404).json({ success: false, message: 'Không tìm thấy thông báo.' });
    return;
  }
  res.json({ success: true, data: updated });
});

app.post('/api/staff-portal/notifications/read-all', requireStaffAuth, (req: Request, res: Response) => {
  const staff = (req as any).staff;
  db.markAllNotificationsRead('staff', staff.id, staff.phoneNumber);
  res.json({ success: true });
});

app.put('/api/staff-portal/quotations/:id/status', requireStaffAuth, (req: Request, res: Response) => {
  const staff = (req as any).staff;
  const existing = db.getQuotationById(req.params.id);
  if (!existing) {
    res.status(404).json({ success: false, message: 'Không tìm thấy yêu cầu báo giá.' });
    return;
  }
  const assignedToMe =
    existing.assignedStaffId === staff.id ||
    cleanPhoneDigits(existing.assignedStaffPhone) === cleanPhoneDigits(staff.phoneNumber);
  if (!assignedToMe) {
    res.status(403).json({ success: false, message: 'Bạn chỉ được phép xử lý đơn báo giá phân công cho chính mình.' });
    return;
  }
  const { status, note } = req.body;
  if (!status || !VALID_QUOTATION_STATUSES.includes(status)) {
    res.status(400).json({ success: false, message: 'Trạng thái báo giá không hợp lệ.' });
    return;
  }
  const updated = db.updateQuotationStatus(existing.id, status, note || `${staff.fullName} cập nhật trạng thái`);
  res.json({ success: true, data: updated, message: 'Đã cập nhật trạng thái báo giá.' });
});

app.post('/api/staff-portal/quotations/:id/reply', requireStaffAuth, async (req: Request, res: Response) => {
  try {
    const staff = (req as any).staff;
    const existing = db.getQuotationById(req.params.id);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Không tìm thấy yêu cầu báo giá.' });
      return;
    }
    const assignedToMe =
      existing.assignedStaffId === staff.id ||
      cleanPhoneDigits(existing.assignedStaffPhone) === cleanPhoneDigits(staff.phoneNumber);
    if (!assignedToMe) {
      res.status(403).json({ success: false, message: 'Bạn chỉ được phép phản hồi đơn báo giá phân công cho chính mình.' });
      return;
    }

    const { quotedTotalAmount, adminReplyNote, internalNotes, status } = req.body;
    if (status !== undefined && !VALID_QUOTATION_STATUSES.includes(status)) {
      res.status(400).json({ success: false, message: 'Trạng thái báo giá không hợp lệ.' });
      return;
    }
    const now = new Date().toISOString();
    const numericPrice =
      quotedTotalAmount !== undefined && quotedTotalAmount !== null && quotedTotalAmount !== ''
        ? Number(quotedTotalAmount)
        : existing.quotedTotalAmount ?? null;

    if (numericPrice !== null && (Number.isNaN(numericPrice) || numericPrice < 0)) {
      res.status(400).json({ success: false, message: 'Giá trị báo giá phải là số hợp lệ.' });
      return;
    }

    const updated = db.updateQuotationDetails(existing.id, {
      quotedTotalAmount: numericPrice,
      adminReplyNote: adminReplyNote ?? existing.adminReplyNote,
      internalNotes: internalNotes ?? existing.internalNotes,
      status: status || 'da_gui_bao_gia',
      quotedAt: now,
      customerNotifiedAt: now,
    });

    if (!updated) {
      res.status(404).json({ success: false, message: 'Không thể cập nhật báo giá.' });
      return;
    }

    const priceText = numericPrice
      ? `${new Intl.NumberFormat('vi-VN').format(numericPrice)} VNĐ`
      : 'Theo bảng giá chi tiết từ chuyên viên Nam Việt';

    const emailResult = await trySendCustomerEmail({
      to: updated.email,
      subject: `[Nam Việt Desiccant] Báo giá cho yêu cầu ${updated.requestCode}`,
      html: `
        <p>Kính gửi <strong>${updated.customerName}</strong>,</p>
        <p>Nhân viên <strong>${staff.fullName} (${staff.phoneNumber})</strong> - Nam Việt Desiccant xin gửi báo giá cho mã yêu cầu <strong>${updated.requestCode}</strong>:</p>
        <ul>
          <li><strong>Tổng giá trị báo giá dự kiến:</strong> ${priceText}</li>
          <li><strong>Nội dung báo giá:</strong> ${updated.adminReplyNote || 'Đã hoàn tất bảng giá chi tiết.'}</li>
        </ul>
      `,
    });

    const notification = db.createNotification({
      recipientType: 'customer',
      recipientId: updated.customerId,
      recipientPhone: updated.phoneNumber,
      recipientEmail: updated.email,
      title: `Nhân viên ${staff.fullName} đã gửi báo giá ${updated.requestCode}`,
      message: `Giá trị báo giá: ${priceText}. ${updated.adminReplyNote || ''} (Liên hệ trực tiếp: ${staff.phoneNumber})`.trim(),
      type: 'quotation_replied',
      relatedId: updated.id,
      relatedCode: updated.requestCode,
      channelStatus: {
        inApp: true,
        email: emailResult.status,
        emailNote: emailResult.note,
        phoneDispatch: 'logged',
      },
    });

    // Sync notification to Admin Tổng so management knows staff replied
    db.createNotification({
      recipientType: 'admin',
      title: `NV ${staff.fullName} đã báo giá đơn ${updated.requestCode}`,
      message: `Nhân viên ${staff.fullName} (${staff.phoneNumber}) đã gửi báo giá ${priceText} cho khách ${updated.customerName}.`,
      type: 'quotation_replied',
      relatedId: updated.id,
      relatedCode: updated.requestCode,
      channelStatus: {
        inApp: true,
        email: 'skipped',
        phoneDispatch: 'logged',
      },
    });

    res.json({
      success: true,
      message: 'Đã lưu báo giá và gửi thông báo trực tiếp tới khách hàng!',
      data: updated,
      notification,
      emailNote: emailResult.note,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// --- SALES STAFF MANAGEMENT (ADMIN ONLY) ---
app.get('/api/staff', (req: Request, res: Response) => {
  const token = extractBearerOrQueryToken(req);
  const isAdmin = !!(token && verifyToken(token, 'admin'));
  const includeInactive = isAdmin && req.query.all === 'true';
  res.json({ success: true, data: db.getSalesStaff(includeInactive) });
});

app.post('/api/staff', requireAuth, (req: Request, res: Response) => {
  try {
    const { fullName, phoneNumber } = req.body;
    if (!fullName || !String(fullName).trim() || !phoneNumber) {
      res.status(400).json({ success: false, message: 'Vui lòng nhập họ tên và số điện thoại nhân viên.' });
      return;
    }
    if (!isValidVnPhone(phoneNumber)) {
      res.status(400).json({ success: false, message: 'Số điện thoại nhân viên không hợp lệ (10 chữ số Việt Nam).' });
      return;
    }
    const created = db.createSalesStaff(req.body);
    res.status(201).json({ success: true, data: created, message: 'Đã thêm nhân viên kinh doanh mới.' });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

app.put('/api/staff/:id', requireAuth, (req: Request, res: Response) => {
  if (req.body.phoneNumber !== undefined && !isValidVnPhone(req.body.phoneNumber)) {
    res.status(400).json({ success: false, message: 'Số điện thoại nhân viên không hợp lệ (10 chữ số Việt Nam).' });
    return;
  }
  const updated = db.updateSalesStaff(req.params.id, req.body);
  if (!updated) {
    res.status(404).json({ success: false, message: 'Không tìm thấy nhân viên.' });
    return;
  }
  res.json({ success: true, data: updated, message: 'Cập nhật thông tin nhân viên thành công.' });
});

app.post('/api/staff/:id/reset-password', requireAuth, (req: Request, res: Response) => {
  const { newPassword } = req.body;
  if (!newPassword || newPassword.length < 6) {
    res.status(400).json({ success: false, message: 'Mật khẩu mới tối thiểu 6 ký tự.' });
    return;
  }
  const result = db.resetStaffPassword(req.params.id, newPassword);
  if (!result.success) {
    res.status(404).json(result);
    return;
  }
  res.json(result);
});

app.delete('/api/staff/:id', requireAuth, (req: Request, res: Response) => {
  const deleted = db.deleteSalesStaff(req.params.id);
  if (!deleted) {
    res.status(404).json({ success: false, message: 'Không tìm thấy nhân viên.' });
    return;
  }
  res.json({ success: true, message: 'Đã xóa nhân viên kinh doanh.' });
});

// --- CATEGORIES ---
app.get('/api/categories', (_req: Request, res: Response) => {
  const categories = db.getCategories();
  res.json({ success: true, data: categories });
});

app.get('/api/categories/:id', (req: Request, res: Response) => {
  const category = db.getCategoryById(req.params.id);
  if (!category) {
    res.status(404).json({ success: false, message: 'Không tìm thấy danh mục' });
    return;
  }
  res.json({ success: true, data: category });
});

app.post('/api/categories', requireAuth, (req: Request, res: Response) => {
  try {
    if (!req.body.name || !String(req.body.name).trim()) {
      res.status(400).json({ success: false, message: 'Tên danh mục không được để trống.' });
      return;
    }
    const newCat = db.createCategory(req.body);
    res.status(201).json({ success: true, data: newCat, message: 'Thêm danh mục thành công' });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

app.put('/api/categories/:id', requireAuth, (req: Request, res: Response) => {
  if (req.body.name !== undefined && !String(req.body.name).trim()) {
    res.status(400).json({ success: false, message: 'Tên danh mục không được để trống.' });
    return;
  }
  const updated = db.updateCategory(req.params.id, req.body);
  if (!updated) {
    res.status(404).json({ success: false, message: 'Không tìm thấy danh mục' });
    return;
  }
  res.json({ success: true, data: updated, message: 'Cập nhật danh mục thành công' });
});

app.delete('/api/categories/:id', requireAuth, (req: Request, res: Response) => {
  const deleted = db.deleteCategory(req.params.id);
  if (!deleted) {
    res.status(404).json({ success: false, message: 'Không tìm thấy danh mục' });
    return;
  }
  res.json({ success: true, message: 'Xóa danh mục thành công' });
});

// --- PRODUCTS ---
app.get('/api/products', (req: Request, res: Response) => {
  try {
    const categoryId = req.query.category as string;
    const search = req.query.search as string;
    const isFeatured = req.query.featured ? req.query.featured === 'true' : undefined;
    const includeInactive = req.query.includeInactive === 'true';
    const sortBy = req.query.sortBy as any;
    const page = req.query.page ? Math.max(1, parseInt(req.query.page as string, 10) || 1) : 1;
    const limit = req.query.limit ? Math.max(1, Math.min(200, parseInt(req.query.limit as string, 10) || 50)) : 50;

    const result = db.getProducts({
      categoryId,
      search,
      isFeatured,
      includeInactive,
      sortBy,
      page,
      limit,
    });

    res.json({
      success: true,
      data: result.products,
      pagination: {
        total: result.total,
        page: result.page,
        totalPages: result.totalPages,
        limit,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/products/:id', (req: Request, res: Response) => {
  const product = db.getProductById(req.params.id);
  if (!product) {
    res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
    return;
  }
  const priceTiers = db.getPricesByProductId(product.id);
  res.json({ success: true, data: { ...product, priceTiers } });
});

app.post('/api/products', requireAuth, (req: Request, res: Response) => {
  try {
    const { name, code, basePrice } = req.body;
    if (!name || !String(name).trim() || !code || !String(code).trim()) {
      res.status(400).json({ success: false, message: 'Tên sản phẩm và mã sản phẩm là bắt buộc.' });
      return;
    }
    if (basePrice !== undefined && basePrice !== null && (Number.isNaN(Number(basePrice)) || Number(basePrice) < 0)) {
      res.status(400).json({ success: false, message: 'Đơn giá sản phẩm phải là số không âm.' });
      return;
    }
    const created = db.createProduct(req.body);
    res.status(201).json({ success: true, data: created, message: 'Thêm sản phẩm mới thành công.' });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

app.put('/api/products/:id', requireAuth, (req: Request, res: Response) => {
  if (req.body.basePrice !== undefined && req.body.basePrice !== null && (Number.isNaN(Number(req.body.basePrice)) || Number(req.body.basePrice) < 0)) {
    res.status(400).json({ success: false, message: 'Đơn giá sản phẩm phải là số không âm.' });
    return;
  }
  const updated = db.updateProduct(req.params.id, req.body);
  if (!updated) {
    res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
    return;
  }
  res.json({ success: true, data: updated, message: 'Cập nhật sản phẩm thành công.' });
});

app.delete('/api/products/:id', requireAuth, (req: Request, res: Response) => {
  const soft = req.query.permanent !== 'true';
  const deleted = db.deleteProduct(req.params.id, soft);
  if (!deleted) {
    res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
    return;
  }
  res.json({ success: true, message: soft ? 'Đã tạm ngưng kinh doanh sản phẩm.' : 'Đã xóa vĩnh viễn sản phẩm.' });
});

// --- PRICES ---
app.get('/api/prices', (_req: Request, res: Response) => {
  res.json({ success: true, data: db.getAllPrices() });
});

app.get('/api/prices/product/:productId', (req: Request, res: Response) => {
  res.json({ success: true, data: db.getPricesByProductId(req.params.productId) });
});

app.post('/api/prices', requireAuth, (req: Request, res: Response) => {
  try {
    const { productId, tierName } = req.body;
    if (!productId || !tierName) {
      res.status(400).json({ success: false, message: 'Vui lòng cung cấp productId và tên mức giá (tierName).' });
      return;
    }
    const created = db.createPriceTier(req.body);
    res.status(201).json({ success: true, data: created, message: 'Thêm mức giá thành công' });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

app.put('/api/prices/:id', requireAuth, (req: Request, res: Response) => {
  const updated = db.updatePriceTier(req.params.id, req.body);
  if (!updated) {
    res.status(404).json({ success: false, message: 'Không tìm thấy mức giá' });
    return;
  }
  res.json({ success: true, data: updated, message: 'Cập nhật mức giá thành công' });
});

app.delete('/api/prices/:id', requireAuth, (req: Request, res: Response) => {
  const deleted = db.deletePriceTier(req.params.id);
  if (!deleted) {
    res.status(404).json({ success: false, message: 'Không tìm thấy mức giá' });
    return;
  }
  res.json({ success: true, message: 'Đã xóa mức giá' });
});

// --- QUOTATIONS ---
app.post('/api/quotations', optionalCustomerAuth, async (req: Request, res: Response) => {
  try {
    const { customerName, phoneNumber, email, address, items, isUrgent, assignedStaffId } = req.body;
    const loggedCustomer = (req as any).customer;

    const cleanPhone = (phoneNumber || '').replace(/\D/g, '');
    if (!cleanPhone || !/^(0[3|5|7|8|9])[0-9]{8}$/.test(cleanPhone)) {
      res.status(400).json({
        success: false,
        message: 'Số điện thoại không hợp lệ. Vui lòng nhập số điện thoại Việt Nam 10 chữ số (Ví dụ: 0912345678).',
      });
      return;
    }

    if (!customerName || !customerName.trim()) {
      res.status(400).json({ success: false, message: 'Vui lòng nhập Họ và tên người liên hệ.' });
      return;
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ success: false, message: 'Địa chỉ email không đúng định dạng.' });
      return;
    }

    if (!address || !address.trim()) {
      res.status(400).json({ success: false, message: 'Vui lòng cung cấp địa chỉ nhận hàng hoặc địa chỉ nhà máy.' });
      return;
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({ success: false, message: 'Vui lòng chọn ít nhất một sản phẩm cần nhận báo giá.' });
      return;
    }

    const quotation = db.createQuotation({
      ...req.body,
      customerId: loggedCustomer?.id || req.body.customerId,
      isUrgent: !!isUrgent,
      assignedStaffId,
    });

    const staffPhone = quotation.assignedStaffPhone || '0963181111';
    const staffName = quotation.assignedStaffName || 'Nhân viên Kinh doanh Nam Việt';
    const itemsSummary = quotation.items.map(i => `${i.productCode} (${i.quantity} ${i.unit})`).join(', ');

    // Fire optional staff webhook dispatch (SMS/Zalo OA integration hook)
    const webhookStatus = await dispatchStaffWebhook({
      event: isUrgent ? 'URGENT_QUOTATION' : 'NEW_QUOTATION',
      requestCode: quotation.requestCode,
      isUrgent: !!quotation.isUrgent,
      staffName,
      staffPhone,
      customerName: quotation.customerName,
      customerPhone: quotation.phoneNumber,
      itemsSummary,
    });

    // Notify Admin Dashboard (priority highlight if urgent)
    db.createNotification({
      recipientType: 'admin',
      title: quotation.isUrgent
        ? `KHẨN CẤP: Yêu cầu báo giá gấp ${quotation.requestCode}`
        : `Yêu cầu báo giá mới ${quotation.requestCode}`,
      message: `${quotation.customerName} (${quotation.phoneNumber}) yêu cầu báo giá: ${itemsSummary}. Đã điều phối tới ${staffName} (${staffPhone}).`,
      type: quotation.isUrgent ? 'quotation_urgent' : 'quotation_new',
      relatedId: quotation.id,
      relatedCode: quotation.requestCode,
      channelStatus: {
        inApp: true,
        email: 'skipped',
        phoneDispatch: webhookStatus,
      },
    });

    // Record instant phone dispatch notification to assigned Staff
    db.createNotification({
      recipientType: 'staff',
      recipientId: quotation.assignedStaffId,
      recipientPhone: staffPhone,
      title: quotation.isUrgent
        ? `[BÁO GIÁ GẤP] Chuyển tới SĐT ${staffPhone}`
        : `[Báo giá mới] Phân công SĐT ${staffPhone}`,
      message: `Khách ${quotation.customerName} (${quotation.phoneNumber}) cần báo giá ${quotation.requestCode}: ${itemsSummary}.`,
      type: quotation.isUrgent ? 'quotation_urgent' : 'quotation_new',
      relatedId: quotation.id,
      relatedCode: quotation.requestCode,
      channelStatus: {
        inApp: true,
        email: 'skipped',
        phoneDispatch: webhookStatus,
      },
    });

    const smsBody = `[Nam Viet] Bao gia ${quotation.isUrgent ? 'GAP ' : ''}${quotation.requestCode}: Khach ${quotation.customerName} - ${quotation.phoneNumber} (${itemsSummary})`;

    res.status(201).json({
      success: true,
      message: quotation.isUrgent
        ? `Đã gửi yêu cầu BÁO GIÁ GẤP! Hệ thống đã chuyển cảnh báo ưu tiên tới Trang Quản Trị và số điện thoại ${staffName} (${staffPhone}).`
        : `Gửi yêu cầu báo giá thành công! Đã chuyển tới Trang Quản Trị và nhân viên ${staffName} (${staffPhone}).`,
      data: quotation,
      staffDispatchInfo: {
        staffId: quotation.assignedStaffId,
        staffName,
        staffPhone,
        zaloUrl: `https://zalo.me/${staffPhone}`,
        smsPreview: smsBody,
        dispatchStatus: webhookStatus,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/quotations/my', requireCustomerAuth, (req: Request, res: Response) => {
  const customer = (req as any).customer;
  const list = db.getQuotationsByCustomer(customer.id, customer.phoneNumber);
  res.json({ success: true, data: list });
});

app.get('/api/quotations/lookup', (req: Request, res: Response) => {
  const code = (req.query.code as string) || '';
  const phone = (req.query.phone as string) || '';
  if (!code || !phone) {
    res.status(400).json({ success: false, message: 'Vui lòng cung cấp Mã báo giá và Số điện thoại để tra cứu.' });
    return;
  }
  const list = db.getQuotationsByCustomer(undefined, phone, code);
  res.json({ success: true, data: list });
});

app.get('/api/quotations', requireAuth, (req: Request, res: Response) => {
  const status = req.query.status as any;
  const search = req.query.search as string;
  const startDate = req.query.startDate as string;
  const endDate = req.query.endDate as string;
  const urgentOnly = req.query.urgentOnly === 'true';
  const staffId = req.query.staffId as string;

  const quotations = db.getQuotations({ status, search, startDate, endDate, urgentOnly, staffId });
  res.json({ success: true, data: quotations, total: quotations.length });
});

app.get('/api/quotations/export/excel', requireAuth, (_req: Request, res: Response) => {
  try {
    const quotations = db.getQuotations();

    const rows = quotations.flatMap(q => {
      const statusLabels: Record<string, string> = {
        moi_tiep_nhan: 'Mới tiếp nhận',
        dang_xu_ly: 'Đang xử lý',
        da_lien_he: 'Đã liên hệ khách hàng',
        da_gui_bao_gia: 'Đã gửi báo giá',
        da_hoan_thanh: 'Đã hoàn thành',
        da_huy: 'Đã hủy',
      };

      if (!q.items || q.items.length === 0) {
        return [{
          'Mã Báo Giá': q.requestCode,
          'Mức Độ': q.isUrgent ? 'GẤP' : 'Bình thường',
          'Ngày Tiếp Nhận': new Date(q.createdAt).toLocaleString('vi-VN'),
          'Họ Và Tên': q.customerName,
          'Công Ty': q.companyName,
          'Số Điện Thoại': q.phoneNumber,
          'Email': q.email,
          'Địa Chỉ': q.address,
          'Nhân Viên Tiếp Nhận': q.assignedStaff || '',
          'Trạng Thái': statusLabels[q.status] || q.status,
          'Sản Phẩm': 'Chưa chọn cụ thể',
          'Số Lượng': 0,
          'Đơn Vị': '',
          'Mục Đích Sử Dụng': q.intendedUse,
          'Yêu Cầu Kỹ Thuật': q.technicalRequirements || '',
          'Giá Trị Báo (VNĐ)': q.quotedTotalAmount || 0,
          'Phản Hồi Khách Hàng': q.adminReplyNote || '',
          'Ghi Chú Nội Bộ': q.internalNotes || '',
        }];
      }

      return q.items.map(item => ({
        'Mã Báo Giá': q.requestCode,
        'Mức Độ': q.isUrgent ? 'GẤP' : 'Bình thường',
        'Ngày Tiếp Nhận': new Date(q.createdAt).toLocaleString('vi-VN'),
        'Họ Và Tên': q.customerName,
        'Công Ty': q.companyName,
        'Số Điện Thoại': q.phoneNumber,
        'Email': q.email,
        'Địa Chỉ': q.address,
        'Nhân Viên Tiếp Nhận': q.assignedStaff || '',
        'Trạng Thái': statusLabels[q.status] || q.status,
        'Sản Phẩm': `${item.productName} (${item.productCode})`,
        'Quy Cách': item.packagingType || '',
        'Số Lượng': item.quantity,
        'Đơn Vị': item.unit,
        'Mục Đích Sử Dụng': q.intendedUse,
        'Yêu Cầu Kỹ Thuật': q.technicalRequirements || '',
        'Giá Trị Báo (VNĐ)': q.quotedTotalAmount || 0,
        'Phản Hồi Khách Hàng': q.adminReplyNote || '',
        'Ghi Chú Nội Bộ': q.internalNotes || '',
      }));
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'YeuCauBaoGia');

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Disposition', 'attachment; filename="NamViet_BaoGia_' + Date.now() + '.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/quotations/:id', requireCustomerOrAdminAuth, (req: Request, res: Response) => {
  const quotation = db.getQuotationById(req.params.id);
  if (!quotation) {
    res.status(404).json({ success: false, message: 'Không tìm thấy yêu cầu báo giá' });
    return;
  }
  if (!(req as any).isAdmin) {
    const customer = (req as any).customer;
    const owns = quotation.customerId === customer.id || cleanPhoneDigits(quotation.phoneNumber) === cleanPhoneDigits(customer.phoneNumber);
    if (!owns) {
      res.status(403).json({ success: false, message: 'Bạn không có quyền xem báo giá này.' });
      return;
    }
  }
  res.json({ success: true, data: quotation });
});

app.put('/api/quotations/:id/status', requireAuth, (req: Request, res: Response) => {
  const { status, note } = req.body;
  if (!status || !VALID_QUOTATION_STATUSES.includes(status)) {
    res.status(400).json({ success: false, message: 'Trạng thái báo giá không hợp lệ.' });
    return;
  }
  const updated = db.updateQuotationStatus(req.params.id, status, note);
  if (!updated) {
    res.status(404).json({ success: false, message: 'Không tìm thấy báo giá' });
    return;
  }
  res.json({ success: true, data: updated, message: 'Cập nhật trạng thái báo giá thành công' });
});

// Admin reply & send quotation to customer (NEVER fails due to missing SMTP)
app.post('/api/quotations/:id/reply', requireAuth, async (req: Request, res: Response) => {
  try {
    const existing = db.getQuotationById(req.params.id);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Không tìm thấy yêu cầu báo giá.' });
      return;
    }

    const { quotedTotalAmount, adminReplyNote, internalNotes, status } = req.body;
    if (status !== undefined && !VALID_QUOTATION_STATUSES.includes(status)) {
      res.status(400).json({ success: false, message: 'Trạng thái báo giá không hợp lệ.' });
      return;
    }
    const now = new Date().toISOString();
    const numericPrice = quotedTotalAmount !== undefined && quotedTotalAmount !== null && quotedTotalAmount !== ''
      ? Number(quotedTotalAmount)
      : existing.quotedTotalAmount ?? null;

    if (numericPrice !== null && (Number.isNaN(numericPrice) || numericPrice < 0)) {
      res.status(400).json({ success: false, message: 'Giá trị báo giá phải là số hợp lệ.' });
      return;
    }

    const updated = db.updateQuotationDetails(req.params.id, {
      quotedTotalAmount: numericPrice,
      adminReplyNote: adminReplyNote ?? existing.adminReplyNote,
      internalNotes: internalNotes ?? existing.internalNotes,
      status: status || 'da_gui_bao_gia',
      quotedAt: now,
      customerNotifiedAt: now,
    });

    if (!updated) {
      res.status(404).json({ success: false, message: 'Không thể cập nhật báo giá.' });
      return;
    }

    const priceText = numericPrice
      ? `${new Intl.NumberFormat('vi-VN').format(numericPrice)} VNĐ`
      : 'Theo bảng giá chi tiết từ chuyên viên Nam Việt';

    const emailResult = await trySendCustomerEmail({
      to: updated.email,
      subject: `[Nam Việt Desiccant] Báo giá cho yêu cầu ${updated.requestCode}`,
      html: `
        <p>Kính gửi <strong>${updated.customerName}</strong>,</p>
        <p>Nam Việt Desiccant xin gửi phản hồi báo giá cho mã yêu cầu <strong>${updated.requestCode}</strong>:</p>
        <ul>
          <li><strong>Tổng giá trị báo giá dự kiến:</strong> ${priceText}</li>
          <li><strong>Nội dung báo giá / Ghi chú:</strong> ${updated.adminReplyNote || 'Đã hoàn tất bảng giá chi tiết.'}</li>
          <li><strong>Nhân viên phụ trách:</strong> ${updated.assignedStaffName || 'Phòng Kinh Doanh'} (${updated.assignedStaffPhone || '0963181111'})</li>
        </ul>
        <p>Quý khách có thể xem trực tiếp phản hồi này trong mục <strong>Tài khoản &gt; Yêu cầu báo giá</strong> trên website Nam Việt.</p>
      `,
    });

    const notification = db.createNotification({
      recipientType: 'customer',
      recipientId: updated.customerId,
      recipientPhone: updated.phoneNumber,
      recipientEmail: updated.email,
      title: `Nam Việt đã gửi báo giá cho mã ${updated.requestCode}`,
      message: `Giá trị báo giá: ${priceText}. ${updated.adminReplyNote || 'Vui lòng xem chi tiết và liên hệ nhân viên phụ trách nếu cần điều chỉnh.'}`,
      type: 'quotation_replied',
      relatedId: updated.id,
      relatedCode: updated.requestCode,
      channelStatus: {
        inApp: true,
        email: emailResult.status,
        emailNote: emailResult.note,
        phoneDispatch: 'logged',
      },
    });

    res.json({
      success: true,
      message: emailResult.status === 'sent'
        ? 'Đã lưu báo giá, gửi email và thông báo trực tiếp tới tài khoản khách hàng!'
        : 'Đã lưu báo giá và gửi thông báo trực tuyến tới khách hàng trên website!',
      data: updated,
      notification,
      emailNote: emailResult.note,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.put('/api/quotations/:id', requireAuth, (req: Request, res: Response) => {
  const updated = db.updateQuotationDetails(req.params.id, req.body);
  if (!updated) {
    res.status(404).json({ success: false, message: 'Không tìm thấy báo giá' });
    return;
  }
  res.json({ success: true, data: updated, message: 'Cập nhật thông tin báo giá thành công' });
});

app.delete('/api/quotations/:id', requireAuth, (req: Request, res: Response) => {
  const deleted = db.deleteQuotation(req.params.id);
  if (!deleted) {
    res.status(404).json({ success: false, message: 'Không tìm thấy báo giá' });
    return;
  }
  res.json({ success: true, message: 'Đã xóa yêu cầu báo giá' });
});

// --- ORDERS & VIETQR PAYMENTS ---
app.post('/api/orders', requireCustomerAuth, async (req: Request, res: Response) => {
  try {
    const customer = (req as any).customer;
    const { customerName, phoneNumber, address, items, paymentMethod, email, companyName, taxCode, notes } = req.body;

    if (!customerName || !String(customerName).trim() || !phoneNumber || !address || !String(address).trim()) {
      res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp đầy đủ thông tin: Họ tên, Số điện thoại và Địa chỉ nhận hàng.',
      });
      return;
    }

    if (!isValidVnPhone(phoneNumber)) {
      res.status(400).json({
        success: false,
        message: 'Số điện thoại nhận hàng không hợp lệ (10 chữ số Việt Nam, ví dụ: 0908123456).',
      });
      return;
    }

    if (email && String(email).trim() && !isValidEmail(email)) {
      res.status(400).json({
        success: false,
        message: 'Email nhận hóa đơn không đúng định dạng.',
      });
      return;
    }

    const method = paymentMethod || 'cod';
    if (!VALID_PAYMENT_METHODS.includes(method)) {
      res.status(400).json({
        success: false,
        message: 'Phương thức thanh toán không hợp lệ.',
      });
      return;
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({
        success: false,
        message: 'Giỏ hàng đang trống. Vui lòng chọn ít nhất một sản phẩm để đặt hàng.',
      });
      return;
    }

    for (const item of items) {
      const qty = Number(item?.quantity);
      if (!item?.productId || Number.isNaN(qty) || qty < 1) {
        res.status(400).json({
          success: false,
          message: 'Thông tin sản phẩm hoặc số lượng đặt hàng không hợp lệ (số lượng tối thiểu 1).',
        });
        return;
      }
      const existingProduct = db.getProductById(item.productId);
      if (!existingProduct) {
        res.status(400).json({
          success: false,
          message: `Sản phẩm (${item.productId}) không tồn tại trong hệ thống.`,
        });
        return;
      }
    }

    const newOrder = db.createOrder({
      customerId: customer.id,
      customerName,
      phoneNumber: cleanPhoneDigits(phoneNumber),
      email: email || customer.email,
      companyName,
      taxCode,
      address,
      notes,
      paymentMethod: method,
      items,
    });

    // Notify Admin about new order
    db.createNotification({
      recipientType: 'admin',
      title: `Đơn hàng mới ${newOrder.orderCode}`,
      message: `${newOrder.customerName} (${newOrder.phoneNumber}) đặt mua ${newOrder.items.length} sản phẩm - Tổng: ${new Intl.NumberFormat('vi-VN').format(newOrder.totalAmount)} đ (${newOrder.paymentMethod === 'bank_transfer' ? 'Chờ quét QR chuyển khoản' : 'COD / Hóa đơn'}).`,
      type: 'order_new',
      relatedId: newOrder.id,
      relatedCode: newOrder.orderCode,
      channelStatus: {
        inApp: true,
        email: 'skipped',
        phoneDispatch: 'logged',
      },
    });

    // If bank transfer, attach QR payload right away so UI can immediately render QR step
    let paymentQR: PaymentQRResponse | undefined;
    if (newOrder.paymentMethod === 'bank_transfer') {
      paymentQR = await generateOrderQrData({ orderId: newOrder.id });
    }

    res.status(201).json({
      success: true,
      message: newOrder.paymentMethod === 'bank_transfer'
        ? 'Đã tạo đơn hàng! Vui lòng quét mã QR để thanh toán chuyển khoản về tài khoản công ty Nam Việt.'
        : 'Đặt mua hàng thành công! Nam Việt sẽ sớm xác nhận và giao hàng cho quý khách.',
      data: newOrder,
      paymentQR,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Lỗi khi tạo đơn hàng' });
  }
});

app.post('/api/payments/qr', async (req: Request, res: Response) => {
  try {
    const { orderId, orderCode, amount } = req.body;
    if (!orderId && !orderCode && !amount) {
      res.status(400).json({ success: false, message: 'Thiếu thông tin orderId hoặc số tiền cần tạo mã QR.' });
      return;
    }
    if (orderId || orderCode) {
      const found = (orderId && db.getOrderById(orderId)) || (orderCode && db.getOrderById(orderCode));
      if (!found) {
        res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng để tạo mã QR.' });
        return;
      }
    } else if (Number.isNaN(Number(amount)) || Number(amount) <= 0) {
      res.status(400).json({ success: false, message: 'Số tiền tạo mã QR phải lớn hơn 0.' });
      return;
    }
    const qrData = await generateOrderQrData({ orderId, orderCode, amount });
    res.json({ success: true, data: qrData });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Lỗi tạo mã QR thanh toán' });
  }
});

app.post('/api/orders/:id/confirm-payment', requireCustomerOrAdminAuth, (req: Request, res: Response) => {
  try {
    const existing = db.getOrderById(req.params.id);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng.' });
      return;
    }
    if (!(req as any).isAdmin) {
      const customer = (req as any).customer;
      const owns = existing.customerId === customer.id || cleanPhoneDigits(existing.phoneNumber) === cleanPhoneDigits(customer.phoneNumber);
      if (!owns) {
        res.status(403).json({ success: false, message: 'Bạn không có quyền xác nhận thanh toán cho đơn hàng này.' });
        return;
      }
    }
    if (existing.status === 'da_huy') {
      res.status(400).json({ success: false, message: 'Không thể xác nhận thanh toán cho đơn hàng đã hủy.' });
      return;
    }

    const wasAlreadyPaid = existing.isPaid && existing.paymentStatus === 'da_thanh_toan';
    const { note } = req.body || {};
    const updated = db.confirmOrderPayment(req.params.id, note);
    if (!updated) {
      res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng.' });
      return;
    }

    if (!wasAlreadyPaid) {
      db.createNotification({
        recipientType: 'admin',
        title: `Khách đã thanh toán QR đơn ${updated.orderCode}`,
        message: `Khách hàng ${updated.customerName} (${updated.phoneNumber}) đã xác nhận chuyển khoản ${new Intl.NumberFormat('vi-VN').format(updated.totalAmount)} đ cho đơn ${updated.orderCode}. Kế toán kiểm tra đối soát & xuất kho.`,
        type: 'order_paid',
        relatedId: updated.id,
        relatedCode: updated.orderCode,
        channelStatus: {
          inApp: true,
          email: 'skipped',
          phoneDispatch: 'logged',
        },
      });

      db.createNotification({
        recipientType: 'customer',
        recipientId: updated.customerId,
        recipientPhone: updated.phoneNumber,
        recipientEmail: updated.email,
        title: `Thanh toán đơn hàng ${updated.orderCode} thành công`,
        message: `Hệ thống đã ghi nhận xác nhận chuyển khoản ${new Intl.NumberFormat('vi-VN').format(updated.totalAmount)} đ. Kho vận Nam Việt đang chuẩn bị giao hàng cho quý khách.`,
        type: 'order_paid',
        relatedId: updated.id,
        relatedCode: updated.orderCode,
        channelStatus: {
          inApp: true,
          email: 'logged',
          phoneDispatch: 'logged',
        },
      });
    }

    res.json({
      success: true,
      message: 'Xác nhận thanh toán thành công! Đơn hàng của quý khách đã được chuyển sang trạng thái Đã xác nhận.',
      data: updated,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get('/api/orders/my', requireCustomerAuth, (req: Request, res: Response) => {
  const customer = (req as any).customer;
  const list = db.getOrdersByCustomer(customer.id, customer.phoneNumber);
  res.json({ success: true, data: list });
});

app.get('/api/orders/lookup', (req: Request, res: Response) => {
  const code = (req.query.code as string) || '';
  const phone = (req.query.phone as string) || '';
  if (!code || !phone) {
    res.status(400).json({ success: false, message: 'Vui lòng cung cấp Mã đơn hàng và Số điện thoại để tra cứu.' });
    return;
  }
  const list = db.getOrdersByCustomer(undefined, phone, code);
  res.json({ success: true, data: list });
});

app.get('/api/orders/export/excel', requireAuth, (_req: Request, res: Response) => {
  try {
    const orders = db.getOrders();

    const statusLabels: Record<string, string> = {
      cho_xac_nhan: 'Chờ xác nhận',
      da_xac_nhan: 'Đã xác nhận',
      dang_giao_hang: 'Đang giao hàng',
      da_giao_hang: 'Đã giao thành công',
      da_huy: 'Đã hủy',
    };

    const paymentLabels: Record<string, string> = {
      cod: 'Thu tiền khi nhận hàng (COD)',
      bank_transfer: 'Chuyển khoản ngân hàng',
      company_invoice: 'Hóa đơn công ty / Công nợ',
    };

    const rows = orders.flatMap(o => {
      if (!o.items || o.items.length === 0) {
        return [{
          'Mã Đơn Hàng': o.orderCode,
          'Ngày Đặt Hàng': new Date(o.createdAt).toLocaleString('vi-VN'),
          'Khách Hàng': o.customerName,
          'Số Điện Thoại': o.phoneNumber,
          'Email': o.email || '',
          'Công Ty': o.companyName || '',
          'Mã Số Thuế': o.taxCode || '',
          'Địa Chỉ Giao Hàng': o.address,
          'Phương Thức Thanh Toán': paymentLabels[o.paymentMethod] || o.paymentMethod,
          'Đã Thanh Toán': o.isPaid ? 'Đã thanh toán' : 'Chưa thanh toán',
          'Trạng Thái Đơn': statusLabels[o.status] || o.status,
          'Sản Phẩm': 'Không có sản phẩm',
          'Mã SP': '',
          'Quy Cách': '',
          'Đơn Giá (VNĐ)': 0,
          'Số Lượng': 0,
          'Đơn Vị': '',
          'Thành Tiền SP (VNĐ)': 0,
          'Tiền Hàng (VNĐ)': o.subtotal,
          'Phí Giao Hàng (VNĐ)': o.shippingFee,
          'Tổng Thanh Toán (VNĐ)': o.totalAmount,
          'Ghi Chú Khách': o.notes || '',
          'Ghi Chú Nội Bộ': o.internalNotes || '',
        }];
      }

      return o.items.map((item, idx) => ({
        'Mã Đơn Hàng': o.orderCode,
        'Ngày Đặt Hàng': new Date(o.createdAt).toLocaleString('vi-VN'),
        'Khách Hàng': o.customerName,
        'Số Điện Thoại': o.phoneNumber,
        'Email': o.email || '',
        'Công Ty': o.companyName || '',
        'Mã Số Thuế': o.taxCode || '',
        'Địa Chỉ Giao Hàng': o.address,
        'Phương Thức Thanh Toán': paymentLabels[o.paymentMethod] || o.paymentMethod,
        'Đã Thanh Toán': o.isPaid ? 'Đã thanh toán' : 'Chưa thanh toán',
        'Trạng Thái Đơn': statusLabels[o.status] || o.status,
        'Sản Phẩm': item.productName,
        'Mã SP': item.productCode,
        'Quy Cách': item.packagingType || '',
        'Đơn Giá (VNĐ)': item.price,
        'Số Lượng': item.quantity,
        'Đơn Vị': item.unit,
        'Thành Tiền SP (VNĐ)': item.lineTotal,
        'Tiền Hàng (VNĐ)': idx === 0 ? o.subtotal : '',
        'Phí Giao Hàng (VNĐ)': idx === 0 ? o.shippingFee : '',
        'Tổng Thanh Toán (VNĐ)': idx === 0 ? o.totalAmount : '',
        'Ghi Chú Khách': o.notes || '',
        'Ghi Chú Nội Bộ': o.internalNotes || '',
      }));
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'DonHangNamViet');

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Disposition', 'attachment; filename="NamViet_DonHang_' + Date.now() + '.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/orders', requireAuth, (req: Request, res: Response) => {
  try {
    const status = req.query.status as any;
    const search = req.query.search as string;
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;

    const orders = db.getOrders({
      status,
      search,
      startDate,
      endDate,
    });

    res.json({ success: true, data: orders });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get('/api/orders/:id', requireCustomerOrAdminAuth, (req: Request, res: Response) => {
  const order = db.getOrderById(req.params.id);
  if (!order) {
    res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
    return;
  }
  if (!(req as any).isAdmin) {
    const customer = (req as any).customer;
    const owns = order.customerId === customer.id || cleanPhoneDigits(order.phoneNumber) === cleanPhoneDigits(customer.phoneNumber);
    if (!owns) {
      res.status(403).json({ success: false, message: 'Bạn không có quyền xem đơn hàng này.' });
      return;
    }
  }
  res.json({ success: true, data: order });
});

app.put('/api/orders/:id/status', requireAuth, (req: Request, res: Response) => {
  const { status, note } = req.body;
  if (!status || !VALID_ORDER_STATUSES.includes(status)) {
    res.status(400).json({ success: false, message: 'Trạng thái đơn hàng không hợp lệ.' });
    return;
  }
  const updated = db.updateOrderStatus(req.params.id, status, note);
  if (!updated) {
    res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
    return;
  }

  const labels: Record<string, string> = {
    cho_xac_nhan: 'Chờ xác nhận',
    da_xac_nhan: 'Đã xác nhận',
    dang_giao_hang: 'Đang giao hàng',
    da_giao_hang: 'Đã giao thành công',
    da_huy: 'Đã hủy đơn',
  };

  db.createNotification({
    recipientType: 'customer',
    recipientId: updated.customerId,
    recipientPhone: updated.phoneNumber,
    recipientEmail: updated.email,
    title: `Cập nhật đơn hàng ${updated.orderCode}: ${labels[status] || status}`,
    message: note || `Đơn hàng ${updated.orderCode} của quý khách đã chuyển sang trạng thái "${labels[status] || status}".`,
    type: 'order_status',
    relatedId: updated.id,
    relatedCode: updated.orderCode,
    channelStatus: {
      inApp: true,
      email: 'logged',
      phoneDispatch: 'logged',
    },
  });

  res.json({ success: true, data: updated, message: 'Cập nhật trạng thái đơn hàng thành công' });
});

app.put('/api/orders/:id', requireAuth, (req: Request, res: Response) => {
  const updated = db.updateOrderDetails(req.params.id, req.body);
  if (!updated) {
    res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
    return;
  }
  res.json({ success: true, data: updated, message: 'Cập nhật chi tiết đơn hàng thành công' });
});

app.delete('/api/orders/:id', requireAuth, (req: Request, res: Response) => {
  const deleted = db.deleteOrder(req.params.id);
  if (!deleted) {
    res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng để xóa' });
    return;
  }
  res.json({ success: true, message: 'Đã xóa đơn hàng thành công' });
});

// --- NOTIFICATIONS ---
app.get('/api/notifications/customer', requireCustomerAuth, (req: Request, res: Response) => {
  const customer = (req as any).customer;
  const list = db.getNotifications({
    recipientType: 'customer',
    recipientId: customer.id,
    phoneNumber: customer.phoneNumber,
    email: customer.email,
  });
  res.json({ success: true, data: list });
});

app.get('/api/notifications/admin', requireAuth, (_req: Request, res: Response) => {
  const list = db.getNotifications({ recipientType: 'admin' });
  res.json({ success: true, data: list });
});

app.get('/api/notifications/staff', requireAuth, (_req: Request, res: Response) => {
  const list = db.getNotifications({ recipientType: 'staff' });
  res.json({ success: true, data: list });
});

app.post('/api/notifications/:id/read', requireCustomerOrAdminAuth, (req: Request, res: Response) => {
  const updated = db.markNotificationRead(req.params.id);
  if (!updated) {
    res.status(404).json({ success: false, message: 'Không tìm thấy thông báo' });
    return;
  }
  res.json({ success: true, data: updated });
});

app.post('/api/notifications/read-all', requireCustomerOrAdminAuth, (req: Request, res: Response) => {
  const { recipientType } = req.body || {};
  const customer = (req as any).customer;
  const isAdmin = !!(req as any).isAdmin;
  if (recipientType === 'customer' && customer) {
    db.markAllNotificationsRead('customer', customer.id, customer.phoneNumber);
    res.json({ success: true });
    return;
  }
  if ((recipientType === 'admin' || recipientType === 'staff') && isAdmin) {
    db.markAllNotificationsRead(recipientType);
    res.json({ success: true });
    return;
  }
  res.status(403).json({ success: false, message: 'Không có quyền thực hiện thao tác đánh dấu thông báo này.' });
});

// --- COMPANY INFO ---
app.get('/api/company', (_req: Request, res: Response) => {
  res.json({ success: true, data: db.getCompanyInfo() });
});

app.put('/api/company', requireAuth, (req: Request, res: Response) => {
  const updated = db.updateCompanyInfo(req.body);
  res.json({ success: true, data: updated, message: 'Cập nhật thông tin công ty thành công' });
});

// --- TESTIMONIALS ---
app.get('/api/testimonials', (req: Request, res: Response) => {
  const onlyActive = req.query.all !== 'true';
  res.json({ success: true, data: db.getTestimonials(onlyActive) });
});

app.post('/api/testimonials', requireAuth, (req: Request, res: Response) => {
  if (!req.body.customerName || !req.body.feedback) {
    res.status(400).json({ success: false, message: 'Vui lòng nhập tên khách hàng và nội dung đánh giá.' });
    return;
  }
  const created = db.createTestimonial(req.body);
  res.status(201).json({ success: true, data: created, message: 'Thêm đánh giá đối tác thành công' });
});

app.put('/api/testimonials/:id', requireAuth, (req: Request, res: Response) => {
  const updated = db.updateTestimonial(req.params.id, req.body);
  if (!updated) {
    res.status(404).json({ success: false, message: 'Không tìm thấy đánh giá' });
    return;
  }
  res.json({ success: true, data: updated, message: 'Cập nhật đánh giá thành công' });
});

app.delete('/api/testimonials/:id', requireAuth, (req: Request, res: Response) => {
  const deleted = db.deleteTestimonial(req.params.id);
  if (!deleted) {
    res.status(404).json({ success: false, message: 'Không tìm thấy đánh giá' });
    return;
  }
  res.json({ success: true, message: 'Đã xóa đánh giá' });
});

// --- CONTACT MESSAGES ---
app.post('/api/contact-messages', (req: Request, res: Response) => {
  try {
    const { fullName, phone, email, message } = req.body;
    if (!fullName || !String(fullName).trim() || !phone || !message || !String(message).trim()) {
      res.status(400).json({ success: false, message: 'Vui lòng điền Họ tên, Số điện thoại và Nội dung liên hệ.' });
      return;
    }
    if (!isValidVnPhone(phone)) {
      res.status(400).json({ success: false, message: 'Số điện thoại liên hệ không hợp lệ (10 chữ số Việt Nam).' });
      return;
    }
    if (email && String(email).trim() && !isValidEmail(email)) {
      res.status(400).json({ success: false, message: 'Địa chỉ email liên hệ không đúng định dạng.' });
      return;
    }
    const created = db.createContactMessage({ ...req.body, phone: cleanPhoneDigits(phone) });
    res.status(201).json({
      success: true,
      message: 'Cảm ơn quý khách đã gửi tin nhắn liên hệ! Bộ phận chăm sóc khách hàng Nam Việt sẽ phản hồi ngay.',
      data: created,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get('/api/contact-messages', requireAuth, (_req: Request, res: Response) => {
  res.json({ success: true, data: db.getContactMessages() });
});

app.put('/api/contact-messages/:id/status', requireAuth, (req: Request, res: Response) => {
  const { status } = req.body;
  if (!status || !VALID_CONTACT_STATUSES.includes(status)) {
    res.status(400).json({ success: false, message: 'Trạng thái tin nhắn không hợp lệ.' });
    return;
  }
  const updated = db.updateContactMessageStatus(req.params.id, status);
  if (!updated) {
    res.status(404).json({ success: false, message: 'Không tìm thấy tin nhắn' });
    return;
  }
  res.json({ success: true, data: updated });
});

// --- DASHBOARD SUMMARY ---
app.get('/api/dashboard/summary', requireAuth, (_req: Request, res: Response) => {
  const summary = db.getDashboardSummary();
  res.json({ success: true, data: summary });
});

// --- SWAGGER / OPENAPI SPEC ---
app.get('/api/docs/spec', (_req: Request, res: Response) => {
  const openApiSpec = {
    openapi: '3.0.0',
    info: {
      title: 'Nam Viet Desiccant RESTful Web API',
      version: '2.1.0',
      description: 'Hệ thống REST API thương mại điện tử hạt hút ẩm Nam Việt Desiccant.',
    },
    servers: [{ url: '/api', description: 'API Server' }],
    paths: {
      '/health': { get: { summary: 'Kiểm tra trạng thái máy chủ API' } },
      '/company': { get: { summary: 'Thông tin công ty & VietQR' }, put: { summary: 'Cập nhật thông tin công ty (Admin)' } },
      '/categories': { get: { summary: 'Danh sách danh mục' }, post: { summary: 'Tạo danh mục (Admin)' } },
      '/products': { get: { summary: 'Danh sách sản phẩm' }, post: { summary: 'Tạo sản phẩm (Admin)' } },
      '/prices': { get: { summary: 'Bảng giá sỉ theo số lượng' }, post: { summary: 'Thêm mức giá (Admin)' } },
      '/staff': { get: { summary: 'Danh sách nhân viên tư vấn báo giá' }, post: { summary: 'Thêm nhân viên (Admin)' } },
      '/customer-auth/register': { post: { summary: 'Đăng ký tài khoản khách hàng' } },
      '/customer-auth/login': { post: { summary: 'Đăng nhập tài khoản khách hàng' } },
      '/customer-auth/me': { get: { summary: 'Hồ sơ khách hàng hiện tại' } },
      '/auth/login': { post: { summary: 'Đăng nhập quản trị viên' } },
      '/orders': { post: { summary: 'Tạo đơn hàng (Yêu cầu đăng nhập khách hàng)' }, get: { summary: 'Danh sách đơn hàng (Admin)' } },
      '/orders/{id}/confirm-payment': { post: { summary: 'Xác nhận thanh toán VietQR' } },
      '/payments/qr': { post: { summary: 'Tạo mã VietQR theo đơn hàng hoặc số tiền' } },
      '/quotations': { post: { summary: 'Gửi yêu cầu báo giá (hỗ trợ báo giá gấp & phân công nhân viên)' }, get: { summary: 'Danh sách yêu cầu báo giá (Admin)' } },
      '/quotations/{id}/reply': { post: { summary: 'Admin phản hồi & gửi báo giá cho khách' } },
      '/notifications/customer': { get: { summary: 'Thông báo của khách hàng' } },
      '/notifications/admin': { get: { summary: 'Thông báo quản trị viên' } },
      '/dashboard/summary': { get: { summary: 'Tổng quan doanh thu & đơn hàng (Admin)' } },
    },
  };
  res.json(openApiSpec);
});

// --- API 404 & ERROR HANDLERS ---
app.all('/api/*', (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `API endpoint ${req.method} ${req.originalUrl} không tồn tại.`,
  });
});

app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      success: false,
      message: 'Dữ liệu JSON gửi lên không hợp lệ.',
    });
    return;
  }
  if (req.originalUrl.startsWith('/api')) {
    res.status(err?.status || 500).json({
      success: false,
      message: err?.message || 'Lỗi xử lý máy chủ API.',
    });
    return;
  }
  next(err);
});

// ==========================================
// VITE DEV SERVER / STATIC ASSETS
// ==========================================
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n======================================================`);
    console.log(`NAM VIET DESICCANT FULL-STACK SERVER IS RUNNING`);
    console.log(`Port: ${PORT}`);
    console.log(`Local: http://localhost:${PORT}`);
    console.log(`======================================================\n`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
