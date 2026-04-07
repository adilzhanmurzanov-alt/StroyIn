import { createContext, useContext, useState, type ReactNode } from 'react';

interface OrderContextValue {
  rawText: string;
  setRawText: (text: string) => void;
  getMaterials: () => string[];
  clearOrder: () => void;
}

const OrderContext = createContext<OrderContextValue | null>(null);

export function OrderProvider({ children }: { children: ReactNode }) {
  const [rawText, setRawText] = useState('');

  const getMaterials = (): string[] => {
    return rawText
      .split(/[\n,;]+/)
      .map(s => s.replace(/^[\s\-—•\d.)+]+/, '').trim())
      .filter(Boolean);
  };

  const clearOrder = () => setRawText('');

  return (
    <OrderContext.Provider value={{ rawText, setRawText, getMaterials, clearOrder }}>
      {children}
    </OrderContext.Provider>
  );
}

export function useOrder() {
  const ctx = useContext(OrderContext);
  if (!ctx) throw new Error('useOrder must be used within OrderProvider');
  return ctx;
}
