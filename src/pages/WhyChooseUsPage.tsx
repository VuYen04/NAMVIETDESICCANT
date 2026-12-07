import React from 'react';
import {
  ShieldCheck,
  Award,
  Truck,
  CheckCircle2,
  XCircle,
  Tag,
  Sliders,
  Layers,
  FileCheck,
  ArrowRight,
  PhoneCall,
} from 'lucide-react';
import { CompanyInfo } from '../types/index.ts';

interface WhyChooseUsPageProps {
  company: CompanyInfo;
  onNavigate: (view: string, param?: string) => void;
}

export const WhyChooseUsPage: React.FC<WhyChooseUsPageProps> = ({ company, onNavigate }) => {
  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-16">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-900 via-slate-900 to-blue-950 rounded-3xl p-8 sm:p-12 text-white relative overflow-hidden shadow-lg">
        <div className="max-w-3xl relative z-10 space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-800/80 text-cyan-300 text-xs font-semibold">
            <Award className="w-3.5 h-3.5" />
            <span>Năng Lực Cạnh Tranh Của Nam Việt</span>
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-white">
            TẠI SAO DOANH NGHIỆP NÊN CHỌN HÚT ẨM NAM VIỆT?
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Chúng tôi không chỉ bán hạt hút ẩm, chúng tôi cung cấp giải pháp an toàn tuyệt đối bảo vệ uy tín thương hiệu của doanh nghiệp trước các đối tác quốc tế.
          </p>
        </div>
      </div>

      {/* 6 Key Advantages Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {company.advantages.map(adv => (
          <div
            key={adv.id}
            className="p-6 bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:border-blue-400 hover:shadow-xl transition group flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold mb-4 group-hover:bg-blue-600 group-hover:text-white transition">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="font-extrabold text-sm text-slate-900 mb-2 group-hover:text-blue-600 transition">
                {adv.title}
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                {adv.desc}
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] font-bold text-blue-600 flex items-center gap-1">
              <span>Cam kết minh bạch</span>
            </div>
          </div>
        ))}
      </div>

      {/* Comparison: Nam Viet vs Untrusted Market Suppliers */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 shadow-sm space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
            BẢNG SO SÁNH CHẤT LƯỢNG
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            NAM VIỆT DESICCANT VÀ HÀNG TRÔI NỔI NGOÀI THỊ TRƯỜNG
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-900 text-white font-bold uppercase text-[11px]">
                <th className="py-3 px-4">Tiêu Chí Đánh Giá</th>
                <th className="py-3 px-4 bg-blue-700 text-white">Nam Việt Desiccant</th>
                <th className="py-3 px-4 text-slate-400">Hàng Trôi Nổi Không Rõ Nguồn Gốc</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr className="hover:bg-slate-50">
                <td className="py-3.5 px-4 font-bold text-slate-900">Hồ sơ chứng nhận (CO/CQ)</td>
                <td className="py-3.5 px-4 bg-blue-50/50 font-bold text-blue-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Đầy đủ CO, CQ, MSDS, Test Report SGS theo từng lô</span>
                </td>
                <td className="py-3.5 px-4 text-slate-500 flex items-center gap-1.5">
                  <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                  <span>Không có giấy tờ hoặc dùng chứng chỉ giả mạo</span>
                </td>
              </tr>

              <tr className="hover:bg-slate-50">
                <td className="py-3.5 px-4 font-bold text-slate-900">Độ tinh khiết & Tỷ lệ hút ẩm</td>
                <td className="py-3.5 px-4 bg-blue-50/50 font-bold text-blue-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>SiO2 ≥ 99.2%, độ hút ẩm chuẩn ≥ 35% tại 90% RH</span>
                </td>
                <td className="py-3.5 px-4 text-slate-500 flex items-center gap-1.5">
                  <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                  <span>Pha tạp chất cát trắng, độ hút ẩm thực tế &lt; 15%</span>
                </td>
              </tr>

              <tr className="hover:bg-slate-50">
                <td className="py-3.5 px-4 font-bold text-slate-900">Chất lượng bao bì đóng gói</td>
                <td className="py-3.5 px-4 bg-blue-50/50 font-bold text-blue-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Hàn siêu âm 3-4 biên, màng Tyvek hoặc Spunbond dai chắc</span>
                </td>
                <td className="py-3.5 px-4 text-slate-500 flex items-center gap-1.5">
                  <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                  <span>Dễ bục rách trong vận chuyển làm rơi vãi hạt hỏng hàng</span>
                </td>
              </tr>

              <tr className="hover:bg-slate-50">
                <td className="py-3.5 px-4 font-bold text-slate-900">Chính sách bảo hành & Hoàn tiền</td>
                <td className="py-3.5 px-4 bg-blue-50/50 font-bold text-blue-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Đổi trả 100% ngay lập tức nếu sai lệch thông số kỹ thuật</span>
                </td>
                <td className="py-3.5 px-4 text-slate-500 flex items-center gap-1.5">
                  <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                  <span>Không bảo hành, đùn đẩy trách nhiệm khi hàng hỏng</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* CTA Box */}
      <div className="bg-gradient-to-r from-blue-700 to-cyan-600 text-white rounded-3xl p-8 sm:p-12 text-center space-y-5 shadow-xl">
        <h3 className="text-xl sm:text-2xl font-black">
          SẴN SÀNG TRẢI NGHIỆM CHẤT LƯỢNG HÚT ẨM NAM VIỆT?
        </h3>
        <p className="text-xs sm:text-sm text-blue-100 max-w-xl mx-auto leading-relaxed">
          Đăng ký nhận báo giá gốc nhà máy hoặc gọi điện để nhận ngay bộ mẫu thử nghiệm miễn phí gửi đến tận địa chỉ của bạn.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => onNavigate('quotation')}
            className="px-6 py-3 bg-white text-blue-900 hover:bg-slate-100 rounded-xl text-xs font-extrabold transition shadow"
          >
            Nhận Báo Giá Ngay
          </button>
          <a
            href={`tel:${company.hotline.replace(/\D/g, '')}`}
            className="px-6 py-3 bg-blue-950/80 hover:bg-blue-950 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 border border-blue-400/40"
          >
            <PhoneCall className="w-4 h-4" />
            <span>Hotline: {company.hotline}</span>
          </a>
        </div>
      </div>
    </div>
  );
};
