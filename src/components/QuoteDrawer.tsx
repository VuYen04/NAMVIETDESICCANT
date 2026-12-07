import React from 'react';
import { X, Trash2, ArrowRight, Plus, Minus, FileSpreadsheet, Package } from 'lucide-react';
import { useQuote } from '../context/QuoteContext.tsx';

interface QuoteDrawerProps {
  onNavigate: (view: string, param?: string) => void;
}

export const QuoteDrawer: React.FC<QuoteDrawerProps> = ({ onNavigate }) => {
  const {
    items,
    removeItem,
    updateQuantity,
    updateUnit,
    clearCart,
    isDrawerOpen,
    setIsDrawerOpen,
  } = useQuote();

  if (!isDrawerOpen) return null;

  const handleProceed = () => {
    setIsDrawerOpen(false);
    onNavigate('quotation');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={() => setIsDrawerOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col">
          {/* Header */}
          <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-blue-600 rounded-lg">
                <FileSpreadsheet className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-sm">Danh Sách Nhận Báo Giá</h3>
                <p className="text-xs text-slate-300">
                  {items.length} sản phẩm đang được chọn
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsDrawerOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Items List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
                <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-300 mb-3">
                  <Package className="w-8 h-8" />
                </div>
                <h4 className="font-semibold text-slate-700 text-sm mb-1">
                  Chưa có sản phẩm nào
                </h4>
                <p className="text-xs text-slate-500 max-w-xs mb-4">
                  Quý khách vui lòng chọn các sản phẩm hạt hút ẩm từ danh mục để yêu cầu bảng báo giá tốt nhất.
                </p>
                <button
                  onClick={() => {
                    setIsDrawerOpen(false);
                    onNavigate('products');
                  }}
                  className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 transition"
                >
                  Xem danh mục sản phẩm
                </button>
              </div>
            ) : (
              items.map(item => (
                <div
                  key={item.productId}
                  className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 flex gap-3 relative group"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.productName}
                    className="w-16 h-16 rounded-lg object-cover bg-white border border-slate-200 shrink-0"
                  />
                  <div className="flex-1 min-w-0 pr-6">
                    <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">
                      {item.productCode}
                    </span>
                    <h5 className="font-bold text-xs text-slate-900 mt-1 line-clamp-2">
                      {item.productName}
                    </h5>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Quy cách: {item.packagingType}
                    </p>

                    <div className="flex items-center gap-2 mt-2">
                      <div className="flex items-center border border-slate-300 bg-white rounded-lg overflow-hidden">
                        <button
                          onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                          className="px-2 py-1 text-slate-500 hover:bg-slate-100 transition"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={e =>
                            updateQuantity(item.productId, Math.max(1, parseInt(e.target.value) || 1))
                          }
                          className="w-12 text-center text-xs font-bold py-1 border-x border-slate-200 focus:outline-none"
                        />
                        <button
                          onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                          className="px-2 py-1 text-slate-500 hover:bg-slate-100 transition"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Unit select */}
                      <select
                        value={item.unit}
                        onChange={e => updateUnit(item.productId, e.target.value as any)}
                        className="text-xs bg-white border border-slate-300 rounded-lg py-1 px-1.5 font-medium text-slate-700 focus:outline-none"
                      >
                        <option value="kg">kg</option>
                        <option value="bao">bao (25kg)</option>
                        <option value="thùng">thùng</option>
                        <option value="kiện">kiện</option>
                        <option value="tấn">tấn</option>
                        <option value="gói">gói</option>
                        <option value="dây">dây</option>
                        <option value="thẻ">thẻ</option>
                      </select>
                    </div>
                  </div>

                  <button
                    onClick={() => removeItem(item.productId)}
                    className="absolute top-2 right-2 text-slate-400 hover:text-red-500 p-1 rounded transition"
                    title="Xóa sản phẩm này"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Footer Actions */}
          {items.length > 0 && (
            <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-2">
              <div className="flex justify-between items-center text-xs text-slate-600 mb-2">
                <span>Số lượng mặt hàng:</span>
                <span className="font-bold text-slate-900">{items.length} mặt hàng</span>
              </div>
              <button
                onClick={handleProceed}
                className="w-full py-3 bg-gradient-to-r from-blue-700 to-cyan-600 hover:from-blue-800 hover:to-cyan-700 text-white rounded-xl font-bold text-xs shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 transition"
              >
                <span>Điền Thông Tin Nhận Báo Giá</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={clearCart}
                className="w-full py-2 text-center text-xs text-slate-500 hover:text-red-600 transition"
              >
                Xóa tất cả mặt hàng đã chọn
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
