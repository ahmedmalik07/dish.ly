import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import api from '../../../shared/lib/api';
import { io } from 'socket.io-client';

const statusSteps = [
  { key: 'confirmed', label: 'Order Received', icon: '📝' },
  { key: 'accepted', label: 'Kitchen Confirmed', icon: '👨‍🍳' },
  { key: 'preparing', label: 'Being Prepared', icon: '🔥' },
  { key: 'ready_for_pickup', label: 'Ready!', icon: '🍽️' },
  { key: 'served', label: 'Enjoy Your Meal', icon: '😋' },
];

export default function OrderTracking() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const session = searchParams.get('session');
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [estimatedTime, setEstimatedTime] = useState(15);

  useEffect(() => {
    async function loadOrder() {
      try {
        const res = await api.get(`/orders/${id}?session=${session}`);
        setOrder(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadOrder();
  }, [id, session]);

  useEffect(() => {
    if (!order) return;
    const socket = io(import.meta.env.VITE_API_URL || window.location.origin);
    socket.emit('join_table', { tableId: order.tableId, sessionId: session });

    socket.on('ORDER_STATUS_UPDATE', (data) => {
      if (data.data.order_id === id) {
        setOrder((prev: any) => ({ ...prev, status: data.data.status, updatedAt: data.data.timestamp }));
      }
    });

    return () => { socket.disconnect(); };
  }, [order?.tableId, id, session]);

  useEffect(() => {
    if (!order || order.status === 'served' || order.status === 'cancelled') return;
    const interval = setInterval(() => {
      setEstimatedTime((t) => Math.max(0, t - 1));
    }, 60000);
    return () => clearInterval(interval);
  }, [order]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <p className="text-gray-500">Order not found</p>
      </div>
    );
  }

  const currentStepIndex = statusSteps.findIndex((s) => s.key === order.status);
  const activeIndex = currentStepIndex >= 0 ? currentStepIndex : 0;

  return (
    <div className="min-h-screen bg-white">
      <div className="bg-primary text-white px-4 py-6">
        <h1 className="text-2xl font-bold">Order #{order.id.slice(0, 6).toUpperCase()}</h1>
        <p className="text-white/80 mt-1">Table {order.tableId?.slice(0, 4)}</p>
      </div>

      <div className="p-4">
        {/* Status Stepper */}
        <div className="space-y-0">
          {statusSteps.map((step, idx) => {
            const isCompleted = idx < activeIndex;
            const isCurrent = idx === activeIndex;
            return (
              <div key={step.key} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${
                      isCompleted
                        ? 'bg-green-500 text-white'
                        : isCurrent
                        ? 'bg-primary text-white ring-4 ring-orange-100'
                        : 'bg-gray-100 text-gray-400'
                    }`}
                  >
                    {isCompleted ? '✓' : step.icon}
                  </div>
                  {idx < statusSteps.length - 1 && (
                    <div className={`w-0.5 h-10 ${isCompleted ? 'bg-green-500' : 'bg-gray-200'}`} />
                  )}
                </div>
                <div className="pb-6">
                  <p className={`font-semibold ${isCurrent ? 'text-primary' : isCompleted ? 'text-gray-900' : 'text-gray-400'}`}>
                    {step.label}
                  </p>
                  {isCurrent && estimatedTime > 0 && step.key === 'preparing' && (
                    <p className="text-sm text-gray-500 mt-1">Estimated: {estimatedTime} minutes</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Order Details */}
        <div className="mt-6 bg-gray-50 rounded-xl p-4">
          <h3 className="font-semibold mb-3">Your Order</h3>
          <div className="space-y-2">
            {order.items?.map((item: any, idx: number) => (
              <div key={idx} className="flex justify-between text-sm">
                <span>{item.quantity}x {item.itemName}</span>
                <span className="font-medium">${item.subtotal.toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="border-t mt-3 pt-3 space-y-1 text-sm">
            <div className="flex justify-between"><span>Subtotal</span><span>${order.subtotal.toFixed(2)}</span></div>
            <div className="flex justify-between"><span>Tax</span><span>${order.taxAmount.toFixed(2)}</span></div>
            {order.tipAmount > 0 && <div className="flex justify-between"><span>Tip</span><span>${order.tipAmount.toFixed(2)}</span></div>}
            <div className="flex justify-between font-bold"><span>Total</span><span>${order.total.toFixed(2)}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
