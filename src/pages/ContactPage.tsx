import React, { useState } from 'react';
import {
  PhoneCall,
  Mail,
  MapPin,
  Clock,
  Send,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  MessageSquare,
  Building,
  Factory,
} from 'lucide-react';
import { CompanyInfo } from '../types/index.ts';
import { api } from '../services/api.ts';

interface ContactPageProps {
  company: CompanyInfo;
}

export const ContactPage: React.FC<ContactPageProps> = ({ company }) => {
  const [formData, setFormData] = useState({
    fullName: '',
    companyName: '',
    phone: '',
    email: '',
    subject: '',
    message: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    setSubmitSuccess(false);

    try {
      const res = await api.submitContact(formData);
      if (res.success) {
        setSubmitSuccess(true);
        setFormData({
          fullName: '',
          companyName: '',
          phone: '',
          email: '',
          subject: '',
          message: '',
        });
      } else {
        setErrorMsg(res.message || 'Không thể gửi tin nhắn.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể kết nối đến máy chủ. Vui lòng thử lại sau.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-12">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-blue-900 rounded-3xl p-8 sm:p-12 text-white relative overflow-hidden shadow-lg">
        <div className="max-w-2xl relative z-10 space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-800/80 text-cyan-300 text-xs font-semibold">
            <PhoneCall className="w-3.5 h-3.5" />
            <span>Kết Nối Trực Tiếp & Tư Vấn Kỹ Thuật</span>
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-white">
            LIÊN HỆ HÚT ẨM NAM VIỆT
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Hỗ trợ tư vấn giải pháp kiểm soát độ ẩm cho doanh nghiệp 24/7. Cung cấp mẫu thử nghiệm và bảng báo giá chính thức trong ngày.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Contact Info & Addresses */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-6">
            <h2 className="text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3">
              Thông Tin Liên Hệ Trực Tiếp
            </h2>

            <div className="space-y-4 text-xs">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                  <Building className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-slate-900">Trụ sở điều hành chính:</div>
                  <div className="text-slate-600 mt-0.5 leading-relaxed">{company.headquarters}</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0 mt-0.5">
                  <Factory className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-slate-900">Nhà máy sản xuất & Tổng kho:</div>
                  <div className="text-slate-600 mt-0.5 leading-relaxed">{company.factoryAddress}</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                  <PhoneCall className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-slate-900">Hotline 24/7:</div>
                  <div className="mt-0.5">
                    <a href={`tel:${company.hotline.replace(/\D/g, '')}`} className="font-extrabold text-blue-700 text-sm hover:underline">
                      {company.hotline}
                    </a>{' '}
                    <span className="text-slate-500">({company.businessPhone})</span>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-slate-900">Email phòng kinh doanh:</div>
                  <div className="text-slate-600 mt-0.5">{company.salesEmail}</div>
                  <div className="text-slate-500 text-[11px] mt-0.5">Kỹ thuật: {company.technicalEmail}</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 mt-0.5">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-slate-900">Giờ làm việc văn phòng:</div>
                  <div className="text-slate-600 mt-0.5">{company.businessHours}</div>
                </div>
              </div>
            </div>

            {/* Quick Chat Buttons */}
            <div className="pt-4 border-t border-slate-100 grid grid-cols-2 gap-3">
              <a
                href={company.zaloUrl}
                target="_blank"
                rel="noreferrer"
                className="py-2.5 px-3 bg-[#0068FF] hover:bg-[#0055d4] text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <span>Nhắn qua Zalo</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <a
                href={`tel:${company.hotline.replace(/\D/g, '')}`}
                className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>Gọi Hotline</span>
              </a>
            </div>
          </div>

          {/* Interactive Google Map Preview */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm space-y-2">
            <h3 className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-red-500" />
              <span>Bản Đồ Chỉ Đường Trụ Sở</span>
            </h3>
            <div className="rounded-xl overflow-hidden aspect-video border border-slate-200 bg-slate-100">
              <iframe
                title="Nam Viet Desiccant Map"
                src={company.googleMapsEmbed}
                className="w-full h-full border-0"
                loading="lazy"
              />
            </div>
          </div>
        </div>

        {/* Right: Contact Form */}
        <div className="lg:col-span-7">
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-5">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Gửi Tin Nhắn Liên Hệ</h2>
              <p className="text-xs text-slate-500 mt-1">
                Quý khách có thể để lại lời nhắn, câu hỏi kỹ thuật hoặc phản ánh chất lượng tại đây.
              </p>
            </div>

            {submitSuccess && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>
                  Cảm ơn quý khách đã gửi tin nhắn! Bộ phận hỗ trợ của Nam Việt sẽ liên hệ lại qua điện thoại/email trong thời gian sớm nhất.
                </span>
              </div>
            )}

            {errorMsg && (
              <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Họ và tên <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Nguyễn Văn A"
                    value={formData.fullName}
                    onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Tên doanh nghiệp
                  </label>
                  <input
                    type="text"
                    placeholder="Công ty / Xưởng sản xuất"
                    value={formData.companyName}
                    onChange={e => setFormData({ ...formData, companyName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Số điện thoại <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="0912345678"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Địa chỉ email
                  </label>
                  <input
                    type="email"
                    placeholder="email@company.vn"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Tiêu đề liên hệ
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: Cần tư vấn giải pháp chống ẩm container hàng cà phê..."
                  value={formData.subject}
                  onChange={e => setFormData({ ...formData, subject: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Nội dung chi tiết <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Mô tả cụ thể yêu cầu của quý khách..."
                  value={formData.message}
                  onChange={e => setFormData({ ...formData, message: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white transition"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs transition flex items-center justify-center gap-2 shadow disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'Đang gửi...' : 'GỬI TIN NHẮN'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
