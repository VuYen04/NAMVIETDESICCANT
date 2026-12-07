import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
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
  DashboardSummary,
  CustomerOrder,
  OrderItem,
  OrderStatus,
  PaymentMethod,
} from '../types/index.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'namviet_db.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

interface DatabaseSchema {
  categories: Category[];
  products: Product[];
  prices: ProductPriceTier[];
  quotations: QuotationRequest[];
  orders: CustomerOrder[];
  company: CompanyInfo;
  testimonials: CustomerTestimonial[];
  contactMessages: ContactMessage[];
  adminUsers: (AdminUser & { passwordHash: string; salt: string })[];
  customerUsers: (CustomerUser & { passwordHash: string; salt: string })[];
  salesStaff: (SalesStaff & { passwordHash?: string; salt?: string })[];
  notifications: NotificationItem[];
  quoteCounter: number;
  orderCounter: number;
}

// Password hashing utility using PBKDF2
function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, actualSalt, 10000, 64, 'sha512').toString('hex');
  return { hash, salt: actualSalt };
}

function verifyPassword(password: string, hash: string, salt: string): boolean {
  const computed = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
  return computed === hash;
}

// Initial Seed Data
const defaultAdminSalt = 'namviet_secure_salt_2026';
const defaultAdminPass = 'Admin@123456';
const defaultAdminHash = hashPassword(defaultAdminPass, defaultAdminSalt).hash;

const defaultCustomerSalt = 'namviet_customer_salt_2026';
const defaultCustomerPass = 'KhachHang@123';
const defaultCustomerHash = hashPassword(defaultCustomerPass, defaultCustomerSalt).hash;

const defaultStaffSalt = 'namviet_staff_salt_2026';
const defaultStaffPass = 'NamViet@123';
const defaultStaffHash = hashPassword(defaultStaffPass, defaultStaffSalt).hash;

const initialSalesStaff: (SalesStaff & { passwordHash?: string; salt?: string })[] = [
  {
    id: 'staff-1',
    fullName: 'Nguyễn Thị Thanh Xuân',
    roleTitle: 'Chuyên viên Báo giá & Tư vấn',
    phoneNumber: '0967895033',
    zaloUrl: 'https://zalo.me/0967895033',
    email: 'thanhxuan@namvietdesiccant.vn',
    region: 'Kho TP.HCM & Miền Nam',
    isActive: true,
    isDefault: true,
    passwordHash: defaultStaffHash,
    salt: defaultStaffSalt,
  },
  {
    id: 'staff-2',
    fullName: 'Đặng Thị Ngọc Dương',
    roleTitle: 'Chuyên viên Báo giá Doanh nghiệp',
    phoneNumber: '0933385857',
    zaloUrl: 'https://zalo.me/0933385857',
    email: 'ngocduong@namvietdesiccant.vn',
    region: 'Kho TP.HCM & KCN Miền Đông',
    isActive: true,
    isDefault: false,
    passwordHash: defaultStaffHash,
    salt: defaultStaffSalt,
  },
  {
    id: 'staff-3',
    fullName: 'Cao Thành Bách Thiên',
    roleTitle: 'Chuyên viên Báo giá & Kỹ thuật',
    phoneNumber: '0387045640',
    zaloUrl: 'https://zalo.me/0387045640',
    email: 'bachthien@namvietdesiccant.vn',
    region: 'Kho Hà Nội & Miền Bắc',
    isActive: true,
    isDefault: false,
    passwordHash: defaultStaffHash,
    salt: defaultStaffSalt,
  },
  {
    id: 'staff-4',
    fullName: 'Đặng Thị Mỹ Tiên',
    roleTitle: 'Chuyên viên Báo giá & Xuất nhập khẩu',
    phoneNumber: '0372947873',
    zaloUrl: 'https://zalo.me/0372947873',
    email: 'mytien@namvietdesiccant.vn',
    region: 'Toàn quốc & Đơn hàng Gấp',
    isActive: true,
    isDefault: false,
    passwordHash: defaultStaffHash,
    salt: defaultStaffSalt,
  },
];

const initialCustomerUsers: (CustomerUser & { passwordHash: string; salt: string })[] = [
  {
    id: 'cust-1',
    fullName: 'Trần Văn An',
    phoneNumber: '0908123456',
    email: 'khachhang@namviet.vn',
    companyName: 'Công ty TNHH Bao Bì An Phát',
    taxCode: '0318991122',
    address: 'Số 15 Đường D1, KCN Tân Bình, TP. Hồ Chí Minh',
    passwordHash: defaultCustomerHash,
    salt: defaultCustomerSalt,
    createdAt: '2026-01-10T08:00:00Z',
  },
];

const initialCategories: Category[] = [
  {
    id: 'cat-1',
    name: 'Hạt hút ẩm Silica Gel trắng',
    slug: 'silica-gel-trang',
    description: 'Hạt hút ẩm Silica Gel trong suốt, độ tinh khiết cao, khả năng hấp phụ ẩm từ 35-40% trọng lượng.',
    iconName: 'Droplets',
    orderIndex: 1,
    isActive: true,
  },
  {
    id: 'cat-2',
    name: 'Hạt hút ẩm Silica Gel chỉ thị màu',
    slug: 'silica-gel-chi-thi-mau',
    description: 'Silica Gel đổi màu từ Xanh sang Hồng hoặc từ Cam sang Xanh đậm khi bão hòa độ ẩm.',
    iconName: 'Sparkles',
    orderIndex: 2,
    isActive: true,
  },
  {
    id: 'cat-3',
    name: 'Hạt hút ẩm Clay (Đất sét hoạt tính)',
    slug: 'hat-hut-am-clay',
    description: 'Hút ẩm nguồn gốc khoáng sét Montmorillonite tự nhiên, thân thiện môi trường, chi phí tối ưu.',
    iconName: 'Mountain',
    orderIndex: 3,
    isActive: true,
  },
  {
    id: 'cat-4',
    name: 'Hạt hút ẩm Molecular Sieve (Sàng phân tử)',
    slug: 'molecular-sieve',
    description: 'Vật liệu hấp phụ chọn lọc 3A, 4A, 13X, hút ẩm sâu đến điểm sương -80°C.',
    iconName: 'Cpu',
    orderIndex: 4,
    isActive: true,
  },
  {
    id: 'cat-5',
    name: 'Hạt hút ẩm Calcium Chloride (Hút ẩm mạnh)',
    slug: 'calcium-chloride',
    description: 'Hút ẩm CaCl2 biến thành dạng gel cô đặc, khả năng hút ẩm vượt trội lên tới 250-300% trọng lượng.',
    iconName: 'Container',
    orderIndex: 5,
    isActive: true,
  },
  {
    id: 'cat-6',
    name: 'Túi hút ẩm đóng gói sẵn',
    slug: 'tui-hut-am-dong-goi',
    description: 'Quy cách từ 1g, 2g, 5g, 10g đến 1000g, màng vải không dệt Spunbond, giấy Tyvek, màng OPP.',
    iconName: 'Package',
    orderIndex: 6,
    isActive: true,
  },
  {
    id: 'cat-7',
    name: 'Dây treo Container & Phụ kiện hút ẩm',
    slug: 'day-treo-container-phu-kien',
    description: 'Dây treo container 1kg - 2kg có móc treo tiện lợi và Thẻ chỉ thị đo độ ẩm 3-spot, 6-spot.',
    iconName: 'Truck',
    orderIndex: 7,
    isActive: true,
  },
];

