import { Router } from 'express';
import { db } from '../config/firebase';
import { AuthRequest, requireAuth, requireRole } from '../middleware/auth';

const router = Router();

router.get('/dashboard', requireAuth, requireRole('owner', 'manager'), async (req: AuthRequest, res, next) => {
  try {
    const restaurantId = req.user!.restaurantId;
    const { period = 'today' } = req.query;

    const now = new Date();
    let startDate = new Date();
    
    if (period === 'today') {
      startDate.setHours(0, 0, 0, 0);
    } else if (period === 'week') {
      startDate.setDate(now.getDate() - 7);
    } else if (period === 'month') {
      startDate.setMonth(now.getMonth() - 1);
    }

    const ordersSnap = await db.collection('orders')
      .where('restaurantId', '==', restaurantId)
      .where('createdAt', '>=', startDate.toISOString())
      .get();

    const orders = ordersSnap.docs.map(d => d.data());
    const completedOrders = orders.filter((o: any) => o.status === 'served');
    const totalRevenue = completedOrders.reduce((sum: number, o: any) => sum + o.total, 0);

    // By hour
    const byHour: Record<number, { orders: number; revenue: number }> = {};
    for (let i = 0; i < 24; i++) byHour[i] = { orders: 0, revenue: 0 };
    
    for (const o of completedOrders) {
      const hour = new Date(o.createdAt).getHours();
      byHour[hour].orders++;
      byHour[hour].revenue += o.total;
    }

    // Top items
    const itemCounts: Record<string, { name: string; quantity: number; revenue: number }> = {};
    for (const o of completedOrders) {
      for (const item of o.items || []) {
        if (!itemCounts[item.itemName]) {
          itemCounts[item.itemName] = { name: item.itemName, quantity: 0, revenue: 0 };
        }
        itemCounts[item.itemName].quantity += item.quantity;
        itemCounts[item.itemName].revenue += item.subtotal;
      }
    }

    const activeTablesSnap = await db.collection('orders')
      .where('restaurantId', '==', restaurantId)
      .where('status', 'in', ['confirmed', 'accepted', 'preparing', 'ready_for_pickup'])
      .get();
    
    const activeTableIds = new Set(activeTablesSnap.docs.map(d => d.data().tableId));

    const statusBreakdown: Record<string, number> = {};
    for (const o of orders) {
      statusBreakdown[o.status] = (statusBreakdown[o.status] || 0) + 1;
    }

    res.json({
      summary: {
        totalOrders: completedOrders.length,
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        averageOrderValue: completedOrders.length > 0 ? Math.round((totalRevenue / completedOrders.length) * 100) / 100 : 0,
        activeTables: activeTableIds.size,
      },
      byHour: Object.entries(byHour).map(([hour, data]) => ({
        hour: parseInt(hour),
        orders: data.orders,
        revenue: Math.round(data.revenue * 100) / 100,
      })),
      topItems: Object.values(itemCounts)
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 5),
      statusBreakdown,
    });
  } catch (err) {
    next(err);
  }
});

export { router as analyticsRouter };
