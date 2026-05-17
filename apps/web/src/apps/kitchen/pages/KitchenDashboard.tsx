import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../../shared/lib/api';
import { useAuthStore } from '../../../shared/stores/useAuthStore';
import { io } from 'socket.io-client';

const columns = [
  { key: 'confirmed', label: 'New', color: 'bg-blue-500' },
  { key: 'accepted', label: 'Accepted', color: 'bg-yellow-500' },
  { key: 'preparing', label: 'Preparing', color: 'bg-orange-500' },
  { key: 'ready_for_pickup', label: 'Ready', color: 'bg-green-500' },
];

const statusTransitions: Record<string, string> = {
  confirmed: 'accepted',
  accepted: 'preparing',
  preparing: 'ready_for_pickup',
  ready_for_pickup: 'served',
};

export default function KitchenDashboard() {
  const navigate = useNavigate();
  const { token, restaurant, user } = useAuthStore();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      navigate('/kitchen');
      return;
    }
    loadOrders();
  }, [token, navigate]);

  useEffect(() => {
    if (!restaurant?.id) return;
    const socket = io(import.meta.env.VITE_API_URL || window.location.origin);
    socket.emit('join_kitchen', { restaurantId: restaurant.id, token });

    socket.on('ORDER_CREATED', (data) => {
      setOrders((prev) => [data.data, ...prev]);
      // Play sound
      try {
        const audio = new Audio('/notification.mp3');
        audio.play().catch(() => {});
      } catch {}
    });

    socket.on('ORDER_STATUS_UPDATE', (data) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === data.data.order_id ? { ...o, status: data.data.status } : o))
      );
    });

    return () => { socket.disconnect(); };
  }, [restaurant?.id, token]);

  const loadOrders = async () => {
    try {
      const res = await api.get('/kitchen/orders');
      setOrders(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (orderId: string, newStatus: string) => {
    try {
      await api.patch(`/kitchen/orders/${orderId}/status`, { status: newStatus });
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
    } catch (err) {
      console.error(err);
    }
  };

  const logout = () => {
    useAuthStore.getState().logout();
    navigate('/kitchen');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <div className="bg-gray-800 border-b border-gray-700 px-4 py-3 flex items-center justify-between">
        <div>
          <h1 className="font-bold text-lg">{restaurant?.name}</h1>
          <p className="text-xs text-gray-400">Kitchen Display • {user?.first_name}</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={loadOrders} className="px-3 py-1.5 bg-gray-700 rounded text-sm hover:bg-gray-600">
            Refresh
          </button>
          <button onClick={logout} className="px-3 py-1.5 bg-red-600 rounded text-sm hover:bg-red-500">
            Logout
          </button>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {columns.map((col) => {
          const colOrders = orders.filter((o) => o.status === col.key);
          return (
            <div key={col.key} className="bg-gray-800 rounded-lg overflow-hidden">
              <div className={`${col.color} px-3 py-2 flex items-center justify-between`}>
                <span className="font-semibold text-sm">{col.label}</span>
                <span className="bg-black/20 px-2 py-0.5 rounded text-xs">{colOrders.length}</span>
              </div>
              <div className="p-2 space-y-2 max-h-[calc(100vh-140px)] overflow-y-auto">
                {colOrders.map((order) => (
                  <div key={order.id} className="bg-gray-700 rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-lg">Table {order.tableNumber || order.tableId?.slice(0, 4)}</span>
                      <span className="text-xs text-gray-400">
                        {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {order.items?.map((item: any, idx: number) => (
                        <div key={idx} className="text-sm">
                          <span className="font-medium">{item.quantity}x {item.itemName}</span>
                          {item.customizations?.length > 0 && (
                            <p className="text-xs text-gray-400">{item.customizations.map((c: any) => c.option).join(', ')}</p>
                          )}
                        </div>
                      ))}
                    </div>
                    {order.specialInstructions && (
                      <p className="text-xs bg-yellow-900/30 text-yellow-200 p-1.5 rounded">{order.specialInstructions}</p>
                    )}
                    <div className="flex gap-2 pt-1">
                      {statusTransitions[col.key] && (
                        <button
                          onClick={() => updateStatus(order.id, statusTransitions[col.key])}
                          className="flex-1 bg-primary hover:bg-orange-600 text-white text-sm font-medium py-1.5 rounded transition-colors"
                        >
                          {col.key === 'ready_for_pickup' ? 'Mark Served' : 'Next'}
                        </button>
                      )}
                      {col.key === 'confirmed' && (
                        <button
                          onClick={() => updateStatus(order.id, 'cancelled')}
                          className="px-2 bg-red-600 hover:bg-red-500 text-white text-sm rounded transition-colors"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {colOrders.length === 0 && (
                  <div className="text-center py-8 text-gray-500 text-sm">No orders</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
