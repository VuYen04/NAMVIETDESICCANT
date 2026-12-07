import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product } from '../types/index.ts';

export interface QuoteCartItem {
  productId: string;
  productCode: string;
  productName: string;
  imageUrl: string;
  packagingType: string;
  quantity: number;
  unit: 'kg' | 'bao' | 'thùng' | 'kiện' | 'tấn' | 'gói' | 'dây' | 'thẻ';
  note?: string;
}

interface QuoteContextType {
  items: QuoteCartItem[];
  addItem: (product: Product, quantity?: number, unit?: string, packagingType?: string) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  updateUnit: (productId: string, unit: QuoteCartItem['unit']) => void;
  updatePackaging: (productId: string, packagingType: string) => void;
  clearCart: () => void;
  totalItemsCount: number;
  isDrawerOpen: boolean;
  setIsDrawerOpen: (open: boolean) => void;
}

const QuoteContext = createContext<QuoteContextType | undefined>(undefined);

export const QuoteProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<QuoteCartItem[]>(() => {
    try {
      const saved = localStorage.getItem('namviet_quote_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('namviet_quote_cart', JSON.stringify(items));
    } catch (e) {
      console.error(e);
    }
  }, [items]);

  const addItem = (product: Product, quantity = 1, unit?: string, packagingType?: string) => {
    setItems(prev => {
      const existing = prev.find(i => i.productId === product.id);
      if (existing) {
        return prev.map(i =>
          i.productId === product.id ? { ...i, quantity: i.quantity + quantity } : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          productCode: product.code,
          productName: product.name,
          imageUrl: product.imageUrl,
          packagingType: packagingType || (product.packaging[0]?.size || 'Quy cách chuẩn'),
          quantity,
          unit: (unit || product.priceUnit || 'kg') as any,
        },
      ];
    });
  };

  const removeItem = (productId: string) => {
    setItems(prev => prev.filter(i => i.productId !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId);
      return;
    }
    setItems(prev =>
      prev.map(i => (i.productId === productId ? { ...i, quantity } : i))
    );
  };

  const updateUnit = (productId: string, unit: QuoteCartItem['unit']) => {
    setItems(prev =>
      prev.map(i => (i.productId === productId ? { ...i, unit } : i))
    );
  };

  const updatePackaging = (productId: string, packagingType: string) => {
    setItems(prev =>
      prev.map(i => (i.productId === productId ? { ...i, packagingType } : i))
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const totalItemsCount = items.length;

  return (
    <QuoteContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        updateUnit,
        updatePackaging,
        clearCart,
        totalItemsCount,
        isDrawerOpen,
        setIsDrawerOpen,
      }}
    >
      {children}
    </QuoteContext.Provider>
  );
};

export const useQuote = () => {
  const ctx = useContext(QuoteContext);
  if (!ctx) throw new Error('useQuote must be used within a QuoteProvider');
  return ctx;
};