const initialProducts: Product[] = [
  {
    id: 'prod-sg-01',
    code: 'NV-SGW-25K',
    name: 'Hạt Hút Ẩm Silica Gel Trắng Nguyên Bao 25Kg',
    slug: 'hat-hut-am-silica-gel-trang-25kg',
    categoryId: 'cat-1',
    categoryName: 'Hạt hút ẩm Silica Gel trắng',
    shortDescription: 'Silica Gel trắng kích cỡ hạt 2-4mm, độ hút ẩm ≥ 35% tại 90% RH. Đóng bao 25kg chuẩn xuất khẩu.',
    description: 'Hạt hút ẩm Silica Gel trắng Nam Việt được nhập khẩu chính ngạch với độ tinh khiết cao (SiO2 ≥ 99.2%). Hạt tròn đều, không vỡ vụn, không sinh bụi, độ bền cơ học cao. Sản phẩm đạt tiêu chuẩn kiểm nghiệm an toàn RoHS, REACH, Halogen-Free, an toàn khi sử dụng trong ngành dệt may, da giày, linh kiện điện tử và dược phẩm.',
    imageUrl: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=800&q=80',
    additionalImages: [
      'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=800&q=80'
    ],
    specs: [
      { property: 'Hàm lượng SiO2', value: '≥ 99.2%' },
      { property: 'Kích thước hạt', value: '2.0 - 4.0 mm (hoặc 1.0 - 3.0 mm tùy chọn)' },
      { property: 'Tỷ lệ hút ẩm (RH=20%)', value: '≥ 10.5%' },
      { property: 'Tỷ lệ hút ẩm (RH=50%)', value: '≥ 23.0%' },
      { property: 'Tỷ lệ hút ẩm (RH=90%)', value: '≥ 35.5%' },
      { property: 'Độ ẩm ban đầu', value: '≤ 1.5%' },
      { property: 'Độ pH dung dịch', value: '4.0 - 7.0' },
      { property: 'Tiêu chuẩn', value: 'RoHS 2.0, REACH, ISO 9001:2015' },
    ],
    packaging: [
      { size: 'Bao 25kg', material: 'Bao PP dệt có lót PE chống ẩm 2 lớp', packingType: 'Bao nguyên kiện' },
      { size: 'Pallet 1 tấn', material: '40 bao x 25kg quấn màng co PE bảo vệ', packingType: 'Pallet gỗ hun trùng ISPM 15' },
    ],
    applications: [
      'Bảo quản linh kiện điện tử, vi mạch, máy móc chính xác',
      'Đóng gói xuất khẩu hàng may mặc, giày da, túi xách cao cấp',
      'Chống ẩm kho bảo quản nông sản khô, bánh kẹo, dược phẩm',
      'Bảo quản thiết bị quang học, ống kính máy ảnh, đồ thủ công mỹ nghệ'
    ],
    advantages: [
      'Khả năng hấp thụ hơi nước nhanh và dung lượng cao',
      'Hạt rắn chắc, chống ma sát mài mòn, tỷ lệ vỡ vụn < 0.2%',
      'Không độc hại, không ăn mòn kim loại, không sinh nhiệt',
      'Đầy đủ hồ sơ CO/CQ, MSDS, Test Report của SGS / Intertek'
    ],
    storageInstructions: 'Bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp. Luôn buộc kín miệng bao sau khi mở lấy hàng.',
    basePrice: null, // Liên hệ để nhận báo giá
    priceUnit: 'kg',
    stockStatus: 'in_stock',
    stockQuantityNote: 'Sẵn hàng kho Hà Nội và TP.HCM (Sản lượng cung ứng > 200 tấn/tháng)',
    isFeatured: true,
    isActive: true,
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-11-01T10:00:00Z',
  },
  {
    id: 'prod-sg-02',
    code: 'NV-SGB-BLUE',
    name: 'Hạt Hút Ẩm Silica Gel Chỉ Thị Màu Xanh (Blue Silica Gel)',
    slug: 'silica-gel-chi-thi-mau-xanh',
    categoryId: 'cat-2',
    categoryName: 'Hạt hút ẩm Silica Gel chỉ thị màu',
    shortDescription: 'Hạt hút ẩm đổi màu từ Xanh dương sang Hồng phấn khi no ẩm, dễ dàng theo dõi trực quan.',
    description: 'Silica Gel Xanh được tẩm muối chỉ thị Cobalt Chloride, khi ở trạng thái khô có màu xanh coban đậm đặc trưng. Khi hấp phụ ẩm đạt mức bão hòa, hạt chuyển dần sang màu hồng phấn hoặc tím nhạt, báo hiệu cần thay thế hoặc sấy hoàn nguyên.',
    imageUrl: 'https://images.unsplash.com/photo-1579165466791-788226ab77b6?auto=format&fit=crop&w=800&q=80',
    specs: [
      { property: 'Thành phần', value: 'SiO2 + Chỉ thị màu Cobalt Chloride' },
      { property: 'Màu trạng thái khô', value: 'Xanh dương đậm (Dark Blue)' },
      { property: 'Màu khi no ẩm', value: 'Hồng phấn / Tím nhạt (Pink)' },
      { property: 'Kích thước hạt', value: '2.0 - 5.0 mm' },
      { property: 'Khả năng hút ẩm', value: '≥ 28% tại RH=80%' },
      { property: 'Khả năng hoàn nguyên', value: 'Sấy ở 120°C - 150°C tái sử dụng nhiều lần' },
    ],
    packaging: [
      { size: 'Bao 25kg', material: 'Bao nhựa PE chống ẩm kín khí', packingType: 'Bao nguyên thùng' },
      { size: 'Hộp 1kg / 5kg', material: 'Hộp nhựa PE niêm phong', packingType: 'Thùng carton' },
    ],
    applications: [
      'Máy biến áp điện lực và bình thở máy biến thế',
      'Tủ điện công nghiệp, trạm viễn thông ngoài trời',
      'Hộp chống ẩm bảo quản máy ảnh, ống kính và thiết bị phòng thí nghiệm',
      'Pha trộn tỷ lệ 5-10% với Silica Gel trắng để theo dõi độ ẩm buồng chứa'
    ],
    advantages: [
      'Nhận biết độ bão hòa ẩm tức thì bằng mắt thường không cần máy đo',
      'Độ nhạy chuyển màu cao, rõ ràng',
      'Có thể tái sinh nhiều lần bằng nhiệt giúp tiết kiệm chi phí'
    ],
    storageInstructions: 'Bảo quản nơi tuyệt đối khô ráo, đậy kín nắp/buộc miệng túi ngay sau khi sử dụng để tránh chuyển màu sớm.',
    basePrice: null,
    priceUnit: 'kg',
    stockStatus: 'in_stock',
    stockQuantityNote: 'Sẵn hàng kho 50 tấn',
    isFeatured: true,
    isActive: true,
    createdAt: '2026-02-10T08:00:00Z',
    updatedAt: '2026-11-05T09:30:00Z',
  },
  {
    id: 'prod-sg-03',
    code: 'NV-SGO-ORANGE',
    name: 'Hạt Hút Ẩm Silica Gel Chỉ Thị Màu Cam Không Độc Hại',
    slug: 'silica-gel-chi-thi-mau-cam-an-toan',
    categoryId: 'cat-2',
    categoryName: 'Hạt hút ẩm Silica Gel chỉ thị màu',
    shortDescription: 'Chỉ thị màu Cam đổi sang Xanh lục khi hút ẩm, không chứa kim loại nặng DMF/Cobalt, đạt chuẩn EU.',
    description: 'Sản phẩm Silica Gel Cam sử dụng chất chỉ thị hữu cơ an toàn Methyl Violet, thân thiện tuyệt đối với môi trường và sức khỏe con người. Khi khô hạt có màu cam sáng, khi hút nước chuyển sang màu xanh đậm. Đạt tiêu chuẩn khắt khe xuất khẩu thị trường Châu Âu và Mỹ.',
    imageUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80',
    specs: [
      { property: 'Chất chỉ thị', value: 'Chỉ thị hữu cơ màu cam (Không Cobalt)' },
      { property: 'Đổi màu', value: 'Cam sáng sang Xanh lục (Dark Green)' },
      { property: 'Đạt chuẩn môi trường', value: 'RoHS, REACH SVHC Non-toxic, DMF-Free' },
      { property: 'Độ hút ẩm', value: '≥ 30% tại RH=80%' },
    ],
    packaging: [
      { size: 'Bao 25kg', material: 'Thùng carton lót túi nhôm phức hợp 2 lớp', packingType: 'Bao chuẩn' }
    ],
    applications: [
      'Ngành dược phẩm, thực phẩm dinh dưỡng xuất khẩu Âu - Mỹ',
      'Linh kiện vi mạch bán dẫn và quang điện tử cao cấp',
      'Thiết bị y tế và thiết bị đo lường phân tích'
    ],
    advantages: [
      '100% không độc hại, không nguy cơ ô nhiễm môi trường',
      'Dễ dàng đáp ứng kiểm tra SGS của các khách hàng EU khó tính',
      'Độ bền hạt cao, tái sinh sấy được ở nhiệt độ 100-120°C'
    ],
    storageInstructions: 'Bảo quản kín khí trong bao nhôm phức hợp ban đầu, tránh tiếp xúc không khí tự nhiên lâu.',
    basePrice: null,
    priceUnit: 'kg',
    stockStatus: 'in_stock',
    stockQuantityNote: 'Hàng sẵn kho - Giao ngay trong ngày',
    isFeatured: false,
    isActive: true,
    createdAt: '2026-03-01T08:00:00Z',
    updatedAt: '2026-11-06T14:00:00Z',
  },
  {
    id: 'prod-clay-01',
    code: 'NV-CLAY-ACT',
    name: 'Hạt Hút Ẩm Clay Tự Nhiên (Đất Sét Hoạt Tính Bentonite)',
    slug: 'hat-hut-am-clay-bentonite-tu-nhien',
    categoryId: 'cat-3',
    categoryName: 'Hạt hút ẩm Clay (Đất sét hoạt tính)',
    shortDescription: 'Hạt khoáng sét Montmorillonite thiên nhiên, đạt chuẩn quân sự Mỹ MIL-D-3464E và DIN 55473.',
    description: 'Hạt hút ẩm Clay Nam Việt được tinh chế từ khoáng sét Bentonite/Montmorillonite tự nhiên qua quá trình hoạt hóa nhiệt và vo viên đặc biệt. Sản phẩm có khả năng hút ẩm ổn định trong dải độ ẩm trung bình, phân hủy sinh học 100%, giá thành tiết kiệm 30-40% so với Silica Gel tổng hợp.',
    imageUrl: 'https://images.unsplash.com/photo-1590402494682-cd3fb53b1f70?auto=format&fit=crop&w=800&q=80',
    specs: [
      { property: 'Gốc vật liệu', value: 'Bentonite Clay / Montmorillonite tự nhiên' },
      { property: 'Màu sắc hạt', value: 'Xám nâu / xám tro hạt tròn đều' },
      { property: 'Kích cỡ hạt', value: '1.0 - 4.0 mm' },
      { property: 'Độ hút ẩm theo chuẩn MIL-D-3464E', value: 'Hút ≥ 16% tại RH=40%, ≥ 22% tại RH=80%' },
      { property: 'Độ phân hủy', value: '100% tự phân hủy sinh học trong đất' },
      { property: 'Độ bụi', value: '< 0.05% (cực sạch)' },
    ],
    packaging: [
      { size: 'Bao 25kg', material: 'Bao Kraft lót PE 3 lớp chống thấm', packingType: 'Bao nguyên kiện' },
      { size: 'Túi đơn vị Unit Pack', material: 'Túi vải dệt hoặc giấy Tyvek (1/6 Unit, 1/3 Unit, 1 Unit, 2 Unit)', packingType: 'Thùng carton' },
    ],
    applications: [
      'Xuất khẩu đồ gỗ nội thất, mây tre đan cao cấp sang thị trường Mỹ, Nhật',
      'Đóng gói quần áo thời trang, phụ kiện may mặc thương hiệu lớn',
      'Bảo vệ phụ tùng kim loại, linh kiện cơ khí chính xác chống rỉ sét',
      'Sản phẩm định hướng sản xuất xanh, kinh tế tuần hoàn và bền vững'
    ],
    advantages: [
      'Nguyên liệu 100% tự nhiên không hóa chất nhân tạo',
      'Giá thành cực kỳ kinh tế cho các nhà máy sản xuất quy mô lớn',
      'Được các hiệp hội bảo vệ môi trường quốc tế khuyến nghị sử dụng'
    ],
    storageInstructions: 'Để trên pallet cao hơn mặt sàn ít nhất 15cm, bảo quản nơi thoáng mát khô ráo.',
    basePrice: null,
    priceUnit: 'kg',
    stockStatus: 'in_stock',
    stockQuantityNote: 'Sẵn hàng kho 100 tấn tại kho Hải Phòng & Bình Dương',
    isFeatured: true,
    isActive: true,
    createdAt: '2026-03-15T08:00:00Z',
    updatedAt: '2026-11-04T11:20:00Z',
  },
  {
    id: 'prod-ms-01',
    code: 'NV-MS-4A',
    name: 'Hạt Hút Ẩm Sàng Phân Tử Molecular Sieve 4A & 13X',
    slug: 'molecular-sieve-sang-phan-tu-4a-13x',
    categoryId: 'cat-4',
    categoryName: 'Hạt hút ẩm Molecular Sieve (Sàng phân tử)',
    shortDescription: 'Zeolite nhân tạo kích thước lỗ mao quản 4 Angstrom, hút ẩm sâu và tốc độ cực nhanh.',
    description: 'Molecular Sieve (Sàng phân tử) là khoáng Zeolite kiềm alumino-silicat có cấu trúc tinh thể mạng lưới đồng đều. Sản phẩm có khả năng hút ẩm triệt để ngay cả ở điều kiện độ ẩm tương đối cực thấp (RH < 10%) và nhiệt độ cao lên đến 100°C mà các chất hút ẩm thông thường bị suy giảm.',
    imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80',
    specs: [
      { property: 'Đường kính mao quản', value: '4Å (Loại 4A) hoặc 10Å (Loại 13X)' },
      { property: 'Kích thước viên', value: '1.6 - 2.5 mm hoặc 3.0 - 5.0 mm' },
      { property: 'Khả năng hút nước (RH=10%)', value: '≥ 18%' },
      { property: 'Điểm sương đạt được', value: 'Đến -70°C / -80°C' },
      { property: 'Độ nén nghiền', value: '≥ 30 N/viên (rất cứng)' },
    ],
    packaging: [
      { size: 'Thùng phuy sắt 140kg / 150kg', material: 'Thùng phuy thép hàn kín có vòng đai siết cao su', packingType: 'Thùng phuy xuất khẩu' },
      { size: 'Thùng carton 25kg', material: 'Túi nhôm hút chân không bên trong', packingType: 'Thùng carton' },
    ],
    applications: [
      'Điền đầy thanh nhôm cữ kính hộp cách âm cách nhiệt (Insulating Glass)',
      'Hệ thống sấy khí nén công nghiệp và máy tạo khí Oxy/Nitơ PSA',
      'Khử nước sâu trong đường ống dầu khí, gas LPG, chất làm lạnh ga lạnh',
      'Bảo quản linh kiện vi mạch điện tử cấp quân sự và hàng không vũ trụ'
    ],
    advantages: [
      'Hút ẩm sâu nhất trong tất cả các dòng hút ẩm thương mại',
      'Khả năng hút ẩm bền bỉ ở nhiệt độ cao đến 90°C',
      'Độ cứng cơ học cao, tuyệt đối không tạo bụi gây nghẽn van hệ thống'
    ],
    storageInstructions: 'Niêm phong kín tuyệt đối bằng thùng kim loại hoặc bao nhôm chân không. Tránh mở nắp khi chưa nạp liệu.',
    basePrice: null,
    priceUnit: 'kg',
    stockStatus: 'in_stock',
    stockQuantityNote: 'Sẵn hàng kho 30 tấn',
    isFeatured: false,
    isActive: true,
    createdAt: '2026-04-01T08:00:00Z',
    updatedAt: '2026-11-02T16:00:00Z',
  },
  {
    id: 'prod-cacl2-01',
    code: 'NV-CACL2-POWDER',
    name: 'Bột Hút Ẩm Calcium Chloride CaCl2 Đóng Túi Gel Hút Cực Mạnh',
    slug: 'bot-hut-am-calcium-chloride-cacl2-gel',
    categoryId: 'cat-5',
    categoryName: 'Hạt hút ẩm Calcium Chloride (Hút ẩm mạnh)',
    shortDescription: 'Hút ẩm CaCl2 biến tính hút nước lên đến 200 - 300% trọng lượng, biến thành chất gel không chảy nước.',
    description: 'Chất hút ẩm Calcium Chloride công thức cải tiến kết hợp polymer tạo gel đặc biệt. Sau khi hút ẩm từ không khí, bột CaCl2 tự động chuyển hóa thành dạng gel đông đặc cố định trong túi, ngăn ngừa hoàn toàn nguy cơ rò rỉ nước làm hỏng hàng hóa trong suốt hành trình vận chuyển dài ngày trên biển.',
    imageUrl: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=800&q=80',
    specs: [
      { property: 'Thành phần', value: 'CaCl2 tinh khiết 94% + Chất giữ gel Polymer an toàn' },
      { property: 'Độ hút ẩm tối đa', value: '≥ 250% - 300% trọng lượng riêng' },
      { property: 'Thời gian tác dụng', value: 'Kéo dài 60 - 90 ngày liên tục' },
      { property: 'Hiện tượng sau hút ẩm', value: 'Chuyển hóa hoàn toàn thành Gel đông kết' },
      { property: 'Công nghệ bao bì', value: 'Màng thẩm thấu 1 chiều Tyvek Dupont chống tràn 100%' },
    ],
    packaging: [
      { size: 'Túi 25g, 50g, 100g', material: 'Màng Tyvek 1 chiều ép nhiệt siêu âm', packingType: 'Thùng carton 500 túi' },
      { size: 'Túi 1000g kèm móc treo', material: 'Vải không dệt 2 lớp + móc nhựa cứng treo vách container', packingType: 'Thùng carton 14 túi' },
    ],
    applications: [
      'Chống hiện tượng "mưa container" (Container Rain) khi vận chuyển đường biển',
      'Bảo quản nông sản xuất khẩu khối lượng lớn: Cà phê, tiêu, hạt điều, gạo',
      'Đồ gỗ nội thất, thủ công mỹ nghệ, máy móc siêu trường siêu trọng trong container'
    ],
    advantages: [
      'Dung tích hút ẩm gấp 6 - 8 lần so với Silica Gel truyền thống',
      'Tiết kiệm không gian đóng gói và giảm số lượng gói cần dùng',
      'Túi màng thở 1 chiều ngăn nước thấm ngược ra ngoài tuyệt đối'
    ],
    storageInstructions: 'Bảo quản nguyên trong thùng carton có bao PE bọc kín, nhiệt độ phòng.',
    basePrice: null,
    priceUnit: 'gói',
    stockStatus: 'in_stock',
    stockQuantityNote: 'Sẵn hàng kho 10.000 túi các loại',
    isFeatured: true,
    isActive: true,
    createdAt: '2026-04-15T08:00:00Z',
    updatedAt: '2026-11-07T08:45:00Z',
  },
  {
    id: 'prod-pkt-01',
    code: 'NV-PKT-SERIES',
    name: 'Gói Hút Ẩm Đóng Túi Sẵn (1g, 2g, 5g, 10g, 20g, 50g, 100g)',
    slug: 'goi-hut-am-dong-tui-san-du-size',
    categoryId: 'cat-6',
    categoryName: 'Túi hút ẩm đóng gói sẵn',
    shortDescription: 'Túi hút ẩm định lượng sẵn theo yêu cầu từ 1g đến 500g. Màng vải không dệt Spunbond, giấy Tyvek, màng OPP.',
    description: 'Nam Việt sở hữu hệ thống máy đóng gói tự động tốc độ cao, nhận gia công và cung cấp sẵn các quy cách gói hút ẩm từ siêu nhỏ 1g cho vỉ thuốc, gói bánh, hộp trang sức, đến gói 100g, 250g, 500g cho thùng hàng carton lớn. In ấn logo, cảnh báo "DO NOT EAT / KHÔNG ĐƯỢC ĂN" sắc nét bằng mực in thực phẩm an toàn.',
    imageUrl: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80',
    specs: [
      { property: 'Chất liệu ruột', value: 'Silica Gel trắng / Clay Bentonite / Chỉ thị màu' },
      { property: 'Chất liệu vỏ bao bì', value: 'Vải không dệt (Non-woven), Giấy phức hợp, Màng OPP bóng, Giấy Tyvek DuPont' },
      { property: 'Định lượng đóng gói', value: '1g, 2g, 3g, 5g, 10g, 20g, 30g, 50g, 100g, 200g, 500g, 1000g' },
      { property: 'Công nghệ mép hàn', value: 'Hàn nhiệt siêu âm 3 biên hoặc 4 biên chắc chắn, chịu lực nén 20kg' },
      { property: 'Chứng nhận bao bì', value: 'Đạt chuẩn tiếp xúc thực phẩm & dược phẩm' },
    ],
    packaging: [
      { size: 'Gói 1g - 2g', material: 'Đóng 1000 gói/túi PE hút chân không', packingType: 'Thùng 10.000 gói' },
      { size: 'Gói 5g - 10g', material: 'Đóng 500 gói/túi PE hút chân không', packingType: 'Thùng 5.000 gói' },
      { size: 'Gói 50g - 100g', material: 'Đóng 100 gói/túi PE hút chân không', packingType: 'Thùng 1.000 gói' },
    ],
    applications: [
      'Gói 1g - 2g: Bánh trung thu, thực phẩm khô, bánh kẹo, chai lọ dược phẩm',
      'Gói 5g - 10g: Hộp giày thể thao, túi da, ví da, áo khoác dệt may',
      'Gói 20g - 50g: Hộp đàn guitar, thiết bị máy móc nhỏ, camera lens',
      'Gói 100g - 500g: Thùng carton đóng hàng xuất khẩu linh kiện điện máy'
    ],
    advantages: [
      'Bao bì dai chắc, không bục mép khi va đập trong quá trình vận chuyển',
      'Nhận in tên thương hiệu, logo của khách hàng lên bao bì túi hút ẩm theo đơn đặt hàng',
      'Định lượng chuẩn xác bằng cân điện tử vi sai tự động'
    ],
    storageInstructions: 'Để nguyên trong bao bì hút chân không kín, chỉ bóc túi khi chuẩn bị đóng hàng vào bao bì sản phẩm.',
    basePrice: null,
    priceUnit: 'gói',
    stockStatus: 'in_stock',
    stockQuantityNote: 'Sẵn hàng kho tất cả các kích cỡ phổ biến. Nhận sản xuất quy cách riêng từ 5.000 gói',
    isFeatured: true,
    isActive: true,
    createdAt: '2026-05-01T08:00:00Z',
    updatedAt: '2026-11-08T10:15:00Z',
  },
  {
    id: 'prod-cont-01',
    code: 'NV-CONT-POLE',
    name: 'Dây Treo Hút Ẩm Container Nam Việt 1000g & 2000g',
    slug: 'day-treo-hut-am-container-1kg-2kg',
    categoryId: 'cat-7',
    categoryName: 'Dây treo Container & Phụ kiện hút ẩm',
    shortDescription: 'Thanh treo chuyên dụng cho container 20ft và 40ft, khả năng hút ẩm cực đại, móc treo chắc chắn.',
    description: 'Dây treo hút ẩm container Nam Việt được thiết kế với dải nhiều ngăn liên kết, có móc treo kim loại hoặc nhựa cường lực gắn chắc vào các rãnh lượn sóng trên vách thành container. Dây ôm sát thành vách, không chiếm diện tích xếp dỡ pallet hàng hóa.',
    imageUrl: 'https://images.unsplash.com/photo-1578575437130-527eed3abbec?auto=format&fit=crop&w=800&q=80',
    specs: [
      { property: 'Trọng lượng dây', value: '1.000 gram (1kg) hoặc 2.000 gram (2kg)' },
      { property: 'Thành phần ruột', value: 'Calcium Chloride kết hợp chất đông gel 1 chiều' },
      { property: 'Dung tích hút ẩm', value: 'Đạt từ 2.000ml đến 4.500ml nước mỗi dây' },
      { property: 'Định mức khuyến nghị', value: 'Container 20ft dùng 4 - 6 dây; Container 40ft dùng 8 - 12 dây' },
      { property: 'Móc treo', value: 'Móc treo công nghiệp chịu tải > 15kg không tuột' },
    ],
    packaging: [
      { size: 'Dây 1000g (1kg)', material: 'Vải không dệt phủ màng thở Tyvek', packingType: 'Thùng 14 dây' },
      { size: 'Dây 2000g (2kg)', material: 'Vải không dệt phủ màng thở Tyvek', packingType: 'Thùng 8 dây' },
    ],
    applications: [
      'Bảo vệ container xuất khẩu đường biển đi Châu Âu, Châu Mỹ, Nhật Bản, Hàn Quốc',
      'Xuất khẩu nông sản: Cà phê nhân, hồ tiêu, gạo ST25, hạt điều, hạt tiêu, sắn lát',
      'Hàng dệt may, giày da, đồ gỗ nội thất cao cấp vận chuyển nhiều tuần trên biển'
    ],
    advantages: [
      'Giải quyết dứt điểm nấm mốc và rỉ sét do hiện tượng đổ mồ hôi thùng container',
      'Thao tác treo vào vách chỉ mất 30 giây mỗi dây',
      'An toàn tuyệt đối, không chứa DMF, thân thiện môi trường'
    ],
    storageInstructions: 'Bảo quản nơi khô mát, giữ nguyên trong túi ni-lông bọc ngoài cho đến khi treo vào container xuất hàng.',
    basePrice: null,
    priceUnit: 'dây',
    stockStatus: 'in_stock',
    stockQuantityNote: 'Sẵn kho 5.000 dây tại cảng Cát Lái (TP.HCM) và cảng Hải Phòng',
    isFeatured: true,
    isActive: true,
    createdAt: '2026-05-15T08:00:00Z',
    updatedAt: '2026-11-09T09:00:00Z',
  },
  {
    id: 'prod-hic-01',
    code: 'NV-HIC-6S',
    name: 'Thẻ Chỉ Thị Đo Độ Ẩm (Humidity Indicator Card - HIC) 3 Chấm & 6 Chấm',
    slug: 'the-chi-thi-do-do-am-hic-3-6-cham',
    categoryId: 'cat-7',
    categoryName: 'Dây treo Container & Phụ kiện hút ẩm',
    shortDescription: 'Thẻ giấy tẩm muối nhạy ẩm hiển thị mức độ ẩm tương đối từ 10% đến 60% RH. Đạt chuẩn JEDEC J-STD-033.',
    description: 'Thẻ chỉ thị độ ẩm HIC là công cụ kiểm tra độ ẩm nhanh chóng, chính xác và trực quan mà không cần bóc mở hay dùng máy đo điện tử. Thẻ đổi màu từ Xanh sang Hồng (hoặc Nâu sang Xanh đối với loại không chứa Cobalt) tương ứng với các mức độ ẩm 10%, 20%, 30%, 40%, 50%, 60% RH.',
    imageUrl: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80',
    specs: [
      { property: 'Mức hiển thị', value: '3 chấm (10%-20%-30% hoặc 30%-40%-50%) hoặc 6 chấm (10% - 60% RH)' },
      { property: 'Đổi màu', value: 'Xanh sang Hồng (loại có Cobalt) hoặc Nâu sang Xanh (Cobalt-Free)' },
      { property: 'Tiêu chuẩn', value: 'IPC/JEDEC J-STD-033, MIL-I-8835' },
      { property: 'Đóng gói', value: 'Hộp kim loại kín chứa gói hút ẩm bảo vệ' },
    ],
    packaging: [
      { size: 'Hộp 250 thẻ', material: 'Hộp thiếc tròn niêm phong kín kèm túi hút ẩm bảo quản', packingType: 'Hộp thiếc' },
      { size: 'Thùng 5.000 thẻ', material: '20 hộp thiếc / thùng carton', packingType: 'Thùng carton' },
    ],
    applications: [
      'Đóng gói túi hút chân không bảo vệ linh kiện SMD, IC bán dẫn nhạy ẩm (MSD)',
      'Bảo quản quân trang thiết bị điện tử, quang học',
      'Kẹp vào bao bì kiểm tra chất lượng nghiệm thu lô hàng xuất khẩu'
    ],
    advantages: [
      'Xác nhận chính xác môi trường bên trong bao bì có khô ráo hay không',
      'Đáp ứng quy chuẩn đóng gói nghiêm ngặt của các tập đoàn điện tử toàn cầu',
      'Thời hạn sử dụng lâu dài nếu giữ kín trong hộp bảo quản'
    ],
    storageInstructions: 'Luôn giữ kín trong hộp thiếc, lấy thẻ nhanh và đóng chặt nắp hộp lại ngay trong vòng 15 giây.',
    basePrice: null,
    priceUnit: 'thẻ',
    stockStatus: 'in_stock',
    stockQuantityNote: 'Sẵn hàng kho 50.000 thẻ',
    isFeatured: false,
    isActive: true,
    createdAt: '2026-06-01T08:00:00Z',
    updatedAt: '2026-11-03T11:00:00Z',
  }
];

