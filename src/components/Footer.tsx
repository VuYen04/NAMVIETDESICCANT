import React from 'react';
import {
  Layers,
  PhoneCall,
  Mail,
  MapPin,
  Clock,
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  Award,
  ArrowUpRight,
} from 'lucide-react';
import { CompanyInfo, Category } from '../types/index.ts';

interface FooterProps {
  company: CompanyInfo;
  categories: Category[];
  onNavigate: (view: string, param?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ company, categories, onNavigate }) => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-slate-950 text-slate-300 pt-16 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4">
        {/* Top Feature Highlights Bar */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 pb-12 mb-12 border-b border-slate-800 text-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-900/60 border border-blue-700/50 flex items-center justify-center text-cyan-400 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-white text-sm">Chuẩn Xuất Khẩu Quốc Tế</p>
              <p className="text-slate-400">Đạt chứng chỉ RoHS 2.0, REACH, DMF-Free, ISO 9001:2015</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-900/60 border border-blue-700/50 flex items-center justify-center text-cyan-400 shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-white text-sm">Chất Lượng Cam Kết 100%</p>
              <p className="text-slate-400">Kiểm định độc lập SGS, Intertek, Quatest định kỳ</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-900/60 border border-blue-700/50 flex items-center justify-center text-cyan-400 shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-white text-sm">Giao Hàng Nhanh Chóng</p>
              <p className="text-slate-400">Giao trong 24 - 48h tại KCN Hà Nội, TP.HCM và các tỉnh thành</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-900/60 border border-blue-700/50 flex items-center justify-center text-cyan-400 shrink-0">
              <PhoneCall className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-white text-sm">Tư Vấn Kỹ Thuật Miễn Phí</p>
              <p className="text-slate-400">Khảo sát & tính toán định mức hút ẩm cho từng dòng hàng</p>
            </div>
          </div>
        </div>

        {/* Main Footer Links */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-slate-800">
          {/* Col 1 & 2: Company Profile */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={company.logoUrl || '/assets/aistudio/Logo_7b0835a1.png'}
                alt="Nam Việt Logistics & Desiccant"
                className="h-12 sm:h-14 w-auto object-contain bg-white/95 p-1 rounded-xl shadow"
              />
              <div>
                <span className="text-lg font-black text-white tracking-wide">NAM VIỆT</span>
                <span className="block text-[11px] text-cyan-400 font-semibold tracking-wider uppercase">
                  Giải Pháp Hút Ẩm & Bảo Quản Hàng Hóa
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              {company.companyName} sản xuất, nhập khẩu và phân phối hạt hút ẩm công nghiệp chất lượng cao tại Việt Nam, đồng hành cùng các doanh nghiệp dệt may, da giày, điện tử, dược phẩm và nông sản xuất khẩu trên toàn quốc.
            </p>

            <div className="space-y-2 text-xs text-slate-300">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <span><strong>Trụ sở Hà Nội:</strong> {company.headquarters}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <span><strong>Hệ thống kho bãi:</strong> {company.factoryAddress}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <PhoneCall className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>
                  <strong>Hotline 24/7:</strong>{' '}
                  <a href={`tel:${company.hotline.replace(/\D/g, '')}`} className="text-cyan-400 font-bold hover:underline">
                    {company.hotline}
                  </a>
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-cyan-400 shrink-0" />
                <span><strong>Email:</strong> {company.salesEmail}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-cyan-400 shrink-0" />
                <span><strong>Thời gian hoạt động:</strong> {company.businessHours}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span><strong>Mã số thuế:</strong> {company.taxCode}</span>
              </div>
            </div>
          </div>

          {/* Col 3: Product Categories */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
              Sản Phẩm Hút Ẩm
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              {categories.map(cat => (
                <li key={cat.id}>
                  <button
                    onClick={() => {
                      onNavigate('products', cat.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="hover:text-cyan-400 transition text-left flex items-center gap-1 group"
                  >
                    <span className="text-slate-600 group-hover:text-cyan-400">›</span>
                    <span>{cat.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 4: Quick Navigation & Services */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
              Hỗ Trợ Khách Hàng
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>
                <button
                  onClick={() => {
                    onNavigate('about');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-cyan-400 transition"
                >
                  Giới thiệu & Năng lực sản xuất
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    onNavigate('pricing');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-cyan-400 transition"
                >
                  Bảng giá & Chính sách đại lý
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    onNavigate('quotation');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-cyan-400 transition font-medium text-cyan-300"
                >
                  Gửi yêu cầu báo giá nhanh
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    onNavigate('why-us');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-cyan-400 transition"
                >
                  Tại sao chọn Nam Việt
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    onNavigate('contact');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-cyan-400 transition"
                >
                  Liên hệ & Địa chỉ kho xưởng
                </button>
              </li>
            </ul>
          </div>

          {/* Col 5: Connect & Certifications */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
              Kết Nối Nhanh
            </h4>
            <div className="space-y-3">
              <a
                href={company.zaloUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between p-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition"
              >
                <span>Nhắn tin qua Zalo</span>
                <ExternalLink className="w-4 h-4" />
              </a>

              <a
                href={`tel:${company.hotline.replace(/\D/g, '')}`}
                className="flex items-center justify-between p-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
              >
                <span>Gọi Hotline {company.hotline}</span>
                <PhoneCall className="w-4 h-4" />
              </a>

              <div className="pt-2">
                <span className="text-[11px] text-slate-400 block mb-2 font-medium">Chứng nhận chất lượng:</span>
                <div className="flex flex-wrap gap-1.5">
                  <span className="px-2 py-0.5 bg-slate-800 text-[10px] text-slate-300 rounded border border-slate-700">RoHS 2.0</span>
                  <span className="px-2 py-0.5 bg-slate-800 text-[10px] text-slate-300 rounded border border-slate-700">REACH SVHC</span>
                  <span className="px-2 py-0.5 bg-slate-800 text-[10px] text-slate-300 rounded border border-slate-700">DMF-Free</span>
                  <span className="px-2 py-0.5 bg-slate-800 text-[10px] text-slate-300 rounded border border-slate-700">ISO 9001:2015</span>
                  <span className="px-2 py-0.5 bg-slate-800 text-[10px] text-slate-300 rounded border border-slate-700">Mil-D-3464E</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="pt-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-slate-500">
          <p>
            © {currentYear} <strong>{company.brandName}</strong>. Giữ toàn quyền bảo lưu bản quyền thương hiệu.
          </p>
          <div className="flex items-center gap-4 text-slate-400">
            <span>Tiêu chuẩn xuất khẩu Hoa Kỳ & EU</span>
            <span>•</span>
            <span>Bảo mật dữ liệu báo giá B2B</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
