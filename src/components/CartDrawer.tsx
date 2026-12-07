import React from 'react';
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingCart,
  ArrowRight,
  ShieldCheck,
  Truck,
  FileText,
} from 'lucide-react';
import { useCart } from '../context/CartContext.tsx';
import { useQuote } from '../context/QuoteContext.tsx';
import { useCustomerAuth } from '../context/CustomerAuthContext.tsx';

interface CartDrawerProps {
  onNavigate: (view: string, param?: string) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ onNavigate }) => {
  const {
    items,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeFromCart,
    clearCart,
    subtotal,
    shippingFee,
    totalAmount,
    totalItemsCount,
  } = useCart();

  const { setIsDrawerOpen: openQuoteDrawer, totalItemsCount: quoteCount } = useQuote();
  const { isCustomerLoggedIn, openAuthModal } = useCustomerAuth();

  if (!isCartOpen) return null;

  const formatVND = (num: number) => {
    return new Intl.NumberFormat('vi-VN').format(num) + ' đ';
  };

  const handleCheckout = () => {
    if (!isCustomerLoggedIn) {
      openAuthModal(
        'Vui lòng đăng nhập tài khoản khách hàng để tiến hành mua hàng và thanh toán.',
        () => {
          setIsCartOpen(false);
          onNavigate('checkout');
        }
      );
      return;
    }
    setIsCartOpen(false);
    onNavigate('checkout');
  };

  const handleSwitchToQuote = () => {
    setIsCartOpen(false);
    openQuoteDrawer(true);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={() => setIsCartOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col">
          {/* Header */}
          <div className="px-6 py-5 bg-gradient-to-r from-blue-700 to-indigo-800 text-white flex items-center justify-between shadow-md">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-white/10 rounded-xl backdrop-blur-xs">
                <ShoppingCart className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold">Giỏ Hàng Mua Trực Tiếp</h2>
                <p className="text-xs text-blue-100">
                  {totalItemsCount} sản phẩm sẵn sàng giao
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsCartOpen(false)}
              className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
              title="Đóng giỏ hàng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Banner Free Ship */}
          <div className="bg-amber-50 border-b border-amber-200/80 px-4 py-2.5 flex items-center justify-between text-xs text-amber-900">
            <div className="flex items-center space-x-1.5">
              <Truck className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                {subtotal >= 1000000 ? (
                  <span className="font-semibold text-emerald-700">
                    Đã đủ điều kiện MIỄN PHÍ VẬN CHUYỂN toàn quốc!
                  </span>
                ) : (
                  <span>
                    Mua thêm{' '}
                    <strong className="text-blue-700">
                      {formatVND(1000000 - subtotal)}
                    </strong>{' '}
                    để được <strong>Freeship</strong>
                  </span>
                )}
              </span>
            </div>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {items.length === 0 ? (
              <div className="text-center py-16 flex flex-col items-center">
                <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mb-4">
                  <ShoppingCart className="w-10 h-10 stroke-[1.5]" />
                </div>
                <h3 className="text-base font-bold text-slate-800">
                  Giỏ hàng của bạn đang trống
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-xs">
                  Chưa có sản phẩm nào được chọn mua trực tiếp. Hãy chọn sản phẩm từ danh mục để mua ngay!
                </p>
                <button
                  onClick={() => {
                    setIsCartOpen(false);
                    onNavigate('products');
                  }}
                  className="mt-6 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm rounded-xl shadow-md transition-all cursor-pointer"
                >
                  Khám phá sản phẩm
                </button>

                {/* Option to check quotation list */}
                {quoteCount > 0 && (
                  <div className="mt-8 pt-6 border-t border-slate-200 w-full text-center">
                    <p className="text-xs text-slate-600 mb-2">
                      Bạn có <strong>{quoteCount} sản phẩm</strong> trong danh sách yêu cầu báo giá sỉ.
                    </p>
                    <button
                      onClick={handleSwitchToQuote}
                      className="inline-flex items-center space-x-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800"
                    >
                      <FileText className="w-4 h-4" />
                      <span>Xem danh sách báo giá sỉ</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              items.map(item => (
                <div
                  key={item.id}
                  className="bg-white border border-slate-200/90 rounded-2xl p-3.5 shadow-xs hover:border-blue-300 transition-all flex space-x-3.5"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.productName}
                    className="w-20 h-20 rounded-xl object-cover border border-slate-100 shrink-0 bg-slate-50"
                  />
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-1">
                        <h4 className="text-sm font-bold text-slate-900 leading-snug line-clamp-2">
                          {item.productName}
                        </h4>
                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="text-slate-400 hover:text-red-600 p-1 rounded-lg transition-colors cursor-pointer shrink-0"
                          title="Xóa khỏi giỏ"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Mã: <span className="font-semibold text-slate-700">{item.productCode}</span> • {item.packagingType}
                      </p>
                    </div>

                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100">
                      <div>
                        <span className="text-xs font-semibold text-blue-700 block">
                          {formatVND(item.price)}
                          <span className="text-[11px] font-normal text-slate-500">/{item.unit}</span>
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Thành tiền: <strong className="text-slate-800">{formatVND(item.lineTotal)}</strong>
                        </span>
                      </div>

                      {/* Quantity Selector */}
                      <div className="flex items-center border border-slate-200 rounded-lg bg-slate-50 overflow-hidden">
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="p-1.5 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
                          title="Giảm số lượng"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 text-xs font-bold text-slate-800 min-w-[28px] text-center">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="p-1.5 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
                          title="Tăng số lượng"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer / Summary & Checkout */}
          {items.length > 0 && (
            <div className="border-t border-slate-200 p-5 bg-slate-50 space-y-3">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Tiền hàng ({totalItemsCount} món):</span>
                  <span className="font-semibold text-slate-900">{formatVND(subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Phí giao hàng:</span>
                  <span className="font-semibold">
                    {shippingFee === 0 ? (
                      <span className="text-emerald-600">Miễn phí</span>
                    ) : (
                      formatVND(shippingFee)
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-200">
                  <span>Tổng thanh toán:</span>
                  <span className="text-blue-700 text-lg">{formatVND(totalAmount)}</span>
                </div>
                <p className="text-[11px] text-slate-400 italic">
                  * Giá đã bao gồm thuế VAT (nếu xuất hóa đơn). Giao hàng nhanh toàn quốc.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-2">
                <button
                  onClick={handleCheckout}
                  className="w-full py-3.5 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-xl shadow-lg hover:shadow-blue-500/25 flex items-center justify-center space-x-2 transition-all transform active:scale-[0.99] cursor-pointer"
                >
                  <span>Tiến Hành Mua Luôn / Thanh Toán</span>
                  <ArrowRight className="w-5 h-5" />
                </button>

                <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                  <button
                    onClick={clearCart}
                    className="text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                  >
                    Xóa tất cả
                  </button>
                  <button
                    onClick={handleSwitchToQuote}
                    className="text-blue-600 hover:text-blue-800 font-medium flex items-center space-x-1 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Cần báo giá sỉ số lượng lớn?</span>
                  </button>
                </div>
              </div>

              {/* Trust Badges */}
              <div className="pt-2 flex items-center justify-around border-t border-slate-200 text-[11px] text-slate-500">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Hàng chính hãng 100%
                </span>
                <span className="flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-blue-600" /> Giao hàng 24 - 48h
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