const initialPrices: ProductPriceTier[] = [
  {
    id: 'pr-sg-1',
    productId: 'prod-sg-01',
    tierName: 'Bán lẻ (Dưới 100kg)',
    minQuantity: 25,
    maxQuantity: 100,
    unit: 'kg',
    price: null, // "Liên hệ để nhận báo giá"
    note: 'Quy cách tối thiểu 1 bao 25kg'
  },
  {
    id: 'pr-sg-2',
    productId: 'prod-sg-01',
    tierName: 'Bán sỉ nhà máy (100kg - 1.000kg)',
    minQuantity: 100,
    maxQuantity: 1000,
    unit: 'kg',
    price: null,
    note: 'Chiết khấu hấp dẫn cho doanh nghiệp sản xuất'
  },
  {
    id: 'pr-sg-3',
    productId: 'prod-sg-01',
    tierName: 'Đơn hàng dự án / Hợp đồng năm (> 1 tấn)',
    minQuantity: 1000,
    unit: 'kg',
    price: null,
    note: 'Giá đại lý cấp 1 và miễn phí vận chuyển toàn quốc'
  },
  {
    id: 'pr-clay-1',
    productId: 'prod-clay-01',
    tierName: 'Bán sỉ đóng bao 25kg (> 200kg)',
    minQuantity: 200,
    unit: 'kg',
    price: null,
    note: 'Cung cấp đầy đủ giấy chứng nhận MIL-D-3464E'
  },
  {
    id: 'pr-cont-1',
    productId: 'prod-cont-01',
    tierName: 'Dây 1kg (Thùng 14 dây)',
    minQuantity: 1,
    unit: 'thùng',
    price: null,
    note: 'Hỗ trợ tính toán định mức chuẩn theo kích thước container'
  }
];

