import React from 'react';
import {
  ShieldCheck,
  Award,
  Factory,
  CheckCircle2,
  Users,
  Target,
  Compass,
  Building,
  Truck,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { CompanyInfo } from '../types/index.ts';

interface AboutPageProps {
  company: CompanyInfo;
  onNavigate: (view: string, param?: string) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ company, onNavigate }) => {
  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-16">
      {/* Hero Header */}
      <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-blue-900 rounded-3xl p-8 sm:p-14 text-white relative overflow-hidden shadow-xl">
        <div className="max-w-3xl relative z-10 space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-800/80 text-cyan-300 text-xs font-semibold">
            <Building className="w-3.5 h-3.5" />
            <span>Giới Thiệu Về Chúng Tôi</span>
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
            {company.companyName}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {company.introText}
          </p>
        </div>
      </div>

      {/* Overview & Vision / Mission */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
        <div className="bg-white rounded-2xl p-8 border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Compass className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">Tầm Nhìn Chiến Lược</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {company.vision}
            </p>
          </div>
          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs font-semibold text-blue-700">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>Đồng hành cùng các doanh nghiệp sản xuất và xuất khẩu toàn quốc</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-8 border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
              <Target className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">Sứ Mệnh Phát Triển</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {company.mission}
            </p>
          </div>
          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs font-semibold text-blue-700">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>Bảo vệ tối đa giá trị hàng hóa của thương hiệu Việt</span>
          </div>
        </div>
      </div>

      {/* Core Values */}
      <div className="space-y-8">
        <div className="text-center max-w-2xl mx-auto">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
            GIÁ TRỊ CỐT LÕI
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900 mt-2">
            NGUYÊN TẮC HÀNH ĐỘNG CỦA NAM VIỆT
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {company.coreValues.map((val, idx) => (
            <div key={idx} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-2">
              <div className="w-10 h-10 rounded-lg bg-blue-600 text-white font-extrabold text-xs flex items-center justify-center">
                0{idx + 1}
              </div>
              <h3 className="font-bold text-sm text-slate-900">{val.title}</h3>
              <p className="text-xs text-slate-500 leading-relaxed">{val.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Quality Commitments */}
      <div className="bg-slate-900 text-white rounded-3xl p-8 sm:p-12 space-y-8">
        <div className="max-w-3xl space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
            CAM KẾT VÀNG
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
            5 CAM KẾT CHẤT LƯỢNG SẢN PHẨM & DỊCH VỤ
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {company.qualityCommitment.map((comm, i) => (
            <div key={i} className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{comm}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Manufacturing & Supply Capabilities */}
      <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-sm space-y-8">
        <div className="max-w-2xl space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
            NĂNG LỰC SẢN XUẤT & KHO BÃI
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900">
            HỆ THỐNG KHO VẬN BẮC - TRUNG - NAM
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            {company.factoryCapacity}. {company.experienceYearsNote}.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
            <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Factory className="w-4 h-4 text-blue-600" />
              <span>Nhà máy & Kho Hà Nội - Hải Dương</span>
            </div>
            <p className="text-slate-600">
              Cung ứng nhanh cho các KCN tại Bắc Ninh, Bắc Giang, Hải Phòng, Hưng Yên, Vĩnh Phúc, Phú Thọ, Thái Nguyên.
            </p>
          </div>

          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
            <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Truck className="w-4 h-4 text-blue-600" />
              <span>Tổng kho TP.HCM & Cát Lái</span>
            </div>
            <p className="text-slate-600">
              Sẵn hàng dây treo container, bột CaCl2 và hạt Silica Gel phục vụ trực tiếp các cảng biển Cát Lái, Hiệp Phước và KCN TP.HCM.
            </p>
          </div>

          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
            <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600" />
              <span>Chi nhánh Bình Dương & Đồng Nai</span>
            </div>
            <p className="text-slate-600">
              Kho bãi trung chuyển phục vụ các cụm công nghiệp dệt may, da giày, chế biến gỗ lớn nhất Đông Nam Bộ.
            </p>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-slate-600">
            Quý khách có nhu cầu tham quan nhà máy hoặc khảo sát mẫu hàng trực tiếp?
          </div>
          <button
            onClick={() => onNavigate('contact')}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-2"
          >
            <span>Liên Hệ Đặt Lịch Khảo Sát</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
