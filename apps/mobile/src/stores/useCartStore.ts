import { create } from 'zustand';

export interface CartItem {
  id: string;
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  customizations: { name: string; option: string; price: number }[];
  specialNotes?: string;
  imageUrl?: string;
}

interface CartState {
  items: CartItem[];
  restaurantSlug: string;
  tableToken: string;
  tipAmount: number;
  specialInstructions: string;
  customerName: string;
  customerPhone: string;
  addItem: (item: CartItem) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  setRestaurant: (slug: string, token: string, tableNumber: string) => void;
  setTip: (amount: number) => void;
  getSubtotal: () => number;
  getTax: (rate: number) => number;
  getTotal: (taxRate: number) => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  restaurantSlug: '',
  tableToken: '',
  tipAmount: 0,
  specialInstructions: '',
  customerName: '',
  customerPhone: '',
  addItem: (item) => set((state) => ({ items: [...state.items, item] })),
  removeItem: (id) => set((state) => ({ items: state.items.filter((i) => i.id !== id) })),
  updateQuantity: (id, quantity) =>
    set((state) => ({
      items: quantity <= 0
        ? state.items.filter((i) => i.id !== id)
        : state.items.map((i) => (i.id === id ? { ...i, quantity } : i)),
    })),
  clearCart: () => set({ items: [], tipAmount: 0, specialInstructions: '' }),
  setRestaurant: (slug, token) => set({ restaurantSlug: slug, tableToken: token }),
  setTip: (amount) => set({ tipAmount: amount }),
  getSubtotal: () => {
    return get().items.reduce((sum, item) => sum + (item.price + item.customizations.reduce((c, x) => c + x.price, 0)) * item.quantity, 0);
  },
  getTax: (rate) => Math.round(get().getSubtotal() * rate * 100) / 100,
  getTotal: (taxRate) => {
    const subtotal = get().getSubtotal();
    const tax = Math.round(subtotal * taxRate * 100) / 100;
    return Math.round((subtotal + tax + get().tipAmount) * 100) / 100;
  },
}));