const initialQuotations: QuotationRequest[] = [
  {
    id: 'quot-1001',
    requestCode: 'NV-202611-1001',
    customerName: 'Nguyễn Văn Minh',
    companyName: 'Công ty Cổ phần May Xuất Khẩu Sông Hồng',
    phoneNumber: '0912345678',
    email: 'minh.nguyen@songhonggarment.vn',
    address: 'Khu công nghiệp Mỹ Trung, TP. Nam Định',
    intendedUse: 'Đóng gói quần áo may mặc xuất khẩu sang thị trường Mỹ & EU',
    technicalRequirements: 'Yêu cầu không chứa Dimethyl Fumarate (DMF-Free), đạt chứng nhận RoHS 2.0 và Oeko-Tex.',
    additionalNotes: 'Cần giao mẫu thử trước 50 gói để phòng QA kiểm nghiệm độ hút ẩm.',
    status: 'da_gui_bao_gia',
    items: [
      {
        id: 'item-1',
        productId: 'prod-pkt-01',
        productCode: 'NV-PKT-SERIES',
        productName: 'Gói Hút Ẩm Đóng Túi Sẵn (Gói 2g & 5g Spunbond)',
        packagingType: 'Túi 2g vải không dệt Spunbond',
        quantity: 100000,
        unit: 'gói',
        note: 'Chia 2 đợt giao hàng trong tháng'
      },
      {
        id: 'item-2',
        productId: 'prod-sg-01',
        productCode: 'NV-SGW-25K',
        productName: 'Hạt Hút Ẩm Silica Gel Trắng Nguyên Bao 25Kg',
        packagingType: 'Bao 25kg nguyên đai',
        quantity: 2,
        unit: 'tấn',
        note: 'Giao kèm pallet quấn màng co'
      }
    ],
    internalNotes: 'Đã gọi điện tư vấn kỹ thuật ngày 08/11. Khách hài lòng về thông số kỹ thuật, đã gửi bảng báo giá chi tiết qua email.',
    quotedTotalAmount: 78500000,
    assignedStaff: 'Trần Thị Thu Thảo - Trưởng phòng Kinh doanh',
    createdAt: '2026-11-08T09:15:00Z',
    updatedAt: '2026-11-08T15:30:00Z',
    statusHistory: [
      { status: 'moi_tiep_nhan', changedAt: '2026-11-08T09:15:00Z', note: 'Khách hàng gửi yêu cầu qua website' },
      { status: 'dang_xu_ly', changedAt: '2026-11-08T10:00:00Z', note: 'Chuyển giao cho phòng kinh doanh báo giá' },
      { status: 'da_lien_he', changedAt: '2026-11-08T11:20:00Z', note: 'Đã liên hệ trưởng phòng vật tư xác nhận quy cách' },
      { status: 'da_gui_bao_gia', changedAt: '2026-11-08T15:30:00Z', note: 'Đã gửi file báo giá có dấu mộc công ty' }
    ]
  },
  {
    id: 'quot-1002',
    requestCode: 'NV-202611-1002',
    customerName: 'Hoàng Quốc Tuấn',
    companyName: 'TNHH Tiếp Vận & Logistics Toàn Cầu (TransLog)',
    phoneNumber: '0987654321',
    email: 'tuan.hoang@translog.com.vn',
    address: 'Cảng Tân Cảng Cát Lái, P. Cát Lái, TP. Thủ Đức, TP. Hồ Chí Minh',
    intendedUse: 'Chống ẩm container 40 feet chở cà phê và hạt điều xuất khẩu đi Rotterdam Hà Lan',
    technicalRequirements: 'Cần hút ẩm công suất cao, không bị nhỏ giọt nước khi container chịu sốc nhiệt xích đạo.',
    additionalNotes: 'Cần hợp đồng cung cấp ổn định hàng tháng khoảng 1.500 dây.',
    status: 'moi_tiep_nhan',
    items: [
      {
        id: 'item-3',
        productId: 'prod-cont-01',
        productCode: 'NV-CONT-POLE',
        productName: 'Dây Treo Hút Ẩm Container Nam Việt 1000g & 2000g',
        packagingType: 'Dây 1000g dạng treo có móc',
        quantity: 500,
        unit: 'dây',
        note: 'Cần gấp trong 3 ngày tới cảng'
      }
    ],
    internalNotes: 'Khách hàng mới tiếp nhận từ form web, cần gọi lại tư vấn trước 10h sáng.',
    createdAt: '2026-11-10T08:30:00Z',
    updatedAt: '2026-11-10T08:30:00Z',
    statusHistory: [
      { status: 'moi_tiep_nhan', changedAt: '2026-11-10T08:30:00Z', note: 'Hệ thống tiếp nhận tự động' }
    ]
  },
  {
    id: 'quot-1003',
    requestCode: 'NV-202611-1003',
    customerName: 'Phạm Hải Đăng',
    companyName: 'Công ty TNHH Linh Kiện Điện Tử VinaCore',
    phoneNumber: '0903112233',
    email: 'haidang.purchasing@vinacore.com',
    address: 'Lô C5, KCN Quế Võ 1, Tỉnh Bắc Ninh',
    intendedUse: 'Bảo quản vi mạch bán dẫn và bo mạch điện tử PCBA',
    technicalRequirements: 'Đạt chuẩn IPC/JEDEC J-STD-033, kèm thẻ chỉ thị độ ẩm HIC 6 chấm kiểm định.',
    additionalNotes: 'Yêu cầu túi đựng làm bằng màng Tyvek siêu sạch không sinh tĩnh điện ESD.',
    status: 'dang_xu_ly',
    items: [
      {
        id: 'item-4',
        productId: 'prod-clay-01',
        productCode: 'NV-CLAY-ACT',
        productName: 'Hạt Hút Ẩm Clay Tự Nhiên (Đất Sét Hoạt Tính Bentonite)',
        packagingType: 'Gói 1/2 Unit vải Tyvek chống tĩnh điện',
        quantity: 50000,
        unit: 'gói',
      },
      {
        id: 'item-5',
        productId: 'prod-hic-01',
        productCode: 'NV-HIC-6S',
        productName: 'Thẻ Chỉ Thị Đo Độ Ẩm HIC 6 Chấm',
        packagingType: 'Hộp thiếc 250 thẻ',
        quantity: 40,
        unit: 'thùng',
      }
    ],
    internalNotes: 'Phòng kỹ thuật đang kiểm tra khả năng đóng gói theo tiêu chuẩn phòng sạch Class 10.000.',
    createdAt: '2026-11-09T14:20:00Z',
    updatedAt: '2026-11-09T16:00:00Z',
    statusHistory: [
      { status: 'moi_tiep_nhan', changedAt: '2026-11-09T14:20:00Z', note: 'Khách gửi yêu cầu' },
      { status: 'dang_xu_ly', changedAt: '2026-11-09T16:00:00Z', note: 'Phòng kỹ thuật thẩm định tiêu chuẩn ESD' }
    ]
  }
];

const initialCompanyInfo: CompanyInfo = {
  companyName: 'CÔNG TY TNHH VẬN TẢI & THƯƠNG MẠI NAM VIỆT',
  brandName: 'NAM VIỆT',
  logoUrl: '/assets/aistudio/Logo_7b0835a1.png',
  taxCode: '3604070887',
  headquarters: 'Bãi xe Nam Việt, gầm cầu Thanh Trì, Lĩnh Nam, TP. Hà Nội',
  factoryAddress: 'Kho TP.HCM: Số 8, trục chính Đông Tây, phường Đông Hòa, TP. Hồ Chí Minh | Kho Hà Nội: Bãi xe Nam Việt, gầm cầu Thanh Trì, Lĩnh Nam, TP. Hà Nội',
  hotline: '0963.181.111',
  businessPhone: '0963181111',
  salesEmail: 'NamViet.NguoiVanChuyen.2026@gmail.com',
  technicalEmail: 'NamViet.NguoiVanChuyen.2026@gmail.com',
  businessHours: 'Thứ 2 - Chủ Nhật: 08:00 - 17:00 (Hỗ trợ Hotline 24/7)',
  website: 'https://namvietdesiccant.vn',
  zaloPhone: '0963181111',
  zaloUrl: 'https://zalo.me/0963181111',
  messengerUrl: 'https://m.me/namvietdesiccant',
  facebookUrl: 'https://facebook.com/namvietdesiccant',
  googleMapsEmbed: 'https://maps.google.com/maps?q=B%C3%A3i+xe+Nam+Vi%E1%BB%87t+g%E1%BA%A7m+c%E1%BA%A7u+Thanh+Tr%C3%AC+L%C4%A9nh+Nam+H%C3%A0+N%E1%BB%99i&t=&z=14&ie=UTF8&iwloc=&output=embed',
  bankName: 'Techcombank (Ngân hàng TMCP Kỹ Thương Việt Nam)',
  bankCode: 'TCB',
  bankBin: '970407',
  bankAccountNo: '190368889999',
  bankAccountName: 'CTY TNHH VT & TM NAM VIET',
  introTitle: 'Giải Pháp Hút Ẩm Và Bảo Quản Hàng Hóa Cho Doanh Nghiệp Việt',
  introText: 'Được thành lập từ năm 2025, Nam Việt chuyên sâu trong nghiên cứu, nhập khẩu, sản xuất và gia công các dòng vật liệu hút ẩm công nghiệp chất lượng cao. Với năng lực cung ứng hàng trăm tấn mỗi tháng cùng hệ thống kho vận hai miền Nam - Bắc, chúng tôi sẵn sàng đồng hành cùng các nhà máy và doanh nghiệp xuất khẩu trên khắp Việt Nam.',
  vision: 'Trở thành doanh nghiệp sản xuất và phân phối giải pháp kiểm soát độ ẩm công nghiệp uy tín tại Việt Nam, đáp ứng tiêu chuẩn chất lượng của đối tác trong nước và xuất khẩu.',
  mission: 'Bảo vệ giá trị trọn vẹn của hàng hóa Việt Nam trong mọi điều kiện thời tiết khắc nghiệt khi lưu kho và vận chuyển đi khắp thế giới.',
  coreValues: [
    { title: 'Chất Lượng Đảm Bảo', desc: 'Kiểm nghiệm nghiêm ngặt từng lô hàng, độ ẩm chuẩn xác, hồ sơ CO/CQ minh bạch.' },
    { title: 'Tận Tâm Đồng Hành', desc: 'Tư vấn kỹ thuật chuyên sâu, giải pháp phù hợp riêng biệt cho từng ngành nghề đặc thù.' },
    { title: 'Giao Hàng Nhanh Chóng', desc: 'Mạng lưới kho vận hai miền Nam - Bắc, giao hàng trong vòng 24 - 48h tới các KCN và tỉnh thành.' },
    { title: 'Trách Nhiệm Môi Trường', desc: 'Ưu tiên phát triển các dòng sản phẩm phân hủy sinh học, an toàn, đạt chuẩn kinh tế tuần hoàn.' }
  ],
  qualityCommitment: [
    '100% sản phẩm đạt chứng nhận an toàn quốc tế RoHS 2.0, REACH SVHC, Không chứa độc tố Dimethyl Fumarate (DMF-Free)',
    'Được kiểm nghiệm định kỳ độc lập bởi các tổ chức kiểm định quốc tế uy tín (SGS, Intertek, Quatest 1, Quatest 3)',
    'Quy trình quản lý chất lượng theo tiêu chuẩn quốc tế ISO 9001:2015',
    'Chính sách hoàn tiền 100% hoặc đổi mới ngay lập tức nếu phát hiện sản phẩm không đạt tỷ lệ hút ẩm cam kết',
    'Nguồn nguyên liệu hạt tinh khiết, tỷ lệ vỡ vụn cực thấp, bao bì ép nhiệt siêu âm không bục rách trong vận chuyển'
  ],
  factoryCapacity: 'Sản lượng cung ứng đạt hàng trăm tấn/tháng với hệ thống dây chuyền đóng gói túi hút ẩm tự động đa năng',
  experienceYearsNote: 'Thành lập năm 2025 với đội ngũ kỹ sư chuyên sâu, phục vụ các doanh nghiệp may mặc, da giày, nông sản và linh kiện điện tử',
  advantages: [
    {
      id: 'adv-1',
      title: 'Sản phẩm đa dạng đáp ứng mọi nhu cầu',
      desc: 'Đầy đủ mọi chủng loại từ Silica Gel, Clay Bentonite, Molecular Sieve đến Calcium Chloride và dây treo container.',
      icon: 'Layers'
    },
    {
      id: 'adv-2',
      title: 'Quy cách đóng gói linh hoạt',
      desc: 'Nhận đóng gói túi hút ẩm theo yêu cầu từ 0.5g đến 2000g, in logo và cảnh báo thương hiệu riêng của khách hàng.',
      icon: 'Sliders'
    },
    {
      id: 'adv-3',
      title: 'Chính sách giá trực tiếp từ nhà máy',
      desc: 'Giá gốc cạnh tranh trực tiếp, không qua trung gian, chiết khấu lũy tiến đặc biệt hấp dẫn cho hợp đồng sản xuất lớn.',
      icon: 'Tag'
    },
    {
      id: 'adv-4',
      title: 'Tư vấn kỹ thuật chuyên sâu miễn phí',
      desc: 'Đội ngũ kỹ sư hóa học hỗ trợ khảo sát trực tiếp, đo đạc độ ẩm và tính toán định mức hút ẩm tối ưu cho từng loại hàng.',
      icon: 'ShieldCheck'
    },
    {
      id: 'adv-5',
      title: 'Giao hàng nhanh toàn quốc trong 24 - 48h',
      desc: 'Sẵn hàng số lượng lớn tại tổng kho Hà Nội và TP.HCM, điều phối xe giao hàng tận nơi nhanh chóng, đúng hẹn.',
      icon: 'Truck'
    },
    {
      id: 'adv-6',
      title: 'Đầy đủ chứng từ CO/CQ xuất khẩu',
      desc: 'Cung cấp trọn bộ hồ sơ chứng chỉ chất lượng CO, CQ, MSDS, Test Report SGS, hỗ trợ hoàn hảo cho doanh nghiệp làm thủ tục hải quan.',
      icon: 'FileCheck'
    }
  ]
};

