export interface Product {
  slug: string;
  name: string;
  short: string;
  description: string;
  price: number;
  unit: string;
  highlights: string[];
  available: boolean;
}

export interface CartLine {
  slug: string;
  quantity: number;
}

export interface CartItem extends CartLine {
  product: Product;
  total: number;
}

export interface Customer {
  name: string;
  email: string;
  phone: string;
  address?: string;
}

export type PaymentMethod = 'yape' | 'plin';

export type Receipt = 'ninguno' | 'boleta' | 'factura';

export interface Order {
  code: string;
  createdAt: string;
  customer: Customer;
  address: string;
  deliveryDate: string;
  deliveryTime: string;
  receipt: Receipt;
  receiptId?: string;
  payment?: PaymentMethod;
  note?: string;
  items: { name: string; quantity: number; price: number }[];
  total: number;
}
