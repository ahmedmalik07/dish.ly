import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCartStore } from '../../../shared/stores/useCartStore';
import { useAuthStore } from '../../../shared/stores/useAuthStore';
import api from '../../../shared/lib/api';
import { ChevronLeft, CreditCard, Banknote, UtensilsCrossed } from 'lucide-react';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { restaurant } = useAuthStore();
  const items = useCartStore((s) => s.items);
  const tableToken = useCartStore((s) => s.tableToken);
  const customerName = useCartStore((s) => s.customerName);
  const customerPhone = useCartStore((s) => s.customerPhone);
  const setCustomerInfo = useCartStore((s) => s.setCustomerInfo);
  const specialInstructions = useCartStore((s) => s.specialInstructions);
  const setSpecialInstructions = useCartStore((s) => s.setSpecialInstructions);
  const getSubtotal = useCartStore((s) => s.getSubtotal);
  const getTax = useCartStore((s) => s.getTax);
  const getTotal = useCartStore((s) => s.getTotal);
  const tipAmount = useCartStore((s) => s.tipAmount);
  const clearCart = useCartStore((s) => s.clearCart);

  const [name, setName] = useState(customerName);
  const [phone, setPhone] = useState(customerPhone);
  const [instructions, setInstructions] = useState(specialInstructions);
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'cash'>('cash');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  const taxRate = restaurant?.taxRate ?? 0;
  const subtotal = getSubtotal();
  const tax = getTax(taxRate);
  const total = getTotal(taxRate);

  const handlePlaceOrder = async () => {
    setProcessing(true);
    setError('');
    setCustomerInfo(name, phone);
    setSpecialInstructions(instructions);

    try {
      const orderItems = items.map((item) => ({
        menuItemId: item.menuItemId,
        quantity: item.quantity,
        selectedCustomizations: item.customizations.map((c) => ({
          customizationId: c.customizationId,
          optionId: c.optionId,
          customizationName: c.name,
        })),
        specialNotes: item.specialNotes || '',
      }));

      const res = await api.post('/orders', {
        tableToken,
        customerName: name,
        customerPhone: phone,
        items: orderItems,
        tipAmount,
        specialInstructions: instructions,
        paymentMethod,
      });

      const { order } = res.data;
      clearCart();
      navigate(`/order/${order.id}?session=${order.sessionId}`);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to place order. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="sticky top-0 bg-white border-b border-gray-100 px-4 h-16 flex items-center gap-3 z-10">
        <button onClick={() => navigate(-1)} className="p-2 -ml-2">
          <ChevronLeft className="w-6 h-6" />
        </button>
        <h1 className="font-bold text-lg">Checkout</h1>
      </div>

      <div className="p-4 space-y-5 max-w-lg mx-auto">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
            {error}
          </div>
        )}

        {/* Order Summary */}
        <div className="bg-white rounded-xl shadow-sm p-4">
          <h2 className="font-bold text-gray-900 mb-3">Order Summary</h2>
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="flex gap-3">
                <div className="w-14 h-14 bg-gray-100 rounded-lg flex-shrink-0 overflow-hidden">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-300"><UtensilsCrossed className="w-5 h-5" /></div>
                  )}
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-sm">{item.name} <span className="text-gray-400 font-normal">x{item.quantity}</span></p>
                  {item.customizations.length > 0 && (
                    <p className="text-xs text-gray-500">{item.customizations.map((c) => c.option).join(', ')}</p>
                  )}
                </div>
                <p className="font-semibold text-sm">${((item.price + item.customizations.reduce((s, c) => s + c.price, 0)) * item.quantity).toFixed(2)}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-100 mt-3 pt-3 space-y-1.5 text-sm">
            <div className="flex justify-between text-gray-600"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
            <div className="flex justify-between text-gray-600"><span>Tax ({(taxRate * 100).toFixed(2)}%)</span><span>${tax.toFixed(2)}</span></div>
            {tipAmount > 0 && <div className="flex justify-between text-gray-600"><span>Tip</span><span>${tipAmount.toFixed(2)}</span></div>}
            <div className="flex justify-between font-bold text-lg pt-1 border-t border-gray-100">
              <span>Total</span><span>${total.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Customer Info */}
        <div className="bg-white rounded-xl shadow-sm p-4">
          <h2 className="font-bold text-gray-900 mb-3">Your Details</h2>
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Name (optional)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full p-3.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
            />
            <input
              type="tel"
              placeholder="Phone (optional)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full p-3.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
            />
          </div>
        </div>

        {/* Special Instructions */}
        <div className="bg-white rounded-xl shadow-sm p-4">
          <h2 className="font-bold text-gray-900 mb-3">Special Instructions</h2>
          <textarea
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Any special requests for the kitchen?"
            className="w-full p-3.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
            rows={2}
          />
        </div>

        {/* Payment Method */}
        <div className="bg-white rounded-xl shadow-sm p-4">
          <h2 className="font-bold text-gray-900 mb-3">Payment Method</h2>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setPaymentMethod('card')}
              className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${
                paymentMethod === 'card' ? 'border-primary bg-orange-50' : 'border-gray-100 hover:border-gray-200'
              }`}
            >
              <CreditCard className="w-6 h-6" />
              <span className="text-sm font-semibold">Pay with Card</span>
            </button>
            <button
              onClick={() => setPaymentMethod('cash')}
              className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${
                paymentMethod === 'cash' ? 'border-primary bg-orange-50' : 'border-gray-100 hover:border-gray-200'
              }`}
            >
              <Banknote className="w-6 h-6" />
              <span className="text-sm font-semibold">Pay at Counter</span>
            </button>
          </div>
        </div>

        {paymentMethod === 'cash' && (
          <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-xl text-sm">
            You'll pay at the counter before you leave. Your order will be sent to the kitchen immediately.
          </div>
        )}

        <button
          onClick={handlePlaceOrder}
          disabled={processing || items.length === 0}
          className="w-full bg-primary text-white font-bold py-4 rounded-xl shadow-lg disabled:opacity-50 disabled:shadow-none active:scale-[0.98] transition-transform"
        >
          {processing ? 'Processing...' : `Place Order — $${total.toFixed(2)}`}
        </button>
      </div>
    </div>
  );
}