const initialTestimonials: CustomerTestimonial[] = [
  {
    id: 'test-1',
    customerName: 'Ông Trần Đình Trọng',
    companyName: 'Công ty Cổ phần May Xuất Khẩu Hà Phong',
    position: 'Trưởng phòng Quản lý Chất lượng (QA)',
    industry: 'Dệt may & Thời trang xuất khẩu',
    feedback: 'Chúng tôi xuất khẩu hàng trăm container áo khoác sang thị trường Mỹ mỗi mùa đông. Trước đây rất lo lắng về vấn đề ẩm mốc trên đường biển, từ khi chuyển sang dùng túi hút ẩm Silica Gel và dây treo container Nam Việt, tỷ lệ khiếu nại độ ẩm giảm về 0%. Đầy đủ chứng chỉ RoHS, REACH nên khách hàng bên Mỹ rất yên tâm.',
    rating: 5,
    isDisplayed: true,
    createdAt: '2026-09-10T10:00:00Z'
  },
  {
    id: 'test-2',
    customerName: 'Bà Lê Thúy Hằng',
    companyName: 'Công ty TNHH Sản Xuất Giày Gia Định',
    position: 'Giám đốc Thu mua & Cung ứng',
    industry: 'Da giày xuất khẩu',
    feedback: 'Nam Việt giao hàng cực kỳ nhanh và đúng tiến độ cam kết. Túi vải không dệt được dập siêu âm chắc chắn, không bị bục mép làm rơi hạt ra giày da. Giá thành khi mua số lượng lớn theo hợp đồng quý rất cạnh tranh so với các đơn vị khác.',
    rating: 5,
    isDisplayed: true,
    createdAt: '2026-10-05T14:30:00Z'
  },
  {
    id: 'test-3',
    customerName: 'Kỹ sư Vũ Thành Nam',
    companyName: 'Tập đoàn Điện tử V-Tech Bắc Ninh',
    position: 'Trưởng phòng Kỹ thuật Vật tư',
    industry: 'Điện tử viễn thông & Bán dẫn',
    feedback: 'Phòng sạch của chúng tôi yêu cầu hạt hút ẩm Clay Bentonite và thẻ chỉ thị độ ẩm HIC đạt tiêu chuẩn khắt khe JEDEC. Nam Việt cung cấp đầy đủ bảng test của SGS theo từng lô hàng, độ ẩm ban đầu kiểm tra luôn dưới 1.5%. Dịch vụ tư vấn rất có tâm.',
    rating: 5,
    isDisplayed: true,
    createdAt: '2026-10-22T08:15:00Z'
  }
];

const initialContactMessages: ContactMessage[] = [
  {
    id: 'msg-1',
    fullName: 'Lê Văn Cường',
    companyName: 'Hợp tác xã Nông sản An Phú',
    phone: '0977889900',
    email: 'cuong.nongsan@anphu.vn',
    subject: 'Tư vấn túi hút ẩm bảo quản hạt điều sấy',
    message: 'Chào Nam Việt, bên mình đang chuẩn bị xuất khẩu lô 5 container hạt điều sang Trung Quốc, muốn xin tư vấn quy cách gói hút ẩm và dây treo phù hợp nhất.',
    status: 'read',
    createdAt: '2026-11-07T11:00:00Z'
  }
];

const initialOrders: CustomerOrder[] = [
  {
    id: 'ord-1001',
    orderCode: 'NV-DH-202611-1001',
    customerName: 'Võ Minh Khang',
    phoneNumber: '0908123456',
    email: 'khang.vo@gmail.com',
    companyName: '',
    address: '128/15 Đường Lê Văn Việt, Phường Tăng Nhơn Phú B, TP. Thủ Đức, TP. Hồ Chí Minh',
    notes: 'Giao giờ hành chính, gọi điện trước khi giao hàng',
    paymentMethod: 'cod',
    isPaid: false,
    status: 'dang_giao_hang',
    items: [
      {
        id: 'item-ord-1',
        productId: 'prod-sg-01',
        productCode: 'NV-SGW-25K',
        productName: 'Hạt Hút Ẩm Silica Gel Trắng Nguyên Bao 25Kg',
        imageUrl: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=800&q=80',
        packagingType: 'Bao 25kg nguyên kiện',
        price: 700000,
        quantity: 1,
        unit: 'bao',
        lineTotal: 700000,
      },
      {
        id: 'item-ord-2',
        productId: 'prod-pkt-01',
        productCode: 'NV-PKT-SERIES',
        productName: 'Gói Hút Ẩm Đóng Túi Sẵn (Gói 5g Vải Không Dệt)',
        imageUrl: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80',
        packagingType: 'Gói 5g vải không dệt Spunbond',
        price: 250,
        quantity: 200,
        unit: 'gói',
        lineTotal: 50000,
      }
    ],
    subtotal: 750000,
    shippingFee: 30000,
    discount: 0,
    totalAmount: 780000,
    internalNotes: 'Đơn hàng COD giao qua bưu cục Viettel Post Thủ Đức.',
    createdAt: '2026-11-09T08:30:00Z',
    updatedAt: '2026-11-09T14:15:00Z',
    statusHistory: [
      { status: 'cho_xac_nhan', changedAt: '2026-11-09T08:30:00Z', note: 'Khách hàng đặt mua trực tiếp trên website' },
      { status: 'da_xac_nhan', changedAt: '2026-11-09T09:00:00Z', note: 'Nhân viên kinh doanh gọi xác nhận địa chỉ' },
      { status: 'dang_giao_hang', changedAt: '2026-11-09T14:15:00Z', note: 'Đã xuất kho Nam Việt Thủ Đức, đang giao hàng' }
    ]
  },
  {
    id: 'ord-1002',
    orderCode: 'NV-DH-202611-1002',
    customerName: 'Nguyễn Bích Thủy',
    phoneNumber: '0983222333',
    email: 'thuy.anan@gmail.com',
    companyName: 'Xưởng Thời Trang Xuất Khẩu An An',
    taxCode: '0318992211',
    address: 'Số 45 Ngõ 198 Xã Đàn, Phường Phương Liên, Quận Đống Đa, Hà Nội',
    notes: 'Xuất hóa đơn VAT cho công ty, gửi qua email',
    paymentMethod: 'bank_transfer',
    isPaid: true,
    status: 'da_xac_nhan',
    items: [
      {
        id: 'item-ord-3',
        productId: 'prod-cont-01',
        productCode: 'NV-CONT-POLE',
        productName: 'Dây Treo Hút Ẩm Container Nam Việt 1000g',
        imageUrl: 'https://images.unsplash.com/photo-1578575437130-527eed3abbec?auto=format&fit=crop&w=800&q=80',
        packagingType: 'Dây 1000g dạng treo có móc',
        price: 68000,
        quantity: 14,
        unit: 'dây',
        lineTotal: 952000,
      }
    ],
    subtotal: 952000,
    shippingFee: 0,
    discount: 0,
    totalAmount: 952000,
    internalNotes: 'Khách đã chuyển khoản Techcombank thành công lúc 10h15.',
    createdAt: '2026-11-10T10:10:00Z',
    updatedAt: '2026-11-10T10:20:00Z',
    statusHistory: [
      { status: 'cho_xac_nhan', changedAt: '2026-11-10T10:10:00Z', note: 'Khách hàng đặt mua và chọn chuyển khoản' },
      { status: 'da_xac_nhan', changedAt: '2026-11-10T10:20:00Z', note: 'Kế toán xác nhận nhận tiền chuyển khoản' }
    ]
  }
];

