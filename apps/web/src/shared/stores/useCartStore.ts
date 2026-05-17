import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CartItem {
  id: string;
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  customizations: CartCustomization[];
  specialNotes?: string;
  imageUrl?: string;
}

export interface CartCustomization {
  customizationId: string;
  optionId: string;
  name: string;
  option: string;
  price: number;
}

interface CartState {
  items: CartItem[];
  restaurantSlug: string;
  tableToken: string;
  tableNumber: string;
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
  setSpecialInstructions: (text: string) => void;
  setCustomerInfo: (name: string, phone: string) => void;
  getSubtotal: () => number;
  getTax: (rate: number) => number;
  getTotal: (taxRate: number) => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      restaurantSlug: '',
      tableToken: '',
      tableNumber: '',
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
      setRestaurant: (slug, token, tableNumber) => set({ restaurantSlug: slug, tableToken: token, tableNumber }),
      setTip: (amount) => set({ tipAmount: amount }),
      setSpecialInstructions: (text) => set({ specialInstructions: text }),
      setCustomerInfo: (name, phone) => set({ customerName: name, customerPhone: phone }),
      getSubtotal: () => {
        return get().items.reduce((sum, item) => sum + (item.price + item.customizations.reduce((c, x) => c + x.price, 0)) * item.quantity, 0);
      },
      getTax: (rate) => Math.round(get().getSubtotal() * rate * 100) / 100,
      getTotal: (taxRate) => {
        const subtotal = get().getSubtotal();
        const tax = Math.round(subtotal * taxRate * 100) / 100;
        return Math.round((subtotal + tax + get().tipAmount) * 100) / 100;
      },
    }),
    { name: 'dishly-cart' }
  )
);
