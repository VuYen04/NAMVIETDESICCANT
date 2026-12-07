import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product } from '../types/index.ts';
import { useCustomerAuth } from './CustomerAuthContext.tsx';

export interface CartItem {
  id: string; // productId or unique combination
  productId: string;
  productCode: string;
  productName: string;
  imageUrl: string;
  packagingType: string;
  price: number;
  quantity: number;
  unit: string;
  lineTotal: number;
}

interface CartContextType {
  items: CartItem[];
  addToCart: (product: Product, quantity?: number, packagingType?: string, customPrice?: number) => void;
  buyNow: (product: Product, quantity?: number, packagingType?: string, customPrice?: number) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;
  totalItemsCount: number;
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isCustomerLoggedIn, openAuthModal } = useCustomerAuth();

  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('namviet_shopping_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('namviet_shopping_cart', JSON.stringify(items));
    } catch (e) {
      console.error('Error saving cart to localStorage:', e);
    }
  }, [items]);

  const addToCart = (
    product: Product,
    quantity = 1,
    packagingType?: string,
    customPrice?: number
  ) => {
    const chosenPackaging = packagingType || product.packaging[0]?.size || 'Quy cách chuẩn';
    const itemId = `${product.id}-${chosenPackaging}`;
    const unitPrice = customPrice !== undefined && customPrice > 0 ? customPrice : (product.basePrice || 50000);

    setItems(prev => {
      const existing = prev.find(i => i.id === itemId);
      if (existing) {
        const newQty = existing.quantity + quantity;
        return prev.map(i =>
          i.id === itemId
            ? { ...i, quantity: newQty, lineTotal: newQty * i.price }
            : i
        );
      }
      return [
        ...prev,
        {
          id: itemId,
          productId: product.id,
          productCode: product.code,
          productName: product.name,
          imageUrl: product.imageUrl,
          packagingType: chosenPackaging,
          price: unitPrice,
          quantity: Math.max(1, quantity),
          unit: product.priceUnit || 'gói',
          lineTotal: Math.max(1, quantity) * unitPrice,
        },
      ];
    });
  };

  const buyNow = (
    product: Product,
    quantity = 1,
    packagingType?: string,
    customPrice?: number
  ) => {
    if (!isCustomerLoggedIn) {
      openAuthModal(
        'Vui lòng đăng nhập tài khoản khách hàng trước khi mua hàng trực tiếp.',
        () => {
          addToCart(product, quantity, packagingType, customPrice);
          setIsCartOpen(true);
        }
      );
      return;
    }
    addToCart(product, quantity, packagingType, customPrice);
    setIsCartOpen(true);
  };

  const updateQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(itemId);
      return;
    }
    setItems(prev =>
      prev.map(i =>
        i.id === itemId
          ? { ...i, quantity, lineTotal: quantity * i.price }
          : i
      )
    );
  };

  const removeFromCart = (itemId: string) => {
    setItems(prev => prev.filter(i => i.id !== itemId));
  };

  const clearCart = () => {
    setItems([]);
  };

  const totalItemsCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  // Free shipping for orders >= 1,000,000 VND, otherwise 30,000 VND
  const shippingFee = subtotal >= 1000000 || subtotal === 0 ? 0 : 30000;
  const totalAmount = subtotal + shippingFee;

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        buyNow,
        updateQuantity,
        removeFromCart,
        clearCart,
        totalItemsCount,
        subtotal,
        shippingFee,
        totalAmount,
        isCartOpen,
        setIsCartOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
