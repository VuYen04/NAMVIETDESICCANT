import React, { useState, useEffect } from 'react';
import { PhoneCall, MessageCircle, FileSpreadsheet, ArrowUp } from 'lucide-react';
import { useQuote } from '../context/QuoteContext.tsx';

interface FloatingContactProps {
  hotline: string;
  zaloUrl: string;
}

export const FloatingContact: React.FC<FloatingContactProps> = ({ hotline, zaloUrl }) => {
  const { totalItemsCount, setIsDrawerOpen } = useQuote();
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 300);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cleanPhone = hotline.replace(/\D/g, '');

  return (
    <div className="fixed bottom-6 right-5 z-40 flex flex-col items-center gap-3">
      {/* Scroll to Top */}
      {showScrollTop && (
        <button
          onClick={scrollToTop}
          className="w-10 h-10 rounded-full bg-slate-800 text-white flex items-center justify-center shadow-lg hover:bg-slate-900 transition hover:-translate-y-0.5"
          title="Lên đầu trang"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}

      {/* Quote Cart Floating Button */}
      {totalItemsCount > 0 && (
        <button
          onClick={() => setIsDrawerOpen(true)}
          className="relative w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-xl hover:bg-blue-700 transition hover:scale-105 border-2 border-white animate-bounce"
          title="Xem giỏ báo giá"
        >
          <FileSpreadsheet className="w-6 h-6" />
          <span className="absolute -top-1 -right-1 bg-red-600 text-white font-extrabold text-[10px] w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow">
            {totalItemsCount}
          </span>
        </button>
      )}

      {/* Zalo Button */}
      <a
        href={zaloUrl}
        target="_blank"
        rel="noreferrer"
        className="w-12 h-12 rounded-full bg-[#0068FF] text-white flex items-center justify-center shadow-xl hover:bg-[#0055d4] transition hover:scale-105 border-2 border-white group relative"
        title="Chat qua Zalo"
      >
        <span className="font-extrabold text-xs tracking-tighter">Zalo</span>
        <span className="absolute right-14 bg-slate-900 text-white text-[11px] font-semibold py-1 px-2.5 rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition shadow pointer-events-none">
          Chat Zalo tư vấn
        </span>
      </a>

      {/* Hotline Click-to-call Button */}
      <a
        href={`tel:${cleanPhone}`}
        className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xl hover:bg-emerald-700 transition hover:scale-105 border-2 border-white group relative"
        title={`Gọi Hotline: ${hotline}`}
      >
        <PhoneCall className="w-6 h-6 animate-pulse" />
        <span className="absolute right-14 bg-emerald-800 text-white text-[11px] font-bold py-1 px-2.5 rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition shadow pointer-events-none">
          Hotline: {hotline}
        </span>
      </a>
    </div>
  );
};
