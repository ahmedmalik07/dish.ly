import { useNavigate } from 'react-router-dom';
import { useCartStore } from '../../../shared/stores/useCartStore';
import { useAuthStore } from '../../../shared/stores/useAuthStore';
import { Minus, Plus, Trash2, ChevronLeft } from 'lucide-react';

export default function CartPage() {
  const navigate = useNavigate();
  const { restaurant } = useAuthStore();
  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const getSubtotal = useCartStore((s) => s.getSubtotal);
  const getTax = useCartStore((s) => s.getTax);
  const getTotal = useCartStore((s) => s.getTotal);
  const tableNumber = useCartStore((s) => s.tableNumber);
  const tipAmount = useCartStore((s) => s.tipAmount);
  const setTip = useCartStore((s) => s.setTip);
  const subtotal = getSubtotal();
  const taxRate = restaurant?.taxRate ?? 0;
  const tax = getTax(taxRate);
  const total = getTotal(taxRate);

  const tipOptions = [
    { label: 'No Tip', value: 0 },
    { label: '10%', value: Math.round(subtotal * 0.1 * 100) / 100 },
    { label: '15%', value: Math.round(subtotal * 0.15 * 100) / 100 },
    { label: '20%', value: Math.round(subtotal * 0.2 * 100) / 100 },
  ];

  return (
    <div className="min-h-screen bg-white">
      <div className="sticky top-0 bg-white border-b border-gray-100 px-4 h-14 flex items-center gap-3">
        <button onClick={() => navigate(-1)}>
          <ChevronLeft className="w-6 h-6" />
        </button>
        <h1 className="font-bold text-lg">Your Order (Table {tableNumber})</h1>
      </div>

      <div className="p-4 space-y-4">
        {items.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p className="text-lg">Your cart is empty</p>
            <button onClick={() => navigate(-1)} className="mt-4 text-primary font-medium">
              Browse Menu
            </button>
          </div>
        ) : (
          <>
            {items.map((item) => (
              <div key={item.id} className="flex gap-3 border-b border-gray-100 pb-4">
                <div className="flex-1">
                  <h3 className="font-semibold">{item.name}</h3>
                  {item.customizations.length > 0 && (
                    <p className="text-xs text-gray-500">{item.customizations.map((c) => `${c.name}: ${c.option}`).join(', ')}</p>
                  )}
                  <div className="flex items-center gap-2 mt-2">
                    <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="w-7 h-7 rounded border flex items-center justify-center">
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-sm w-4 text-center">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="w-7 h-7 rounded border flex items-center justify-center">
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold">
                    ${((item.price + item.customizations.reduce((s, c) => s + c.price, 0)) * item.quantity).toFixed(2)}
                  </p>
                  <button onClick={() => removeItem(item.id)} className="text-red-500 mt-1">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}

            <div>
              <h3 className="font-semibold mb-2">Tip</h3>
              <div className="grid grid-cols-4 gap-2">
                {tipOptions.map((opt) => (
                  <button
                    key={opt.label}
                    onClick={() => setTip(opt.value)}
                    className={`py-2 rounded-lg text-sm font-medium border transition-colors ${
                      tipAmount === opt.value ? 'bg-primary text-white border-primary' : 'border-gray-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1 text-sm">
              <div className="flex justify-between"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
              <div className="flex justify-between"><span>Tax</span><span>${tax.toFixed(2)}</span></div>
              {tipAmount > 0 && <div className="flex justify-between"><span>Tip</span><span>${tipAmount.toFixed(2)}</span></div>}
              <div className="flex justify-between font-bold text-lg pt-2 border-t">
                <span>Total</span><span>${total.toFixed(2)}</span>
              </div>
            </div>

            <button
              onClick={() => navigate('/checkout')}
              className="w-full bg-primary text-white font-semibold py-3 rounded-lg"
            >
              Proceed to Checkout
            </button>
          </>
        )}
      </div>
    </div>
  );
}