class DatabaseService {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.loadData();
  }

  private loadData(): DatabaseSchema {
    if (fs.existsSync(DB_FILE)) {
      try {
        const fileContent = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed: DatabaseSchema = JSON.parse(fileContent);
        let modified = false;

        if (!parsed.orders || !Array.isArray(parsed.orders)) {
          parsed.orders = initialOrders;
          modified = true;
        }
        if (!parsed.orderCounter) {
          parsed.orderCounter = 1003;
          modified = true;
        }
        if (!parsed.customerUsers || !Array.isArray(parsed.customerUsers)) {
          parsed.customerUsers = initialCustomerUsers;
          modified = true;
        }
        if (
          !parsed.salesStaff ||
          !Array.isArray(parsed.salesStaff) ||
          parsed.salesStaff.length === 0 ||
          parsed.salesStaff.some(s => s.fullName === 'Nguyễn Minh Quân' || s.fullName === 'Trần Thị Thu Thảo')
        ) {
          parsed.salesStaff = initialSalesStaff;
          modified = true;
        } else {
          parsed.salesStaff.forEach(s => {
            if (!s.passwordHash || !s.salt) {
              s.passwordHash = defaultStaffHash;
              s.salt = defaultStaffSalt;
              modified = true;
            }
          });
        }
        if (!parsed.notifications || !Array.isArray(parsed.notifications)) {
          parsed.notifications = [];
          modified = true;
        }

        // Ensure company info has bank configuration and honest 2025 copy
        if (parsed.company) {
          if (!parsed.company.bankAccountNo) {
            parsed.company.bankName = initialCompanyInfo.bankName;
            parsed.company.bankCode = initialCompanyInfo.bankCode;
            parsed.company.bankBin = initialCompanyInfo.bankBin;
            parsed.company.bankAccountNo = initialCompanyInfo.bankAccountNo;
            parsed.company.bankAccountName = initialCompanyInfo.bankAccountName;
            modified = true;
          }
          if (parsed.company.brandName === 'NAM VIỆT LOGISTICS') {
            parsed.company.brandName = 'NAM VIỆT';
            modified = true;
          }
          if (
            parsed.company.introText?.includes('tiên phong') ||
            parsed.company.introText?.includes('500')
          ) {
            parsed.company.introText = initialCompanyInfo.introText;
            modified = true;
          }
          if (parsed.company.introTitle?.includes('Hàng Đầu')) {
            parsed.company.introTitle = initialCompanyInfo.introTitle;
            modified = true;
          }
          if (parsed.company.vision?.includes('số 1')) {
            parsed.company.vision = initialCompanyInfo.vision;
            modified = true;
          }
          if (parsed.company.experienceYearsNote?.includes('10 năm')) {
            parsed.company.experienceYearsNote = initialCompanyInfo.experienceYearsNote;
            modified = true;
          }
          if (parsed.company.coreValues?.some(v => v.desc.includes('2-4h'))) {
            parsed.company.coreValues = initialCompanyInfo.coreValues;
            modified = true;
          }
          if (parsed.company.factoryCapacity?.includes('350')) {
            parsed.company.factoryCapacity = initialCompanyInfo.factoryCapacity;
            modified = true;
          }
          if (parsed.company.advantages?.some(a => a.title.includes('nhất thị trường') || a.title.includes('hỏa tốc'))) {
            parsed.company.advantages = initialCompanyInfo.advantages;
            modified = true;
          }
        }

        if (modified) {
          this.saveDataDirect(parsed);
        }
        return parsed;
      } catch (e) {
        console.error('Failed to parse existing database file, falling back to initial data:', e);
      }
    }

    const initialData: DatabaseSchema = {
      categories: initialCategories,
      products: initialProducts,
      prices: initialPrices,
      quotations: initialQuotations,
      orders: initialOrders,
      company: initialCompanyInfo,
      testimonials: initialTestimonials,
      contactMessages: initialContactMessages,
      adminUsers: [
        {
          id: 'admin-1',
          email: 'admin@namviet.vn',
          fullName: 'Quản Trị Viên Nam Việt',
          role: 'super_admin',
          passwordHash: defaultAdminHash,
          salt: defaultAdminSalt,
          createdAt: '2026-01-01T00:00:00Z',
        }
      ],
      customerUsers: initialCustomerUsers,
      salesStaff: initialSalesStaff,
      notifications: [],
      quoteCounter: 1004,
      orderCounter: 1003,
    };

    this.saveDataDirect(initialData);
    return initialData;
  }

  private saveData(): void {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (e) {
      console.error('Error writing to database file:', e);
    }
  }

  private saveDataDirect(data: DatabaseSchema): void {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
    } catch (e) {
      console.error('Error writing to database file:', e);
    }
  }

  // --- Auth & Admin Methods ---
  public verifyAdminLogin(email: string, pass: string): AdminUser | null {
    const user = this.data.adminUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) return null;

    const isValid = verifyPassword(pass, user.passwordHash, user.salt);
    if (!isValid) return null;

    // Update last login
    user.lastLogin = new Date().toISOString();
    this.saveData();

    const { passwordHash: _, salt: __, ...userProfile } = user;
    return userProfile;
  }

  public changeAdminPassword(adminId: string, oldPass: string, newPass: string): { success: boolean; message: string } {
    const user = this.data.adminUsers.find(u => u.id === adminId);
    if (!user) return { success: false, message: 'Tài khoản không tồn tại' };

    if (!verifyPassword(oldPass, user.passwordHash, user.salt)) {
      return { success: false, message: 'Mật khẩu cũ không chính xác' };
    }

    const { hash, salt } = hashPassword(newPass);
    user.passwordHash = hash;
    user.salt = salt;
    this.saveData();
    return { success: true, message: 'Đổi mật khẩu thành công' };
  }

  public getAdminById(adminId: string): AdminUser | null {
    const user = this.data.adminUsers.find(u => u.id === adminId);
    if (!user) return null;
    const { passwordHash: _, salt: __, ...userProfile } = user;
    return userProfile;
  }

  // --- Categories CRUD ---
  public getCategories(): Category[] {
    return this.data.categories
      .slice()
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map(cat => ({
        ...cat,
        productCount: this.data.products.filter(p => p.categoryId === cat.id && p.isActive).length
      }));
  }

  public getCategoryById(id: string): Category | null {
    return this.data.categories.find(c => c.id === id) || null;
  }

  public createCategory(payload: Partial<Category>): Category {
    const newCat: Category = {
      id: `cat-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      name: payload.name || 'Danh mục mới',
      slug: payload.slug || (payload.name ? payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') : 'danh-muc-moi'),
      description: payload.description || '',
      iconName: payload.iconName || 'Package',
      orderIndex: payload.orderIndex || (this.data.categories.length + 1),
      isActive: payload.isActive !== false,
    };
    this.data.categories.push(newCat);
    this.saveData();
    return newCat;
  }

  public updateCategory(id: string, payload: Partial<Category>): Category | null {
    const cat = this.data.categories.find(c => c.id === id);
    if (!cat) return null;
    Object.assign(cat, payload);
    this.saveData();
    return cat;
  }

  public deleteCategory(id: string): boolean {
    const index = this.data.categories.findIndex(c => c.id === id);
    if (index === -1) return false;
    this.data.categories.splice(index, 1);
    this.saveData();
    return true;
  }

  // --- Products CRUD ---
  public getProducts(options?: {
    categoryId?: string;
    search?: string;
    isFeatured?: boolean;
    includeInactive?: boolean;
    sortBy?: 'price_asc' | 'price_desc' | 'name' | 'newest';
    page?: number;
    limit?: number;
  }): { products: Product[]; total: number; page: number; totalPages: number } {
    let result = this.data.products.slice();

    if (!options?.includeInactive) {
      result = result.filter(p => p.isActive);
    }

    if (options?.categoryId && options.categoryId !== 'all') {
      result = result.filter(p => p.categoryId === options.categoryId);
    }

    if (options?.isFeatured !== undefined) {
      result = result.filter(p => p.isFeatured === options.isFeatured);
    }

    if (options?.search) {
      const q = options.search.toLowerCase().trim();
      result = result.filter(
        p =>
          p.name.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q) ||
          (p.categoryName && p.categoryName.toLowerCase().includes(q))
      );
    }

    // Sort
    if (options?.sortBy === 'price_asc') {
      result.sort((a, b) => (a.basePrice || 0) - (b.basePrice || 0));
    } else if (options?.sortBy === 'price_desc') {
      result.sort((a, b) => (b.basePrice || 0) - (a.basePrice || 0));
    } else if (options?.sortBy === 'name') {
      result.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    } else {
      // newest default
      result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    const total = result.length;
    const page = Math.max(1, options?.page || 1);
    const limit = options?.limit || 50;
    const totalPages = Math.ceil(total / limit) || 1;
    const startIndex = (page - 1) * limit;
    const paginated = result.slice(startIndex, startIndex + limit);

    return {
      products: paginated,
      total,
      page,
      totalPages,
    };
  }

  public getProductById(id: string): Product | null {
    return this.data.products.find(p => p.id === id || p.slug === id) || null;
  }

  public createProduct(payload: Partial<Product>): Product {
    const category = this.data.categories.find(c => c.id === payload.categoryId);
    const newProduct: Product = {
      id: `prod-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      code: payload.code || `NV-${Date.now().toString().slice(-5)}`,
      name: payload.name || 'Sản phẩm hạt hút ẩm mới',
      slug: payload.slug || (payload.name ? payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') : `sp-${Date.now()}`),
      categoryId: payload.categoryId || (this.data.categories[0]?.id || 'cat-1'),
      categoryName: category?.name || payload.categoryName || 'Hạt hút ẩm',
      description: payload.description || '',
      shortDescription: payload.shortDescription || '',
      imageUrl: payload.imageUrl || 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=800&q=80',
      additionalImages: payload.additionalImages || [],
      specs: payload.specs || [],
      packaging: payload.packaging || [],
      applications: payload.applications || [],
      advantages: payload.advantages || [],
      storageInstructions: payload.storageInstructions || 'Bảo quản nơi khô ráo, thoáng mát.',
      basePrice: payload.basePrice !== undefined ? payload.basePrice : null,
      priceUnit: payload.priceUnit || 'kg',
      stockStatus: payload.stockStatus || 'in_stock',
      stockQuantityNote: payload.stockQuantityNote || 'Sẵn hàng kho',
      isFeatured: !!payload.isFeatured,
      isActive: payload.isActive !== false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.data.products.unshift(newProduct);
    this.saveData();
    return newProduct;
  }

  public updateProduct(id: string, payload: Partial<Product>): Product | null {
    const product = this.data.products.find(p => p.id === id);
    if (!product) return null;

    if (payload.categoryId && payload.categoryId !== product.categoryId) {
      const category = this.data.categories.find(c => c.id === payload.categoryId);
      if (category) {
        payload.categoryName = category.name;
      }
    }

    Object.assign(product, payload, { updatedAt: new Date().toISOString() });
    this.saveData();
    return product;
  }

  public deleteProduct(id: string, softDelete = true): boolean {
    const index = this.data.products.findIndex(p => p.id === id);
    if (index === -1) return false;

    if (softDelete) {
      this.data.products[index].isActive = false;
      this.data.products[index].updatedAt = new Date().toISOString();
    } else {
      this.data.products.splice(index, 1);
    }

    this.saveData();
    return true;
  }

  // --- Prices CRUD ---
  public getPricesByProductId(productId: string): ProductPriceTier[] {
    return this.data.prices.filter(p => p.productId === productId);
  }

  public getAllPrices(): ProductPriceTier[] {
    return this.data.prices;
  }

  public createPriceTier(tier: Partial<ProductPriceTier>): ProductPriceTier {
    const newTier: ProductPriceTier = {
      id: `pr-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      productId: tier.productId || '',
      tierName: tier.tierName || 'Mức giá',
      minQuantity: tier.minQuantity || 1,
      maxQuantity: tier.maxQuantity,
      unit: tier.unit || 'kg',
      price: tier.price !== undefined ? tier.price : null,
      formattedPrice: tier.price ? new Intl.NumberFormat('vi-VN').format(tier.price) + ' đ' : 'Liên hệ',
      note: tier.note || '',
    };
    this.data.prices.push(newTier);
    this.saveData();
    return newTier;
  }

  public updatePriceTier(id: string, payload: Partial<ProductPriceTier>): ProductPriceTier | null {
    const tier = this.data.prices.find(p => p.id === id);
    if (!tier) return null;
    Object.assign(tier, payload);
    if (tier.price !== undefined) {
      tier.formattedPrice = tier.price ? new Intl.NumberFormat('vi-VN').format(tier.price) + ' đ' : 'Liên hệ';
    }
    this.saveData();
    return tier;
  }

  public deletePriceTier(id: string): boolean {
    const idx = this.data.prices.findIndex(p => p.id === id);
    if (idx === -1) return false;
    this.data.prices.splice(idx, 1);
    this.saveData();
    return true;
  }

  // --- Customer Auth Methods ---
  public registerCustomer(payload: {
    fullName: string;
    phoneNumber: string;
    email: string;
    password: string;
    companyName?: string;
    taxCode?: string;
    address?: string;
  }): { success: boolean; message?: string; user?: CustomerUser } {
    const cleanPhone = payload.phoneNumber.replace(/\D/g, '');
    const cleanEmail = payload.email.trim().toLowerCase();

    const exists = (this.data.customerUsers || []).find(
      u => u.email.toLowerCase() === cleanEmail || u.phoneNumber.replace(/\D/g, '') === cleanPhone
    );
    if (exists) {
      return {
        success: false,
        message: 'Email hoặc số điện thoại này đã được đăng ký tài khoản. Vui lòng đăng nhập.',
      };
    }

    const { hash, salt } = hashPassword(payload.password);
    const newCustomer: CustomerUser & { passwordHash: string; salt: string } = {
      id: `cust-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      fullName: payload.fullName.trim(),
      phoneNumber: cleanPhone,
      email: cleanEmail,
      companyName: payload.companyName?.trim() || '',
      taxCode: payload.taxCode?.trim() || '',
      address: payload.address?.trim() || '',
      passwordHash: hash,
      salt,
      createdAt: new Date().toISOString(),
      lastLogin: new Date().toISOString(),
    };

    if (!this.data.customerUsers) this.data.customerUsers = [];
    this.data.customerUsers.unshift(newCustomer);
    this.saveData();

    const { passwordHash: _, salt: __, ...profile } = newCustomer;
    return { success: true, user: profile };
  }

  public verifyCustomerLogin(identifier: string, pass: string): CustomerUser | null {
    const cleanId = identifier.trim().toLowerCase();
    const cleanPhone = identifier.replace(/\D/g, '');
    const user = (this.data.customerUsers || []).find(
      u => u.email.toLowerCase() === cleanId || (cleanPhone && u.phoneNumber.replace(/\D/g, '') === cleanPhone)
    );
    if (!user) return null;

    if (!verifyPassword(pass, user.passwordHash, user.salt)) return null;

    user.lastLogin = new Date().toISOString();
    this.saveData();
    const { passwordHash: _, salt: __, ...profile } = user;
    return profile;
  }

  public getCustomerById(customerId: string): CustomerUser | null {
    const user = (this.data.customerUsers || []).find(u => u.id === customerId);
    if (!user) return null;
    const { passwordHash: _, salt: __, ...profile } = user;
    return profile;
  }

  public updateCustomerProfile(customerId: string, updates: Partial<CustomerUser>): CustomerUser | null {
    const user = (this.data.customerUsers || []).find(u => u.id === customerId);
    if (!user) return null;
    if (updates.fullName !== undefined) user.fullName = updates.fullName.trim();
    if (updates.phoneNumber !== undefined) user.phoneNumber = updates.phoneNumber.replace(/\D/g, '');
    if (updates.companyName !== undefined) user.companyName = updates.companyName.trim();
    if (updates.taxCode !== undefined) user.taxCode = updates.taxCode.trim();
    if (updates.address !== undefined) user.address = updates.address.trim();
    this.saveData();
    const { passwordHash: _, salt: __, ...profile } = user;
    return profile;
  }

  // --- Sales Staff CRUD & Auth ---
  private sanitizeStaff(staff: SalesStaff & { passwordHash?: string; salt?: string }): SalesStaff {
    const { passwordHash: _, salt: __, ...safe } = staff;
    return safe;
  }

  public getSalesStaff(includeInactive = false): SalesStaff[] {
    const list = (this.data.salesStaff || []).map(s => this.sanitizeStaff(s));
    return includeInactive ? list : list.filter(s => s.isActive);
  }

  public getSalesStaffById(id: string): SalesStaff | null {
    const found = (this.data.salesStaff || []).find(s => s.id === id);
    return found ? this.sanitizeStaff(found) : null;
  }

  public verifyStaffLogin(identifier: string, pass: string): SalesStaff | null {
    const cleanId = identifier.trim().toLowerCase();
    const cleanPhone = identifier.replace(/\D/g, '');
    const staff = (this.data.salesStaff || []).find(
      s =>
        s.isActive &&
        ((cleanPhone && s.phoneNumber.replace(/\D/g, '') === cleanPhone) ||
          (s.email && s.email.toLowerCase() === cleanId))
    );
    if (!staff) return null;

    if (staff.passwordHash && staff.salt) {
      if (!verifyPassword(pass, staff.passwordHash, staff.salt)) return null;
    } else if (pass !== defaultStaffPass) {
      return null;
    }

    return this.sanitizeStaff(staff);
  }

  public changeStaffPassword(staffId: string, oldPass: string, newPass: string): { success: boolean; message: string } {
    const staff = (this.data.salesStaff || []).find(s => s.id === staffId);
    if (!staff) return { success: false, message: 'Không tìm thấy tài khoản nhân viên.' };

    const valid =
      staff.passwordHash && staff.salt
        ? verifyPassword(oldPass, staff.passwordHash, staff.salt)
        : oldPass === defaultStaffPass;

    if (!valid) return { success: false, message: 'Mật khẩu hiện tại không chính xác.' };

    const { hash, salt } = hashPassword(newPass);
    staff.passwordHash = hash;
    staff.salt = salt;
    this.saveData();
    return { success: true, message: 'Đổi mật khẩu nhân viên thành công!' };
  }

  public resetStaffPassword(staffId: string, newPass: string): { success: boolean; message: string } {
    const staff = (this.data.salesStaff || []).find(s => s.id === staffId);
    if (!staff) return { success: false, message: 'Không tìm thấy nhân viên.' };

    const { hash, salt } = hashPassword(newPass);
    staff.passwordHash = hash;
    staff.salt = salt;
    this.saveData();
    return { success: true, message: `Đã cập nhật mật khẩu mới cho ${staff.fullName}.` };
  }

  public createSalesStaff(payload: Partial<SalesStaff> & { password?: string }): SalesStaff {
    const cleanPhone = (payload.phoneNumber || '').replace(/\D/g, '');
    const creds = payload.password ? hashPassword(payload.password) : { hash: defaultStaffHash, salt: defaultStaffSalt };
    const newStaff: SalesStaff & { passwordHash?: string; salt?: string } = {
      id: `staff-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      fullName: payload.fullName?.trim() || 'Nhân viên Kinh doanh',
      roleTitle: payload.roleTitle?.trim() || 'Chuyên viên Báo giá',
      phoneNumber: cleanPhone || '0967895033',
      zaloUrl: payload.zaloUrl?.trim() || (cleanPhone ? `https://zalo.me/${cleanPhone}` : 'https://zalo.me/0967895033'),
      email: payload.email?.trim() || '',
      region: payload.region?.trim() || 'Toàn quốc',
      isActive: payload.isActive !== false,
      isDefault: !!payload.isDefault,
      passwordHash: creds.hash,
      salt: creds.salt,
    };
    if (!this.data.salesStaff) this.data.salesStaff = [];
    if (newStaff.isDefault) {
      this.data.salesStaff.forEach(s => { s.isDefault = false; });
    }
    this.data.salesStaff.push(newStaff);
    this.saveData();
    return this.sanitizeStaff(newStaff);
  }

  public updateSalesStaff(id: string, payload: Partial<SalesStaff> & { password?: string }): SalesStaff | null {
    const staff = (this.data.salesStaff || []).find(s => s.id === id);
    if (!staff) return null;
    if (payload.isDefault) {
      this.data.salesStaff.forEach(s => { s.isDefault = false; });
    }
    const { password, ...rest } = payload;
    Object.assign(staff, rest);
    if (password && password.length >= 6) {
      const { hash, salt } = hashPassword(password);
      staff.passwordHash = hash;
      staff.salt = salt;
    }
    if (payload.phoneNumber) {
      const cleanPhone = payload.phoneNumber.replace(/\D/g, '');
      staff.phoneNumber = cleanPhone;
      if (!payload.zaloUrl) {
        staff.zaloUrl = `https://zalo.me/${cleanPhone}`;
      }
    }
    this.saveData();
    return this.sanitizeStaff(staff);
  }

  public deleteSalesStaff(id: string): boolean {
    if (!this.data.salesStaff) return false;
    const idx = this.data.salesStaff.findIndex(s => s.id === id);
    if (idx === -1) return false;
    this.data.salesStaff.splice(idx, 1);
    this.saveData();
    return true;
  }

  // --- Notifications ---
  public createNotification(payload: Omit<NotificationItem, 'id' | 'createdAt' | 'isRead'>): NotificationItem {
    if (!this.data.notifications) this.data.notifications = [];
    const notif: NotificationItem = {
      ...payload,
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    this.data.notifications.unshift(notif);
    // Keep most recent 200 notifications
    if (this.data.notifications.length > 200) {
      this.data.notifications = this.data.notifications.slice(0, 200);
    }
    this.saveData();
    return notif;
  }

  public getNotifications(options?: {
    recipientType?: 'customer' | 'staff' | 'admin';
    recipientId?: string;
    phoneNumber?: string;
    email?: string;
  }): NotificationItem[] {
    let list = (this.data.notifications || []).slice();
    if (options?.recipientType) {
      list = list.filter(n => n.recipientType === options.recipientType);
    }
    if (options?.recipientType === 'customer') {
      const cleanPhone = (options.phoneNumber || '').replace(/\D/g, '');
      const cleanEmail = (options.email || '').trim().toLowerCase();
      list = list.filter(n =>
        (options.recipientId && n.recipientId === options.recipientId) ||
        (cleanPhone && n.recipientPhone?.replace(/\D/g, '') === cleanPhone) ||
        (cleanEmail && n.recipientEmail?.toLowerCase() === cleanEmail)
      );
    } else if (options?.recipientType === 'staff' && (options.recipientId || options.phoneNumber)) {
      const cleanPhone = (options.phoneNumber || '').replace(/\D/g, '');
      list = list.filter(
        n =>
          (options.recipientId && n.recipientId === options.recipientId) ||
          (cleanPhone && n.recipientPhone?.replace(/\D/g, '') === cleanPhone)
      );
    } else if (options?.recipientId) {
      list = list.filter(n => n.recipientId === options.recipientId);
    }
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public markNotificationRead(id: string): NotificationItem | null {
    const notif = (this.data.notifications || []).find(n => n.id === id);
    if (!notif) return null;
    notif.isRead = true;
    this.saveData();
    return notif;
  }

  public markAllNotificationsRead(recipientType: 'customer' | 'staff' | 'admin', recipientId?: string, phoneNumber?: string): void {
    const cleanPhone = (phoneNumber || '').replace(/\D/g, '');
    (this.data.notifications || []).forEach(n => {
      if (n.recipientType !== recipientType) return;
      if (recipientType === 'customer') {
        if (
          (recipientId && n.recipientId === recipientId) ||
          (cleanPhone && n.recipientPhone?.replace(/\D/g, '') === cleanPhone)
        ) {
          n.isRead = true;
        }
      } else if (recipientType === 'staff' && (recipientId || cleanPhone)) {
        if (
          (recipientId && n.recipientId === recipientId) ||
          (cleanPhone && n.recipientPhone?.replace(/\D/g, '') === cleanPhone)
        ) {
          n.isRead = true;
        }
      } else {
        n.isRead = true;
      }
    });
    this.saveData();
  }

  // --- Quotations CRUD ---
  public getQuotations(options?: {
    status?: QuotationStatus | 'all';
    search?: string;
    startDate?: string;
    endDate?: string;
    urgentOnly?: boolean;
    staffId?: string;
  }): QuotationRequest[] {
    let result = this.data.quotations.slice();

    if (options?.status && options.status !== 'all') {
      result = result.filter(q => q.status === options.status);
    }

    if (options?.urgentOnly) {
      result = result.filter(q => !!q.isUrgent);
    }

    if (options?.staffId && options.staffId !== 'all') {
      result = result.filter(q => q.assignedStaffId === options.staffId);
    }

    if (options?.search) {
      const q = options.search.toLowerCase().trim();
      result = result.filter(
        item =>
          item.requestCode.toLowerCase().includes(q) ||
          item.customerName.toLowerCase().includes(q) ||
          item.companyName.toLowerCase().includes(q) ||
          item.phoneNumber.includes(q) ||
          item.email.toLowerCase().includes(q)
      );
    }

    if (options?.startDate) {
      result = result.filter(q => q.createdAt >= options.startDate!);
    }

    if (options?.endDate) {
      result = result.filter(q => q.createdAt <= options.endDate!);
    }

    // Prioritize active urgent quotations at top, then newest
    return result.sort((a, b) => {
      const aUrgentActive = a.isUrgent && a.status !== 'da_hoan_thanh' && a.status !== 'da_huy' ? 1 : 0;
      const bUrgentActive = b.isUrgent && b.status !== 'da_hoan_thanh' && b.status !== 'da_huy' ? 1 : 0;
      if (aUrgentActive !== bUrgentActive) return bUrgentActive - aUrgentActive;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }

  public getQuotationsByStaff(staffId: string, staffPhone?: string): QuotationRequest[] {
    const cleanPhone = (staffPhone || '').replace(/\D/g, '');
    return this.data.quotations
      .filter(
        q =>
          q.assignedStaffId === staffId ||
          (cleanPhone && (q.assignedStaffPhone || '').replace(/\D/g, '') === cleanPhone)
      )
      .sort((a, b) => {
        const aUrgentActive = a.isUrgent && a.status !== 'da_hoan_thanh' && a.status !== 'da_huy' ? 1 : 0;
        const bUrgentActive = b.isUrgent && b.status !== 'da_hoan_thanh' && b.status !== 'da_huy' ? 1 : 0;
        if (aUrgentActive !== bUrgentActive) return bUrgentActive - aUrgentActive;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }

  public getQuotationsByCustomer(customerId?: string, phoneNumber?: string, requestCode?: string): QuotationRequest[] {
    const cleanPhone = (phoneNumber || '').replace(/\D/g, '');
    const cleanCode = (requestCode || '').trim().toUpperCase();
    return this.data.quotations
      .filter(q => {
        if (cleanCode && cleanPhone) {
          return q.requestCode.toUpperCase() === cleanCode && q.phoneNumber.replace(/\D/g, '') === cleanPhone;
        }
        return (
          (customerId && q.customerId === customerId) ||
          (cleanPhone && q.phoneNumber.replace(/\D/g, '') === cleanPhone)
        );
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getQuotationById(id: string): QuotationRequest | null {
    return this.data.quotations.find(q => q.id === id || q.requestCode === id) || null;
  }

  public createQuotation(payload: {
    customerId?: string;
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
  }): QuotationRequest {
    const now = new Date();
    const yearMonth = now.getFullYear().toString() + (now.getMonth() + 1).toString().padStart(2, '0');
    const quoteNum = this.data.quoteCounter++;
    const requestCode = `NV-${yearMonth}-${quoteNum}`;

    // Resolve selected or default sales staff
    const staffList = this.getSalesStaff(false);
    const chosenStaff =
      (payload.assignedStaffId && staffList.find(s => s.id === payload.assignedStaffId)) ||
      staffList.find(s => s.isDefault) ||
      staffList[0];

    // Fill in product details for items
    const filledItems = (payload.items || []).map((item, idx) => {
      const product = this.data.products.find(p => p.id === item.productId);
      return {
        id: `item-${Date.now()}-${idx}`,
        productId: item.productId,
        productCode: item.productCode || product?.code || 'NV-CUSTOM',
        productName: item.productName || product?.name || 'Sản phẩm hút ẩm',
        packagingType: item.packagingType || (product?.packaging[0]?.size || 'Bao tiêu chuẩn'),
        quantity: Number(item.quantity) || 1,
        unit: (item.unit || product?.priceUnit || 'kg') as any,
        note: item.note || '',
      };
    });

    const newQuotation: QuotationRequest = {
      id: `quot-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      requestCode,
      customerId: payload.customerId,
      customerName: payload.customerName.trim(),
      companyName: (payload.companyName || '').trim() || 'Khách hàng cá nhân / Doanh nghiệp',
      phoneNumber: payload.phoneNumber.trim(),
      email: payload.email.trim(),
      address: payload.address.trim(),
      intendedUse: payload.intendedUse || 'Bảo quản đóng gói công nghiệp',
      technicalRequirements: payload.technicalRequirements || '',
      additionalNotes: payload.additionalNotes || '',
      attachmentName: payload.attachmentName || '',
      isUrgent: !!payload.isUrgent,
      assignedStaffId: chosenStaff?.id,
      assignedStaffName: chosenStaff?.fullName,
      assignedStaffPhone: chosenStaff?.phoneNumber,
      assignedStaff: chosenStaff ? `${chosenStaff.fullName} (${chosenStaff.phoneNumber})` : undefined,
      staffNotifiedAt: now.toISOString(),
      items: filledItems,
      status: 'moi_tiep_nhan',
      statusHistory: [
        {
          status: 'moi_tiep_nhan',
          changedAt: now.toISOString(),
          note: payload.isUrgent
            ? `Yêu cầu BÁO GIÁ GẤP - Chuyển ngay tới ${chosenStaff?.fullName || 'nhân viên trực'} (${chosenStaff?.phoneNumber || '0963181111'})`
            : `Tiếp nhận & phân công cho ${chosenStaff?.fullName || 'phòng kinh doanh'} (${chosenStaff?.phoneNumber || '0963181111'})`
        }
      ],
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    this.data.quotations.unshift(newQuotation);
    this.saveData();
    return newQuotation;
  }

  public updateQuotationStatus(id: string, newStatus: QuotationStatus, note?: string): QuotationRequest | null {
    const quotation = this.data.quotations.find(q => q.id === id);
    if (!quotation) return null;

    quotation.status = newStatus;
    quotation.updatedAt = new Date().toISOString();
    if (!quotation.statusHistory) quotation.statusHistory = [];
    quotation.statusHistory.push({
      status: newStatus,
      changedAt: new Date().toISOString(),
      note: note || `Cập nhật trạng thái thành ${newStatus}`,
    });

    this.saveData();
    return quotation;
  }

  public updateQuotationDetails(id: string, updates: {
    internalNotes?: string;
    adminReplyNote?: string;
    quotedTotalAmount?: number | null;
    assignedStaff?: string;
    assignedStaffId?: string;
    status?: QuotationStatus;
    quotedAt?: string;
    customerNotifiedAt?: string;
  }): QuotationRequest | null {
    const quotation = this.data.quotations.find(q => q.id === id);
    if (!quotation) return null;

    if (updates.internalNotes !== undefined) quotation.internalNotes = updates.internalNotes;
    if (updates.adminReplyNote !== undefined) quotation.adminReplyNote = updates.adminReplyNote;
    if (updates.quotedTotalAmount !== undefined) quotation.quotedTotalAmount = updates.quotedTotalAmount;
    if (updates.assignedStaff !== undefined) quotation.assignedStaff = updates.assignedStaff;
    if (updates.assignedStaffId !== undefined) {
      const staff = this.getSalesStaffById(updates.assignedStaffId);
      if (staff) {
        quotation.assignedStaffId = staff.id;
        quotation.assignedStaffName = staff.fullName;
        quotation.assignedStaffPhone = staff.phoneNumber;
        quotation.assignedStaff = `${staff.fullName} (${staff.phoneNumber})`;
      }
    }
    if (updates.status !== undefined && updates.status !== quotation.status) {
      quotation.status = updates.status;
      if (!quotation.statusHistory) quotation.statusHistory = [];
      quotation.statusHistory.push({
        status: updates.status,
        changedAt: new Date().toISOString(),
        note: updates.adminReplyNote || 'Quản trị viên đã cập nhật và gửi báo giá tới khách hàng',
      });
    }
    if (updates.quotedAt !== undefined) quotation.quotedAt = updates.quotedAt;
    if (updates.customerNotifiedAt !== undefined) quotation.customerNotifiedAt = updates.customerNotifiedAt;

    quotation.updatedAt = new Date().toISOString();

    this.saveData();
    return quotation;
  }

  public deleteQuotation(id: string): boolean {
    const index = this.data.quotations.findIndex(q => q.id === id);
    if (index === -1) return false;
    this.data.quotations.splice(index, 1);
    this.saveData();
    return true;
  }

  // --- Company Information ---
  public getCompanyInfo(): CompanyInfo {
    return this.data.company;
  }

  public updateCompanyInfo(updates: Partial<CompanyInfo>): CompanyInfo {
    Object.assign(this.data.company, updates);
    this.saveData();
    return this.data.company;
  }

  // --- Testimonials CRUD ---
  public getTestimonials(onlyDisplayed = true): CustomerTestimonial[] {
    if (onlyDisplayed) {
      return this.data.testimonials.filter(t => t.isDisplayed);
    }
    return this.data.testimonials;
  }

  public createTestimonial(testimonial: Partial<CustomerTestimonial>): CustomerTestimonial {
    const newTest: CustomerTestimonial = {
      id: `test-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      customerName: testimonial.customerName || '',
      companyName: testimonial.companyName || '',
      position: testimonial.position || '',
      industry: testimonial.industry || '',
      feedback: testimonial.feedback || '',
      rating: testimonial.rating || 5,
      isDisplayed: testimonial.isDisplayed !== false,
      createdAt: new Date().toISOString(),
    };
    this.data.testimonials.unshift(newTest);
    this.saveData();
    return newTest;
  }

  public updateTestimonial(id: string, updates: Partial<CustomerTestimonial>): CustomerTestimonial | null {
    const t = this.data.testimonials.find(item => item.id === id);
    if (!t) return null;
    Object.assign(t, updates);
    this.saveData();
    return t;
  }

  public deleteTestimonial(id: string): boolean {
    const idx = this.data.testimonials.findIndex(item => item.id === id);
    if (idx === -1) return false;
    this.data.testimonials.splice(idx, 1);
    this.saveData();
    return true;
  }

  // --- Contact Messages ---
  public getContactMessages(): ContactMessage[] {
    return this.data.contactMessages.slice().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public createContactMessage(payload: Partial<ContactMessage>): ContactMessage {
    const msg: ContactMessage = {
      id: `msg-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      fullName: payload.fullName || '',
      companyName: payload.companyName || '',
      phone: payload.phone || '',
      email: payload.email || '',
      subject: payload.subject || 'Liên hệ tư vấn',
      message: payload.message || '',
      status: 'unread',
      createdAt: new Date().toISOString(),
    };
    this.data.contactMessages.unshift(msg);
    this.saveData();
    return msg;
  }

  public updateContactMessageStatus(id: string, status: 'unread' | 'read' | 'replied'): ContactMessage | null {
    const msg = this.data.contactMessages.find(m => m.id === id);
    if (!msg) return null;
    msg.status = status;
    this.saveData();
    return msg;
  }

  // --- Orders CRUD (Mua Hàng Trực Tiếp / Giỏ Hàng) ---
  public getOrders(options?: {
    status?: OrderStatus | 'all';
    search?: string;
    startDate?: string;
    endDate?: string;
  }): CustomerOrder[] {
    let result = (this.data.orders || []).slice();

    if (options?.status && options.status !== 'all') {
      result = result.filter(o => o.status === options.status);
    }

    if (options?.search) {
      const q = options.search.toLowerCase().trim();
      result = result.filter(
        item =>
          item.orderCode.toLowerCase().includes(q) ||
          item.customerName.toLowerCase().includes(q) ||
          (item.companyName && item.companyName.toLowerCase().includes(q)) ||
          item.phoneNumber.includes(q) ||
          (item.email && item.email.toLowerCase().includes(q)) ||
          item.address.toLowerCase().includes(q)
      );
    }

    if (options?.startDate) {
      result = result.filter(o => o.createdAt >= options.startDate!);
    }

    if (options?.endDate) {
      result = result.filter(o => o.createdAt <= options.endDate!);
    }

    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getOrdersByCustomer(customerId?: string, phoneNumber?: string, orderCode?: string): CustomerOrder[] {
    const cleanPhone = (phoneNumber || '').replace(/\D/g, '');
    const cleanCode = (orderCode || '').trim().toUpperCase();
    return (this.data.orders || [])
      .filter(o => {
        if (cleanCode && cleanPhone) {
          return o.orderCode.toUpperCase() === cleanCode && o.phoneNumber.replace(/\D/g, '') === cleanPhone;
        }
        return (
          (customerId && o.customerId === customerId) ||
          (cleanPhone && o.phoneNumber.replace(/\D/g, '') === cleanPhone)
        );
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getOrderById(id: string): CustomerOrder | null {
    return (this.data.orders || []).find(o => o.id === id || o.orderCode === id) || null;
  }

  public createOrder(payload: {
    customerId?: string;
    customerName: string;
    phoneNumber: string;
    email?: string;
    companyName?: string;
    taxCode?: string;
    address: string;
    notes?: string;
    paymentMethod?: PaymentMethod;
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
  }): CustomerOrder {
    const now = new Date();
    const yearMonth = now.getFullYear().toString() + (now.getMonth() + 1).toString().padStart(2, '0');
    if (!this.data.orderCounter) {
      this.data.orderCounter = 1003;
    }
    const orderNum = this.data.orderCounter++;
    const orderCode = `NV-DH-${yearMonth}-${orderNum}`;

    if (!this.data.orders) {
      this.data.orders = [];
    }

    // Process and validate items
    const items: OrderItem[] = (payload.items || []).map((item, idx) => {
      const product = this.data.products.find(p => p.id === item.productId);
      const qty = Math.max(1, Number(item.quantity) || 1);
      const unitPrice = item.price > 0 ? item.price : (product?.basePrice || 50000);
      const lineTotal = unitPrice * qty;

      return {
        id: `item-ord-${Date.now()}-${idx}`,
        productId: item.productId,
        productCode: item.productCode || product?.code || 'NV-SANPHAM',
        productName: item.productName || product?.name || 'Sản phẩm hút ẩm Nam Việt',
        imageUrl: item.imageUrl || product?.imageUrl || 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=800&q=80',
        packagingType: item.packagingType || (product?.packaging?.[0]?.size || 'Quy cách chuẩn'),
        price: unitPrice,
        quantity: qty,
        unit: item.unit || product?.priceUnit || 'gói',
        lineTotal,
      };
    });

    const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
    // Miễn phí vận chuyển cho đơn hàng từ 1.000.000đ trở lên, còn lại phí ship 30.000đ
    const shippingFee = subtotal >= 1000000 || subtotal === 0 ? 0 : 30000;
    const discount = 0;
    const totalAmount = subtotal + shippingFee - discount;
    const method = payload.paymentMethod || 'cod';

    const newOrder: CustomerOrder = {
      id: `ord-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      orderCode,
      customerId: payload.customerId,
      customerName: payload.customerName.trim(),
      phoneNumber: payload.phoneNumber.trim(),
      email: payload.email?.trim() || '',
      companyName: payload.companyName?.trim() || '',
      taxCode: payload.taxCode?.trim() || '',
      address: payload.address.trim(),
      notes: payload.notes?.trim() || '',
      paymentMethod: method,
      paymentStatus: method === 'bank_transfer' ? 'cho_thanh_toan' : 'chua_thanh_toan',
      isPaid: false,
      status: 'cho_xac_nhan',
      items,
      subtotal,
      shippingFee,
      discount,
      totalAmount,
      statusHistory: [
        {
          status: 'cho_xac_nhan',
          changedAt: now.toISOString(),
          note: method === 'bank_transfer'
            ? 'Đơn hàng được tạo - Chờ khách hàng quét mã QR thanh toán'
            : 'Đơn hàng mới được tạo từ trang web Nam Việt'
        }
      ],
      internalNotes: '',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    this.data.orders.unshift(newOrder);
    this.saveData();
    return newOrder;
  }

  public confirmOrderPayment(id: string, note?: string): CustomerOrder | null {
    const order = (this.data.orders || []).find(o => o.id === id || o.orderCode === id);
    if (!order) return null;

    if (order.isPaid && order.paymentStatus === 'da_thanh_toan') {
      return order;
    }

    const now = new Date().toISOString();
    order.isPaid = true;
    order.paymentStatus = 'da_thanh_toan';
    order.paidAt = now;
    if (order.status === 'cho_xac_nhan') {
      order.status = 'da_xac_nhan';
    }
    order.updatedAt = now;
    if (!order.statusHistory) order.statusHistory = [];
    order.statusHistory.push({
      status: order.status,
      changedAt: now,
      note: note || `Khách hàng xác nhận đã chuyển khoản QR số tiền ${new Intl.NumberFormat('vi-VN').format(order.totalAmount)} đ`,
    });

    this.saveData();
    return order;
  }

  public updateOrderStatus(id: string, newStatus: OrderStatus, note?: string): CustomerOrder | null {
    const order = (this.data.orders || []).find(o => o.id === id);
    if (!order) return null;

    order.status = newStatus;
    if (newStatus === 'da_giao_hang') {
      order.isPaid = true;
      order.paymentStatus = 'da_thanh_toan';
    }
    order.updatedAt = new Date().toISOString();
    if (!order.statusHistory) order.statusHistory = [];
    order.statusHistory.push({
      status: newStatus,
      changedAt: new Date().toISOString(),
      note: note || `Cập nhật trạng thái thành ${newStatus}`,
    });

    this.saveData();
    return order;
  }

  public updateOrderDetails(id: string, updates: {
    internalNotes?: string;
    isPaid?: boolean;
    notes?: string;
    address?: string;
  }): CustomerOrder | null {
    const order = (this.data.orders || []).find(o => o.id === id);
    if (!order) return null;

    if (updates.internalNotes !== undefined) order.internalNotes = updates.internalNotes;
    if (updates.isPaid !== undefined) {
      order.isPaid = updates.isPaid;
      order.paymentStatus = updates.isPaid ? 'da_thanh_toan' : (order.paymentMethod === 'bank_transfer' ? 'cho_thanh_toan' : 'chua_thanh_toan');
      if (updates.isPaid && !order.paidAt) order.paidAt = new Date().toISOString();
    }
    if (updates.notes !== undefined) order.notes = updates.notes;
    if (updates.address !== undefined) order.address = updates.address;
    order.updatedAt = new Date().toISOString();

    this.saveData();
    return order;
  }

  public deleteOrder(id: string): boolean {
    if (!this.data.orders) return false;
    const index = this.data.orders.findIndex(o => o.id === id);
    if (index === -1) return false;
    this.data.orders.splice(index, 1);
    this.saveData();
    return true;
  }

  // --- Dashboard Summary ---
  public getDashboardSummary(): DashboardSummary {
    const totalProducts = this.data.products.length;
    const activeProducts = this.data.products.filter(p => p.isActive).length;
    const totalCategories = this.data.categories.length;
    const newQuotations = this.data.quotations.filter(q => q.status === 'moi_tiep_nhan').length;
    const urgentQuotations = this.data.quotations.filter(
      q => !!q.isUrgent && q.status !== 'da_hoan_thanh' && q.status !== 'da_huy'
    ).length;
    const processingQuotations = this.data.quotations.filter(q => q.status === 'dang_xu_ly' || q.status === 'da_lien_he' || q.status === 'da_gui_bao_gia').length;
    const completedQuotations = this.data.quotations.filter(q => q.status === 'da_hoan_thanh').length;
    const totalQuotations = this.data.quotations.length;
    const totalContactMessages = this.data.contactMessages.length;
    const recentQuotations = this.data.quotations.slice(0, 5);

    const orders = this.data.orders || [];
    const totalOrders = orders.length;
    const pendingOrders = orders.filter(o => o.status === 'cho_xac_nhan').length;
    const completedOrders = orders.filter(o => o.status === 'da_giao_hang').length;
    const totalRevenue = orders
      .filter(o => o.status !== 'da_huy')
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const recentOrders = orders.slice(0, 5);

    const unreadAdminNotifications = (this.data.notifications || []).filter(
      n => n.recipientType === 'admin' && !n.isRead
    ).length;

    return {
      totalProducts,
      activeProducts,
      totalCategories,
      newQuotations,
      urgentQuotations,
      processingQuotations,
      completedQuotations,
      totalQuotations,
      totalContactMessages,
      recentQuotations,
      totalOrders,
      pendingOrders,
      completedOrders,
      totalRevenue,
      unreadAdminNotifications,
      recentOrders,
    };
  }
}

export const db = new DatabaseService();
