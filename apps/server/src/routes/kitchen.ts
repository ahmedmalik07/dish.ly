import { Router } from 'express';
import { db } from '../config/firebase';
import { AuthRequest, requireAuth, requireRole } from '../middleware/auth';

const router = Router();

// Get active orders for restaurant
router.get('/orders', requireAuth, requireRole('owner', 'manager', 'chef', 'staff'), async (req: AuthRequest, res, next) => {
  try {
    const restaurantId = req.user!.restaurantId;
    const snap = await db.collection('orders')
      .where('restaurantId', '==', restaurantId)
      .where('status', 'in', ['confirmed', 'accepted', 'preparing', 'ready_for_pickup'])
      .orderBy('createdAt', 'desc')
      .get();

    const orders = snap.docs.map(d => d.data());
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

// Get today's completed orders
router.get('/orders/today', requireAuth, requireRole('owner', 'manager', 'chef', 'staff'), async (req: AuthRequest, res, next) => {
  try {
    const restaurantId = req.user!.restaurantId;
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const snap = await db.collection('orders')
      .where('restaurantId', '==', restaurantId)
      .where('status', 'in', ['served', 'cancelled'])
      .where('createdAt', '>=', startOfDay.toISOString())
      .orderBy('createdAt', 'desc')
      .get();

    res.json(snap.docs.map(d => d.data()));
  } catch (err) {
    next(err);
  }
});

// Update order status
router.patch('/orders/:id/status', requireAuth, requireRole('owner', 'manager', 'chef', 'staff'), async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    const orderRef = db.collection('orders').doc(id);
    const snap = await orderRef.get();
    if (!snap.exists) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Order not found' } });
    }

    const order = snap.data()!;
    
    // Verify the order belongs to the staff's restaurant
    if (order.restaurantId !== req.user!.restaurantId) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Not authorized for this order' } });
    }

    const previousStatus = order.status;
    const now = new Date().toISOString();
    await orderRef.update({ status, updatedAt: now });

    await db.collection('orderStatusHistory').add({
      orderId: id,
      status,
      changedBy: req.user!.uid,
      notes: notes || '',
      createdAt: now,
    });

    // Emit websocket event (handled by socket server)
    const io = (req as any).app.get('io');
    if (io) {
      io.to(`table:${order.tableId}`).emit('ORDER_STATUS_UPDATE', {
        type: 'ORDER_STATUS_UPDATE',
        timestamp: now,
        data: { order_id: id, status, previous_status: previousStatus },
      });
      io.to(`kitchen:${order.restaurantId}`).emit('ORDER_STATUS_UPDATE', {
        type: 'ORDER_STATUS_UPDATE',
        timestamp: now,
        data: { order_id: id, status },
      });
    }

    res.json({ order: { id, status, updatedAt: now } });
  } catch (err) {
    next(err);
  }
});

// Add kitchen notes
router.post('/orders/:id/notes', requireAuth, requireRole('owner', 'manager', 'chef', 'staff'), async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;
    
    // Verify ownership
    const snap = await db.collection('orders').doc(id).get();
    if (!snap.exists) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Order not found' } });
    }
    if (snap.data()!.restaurantId !== req.user!.restaurantId) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Not authorized' } });
    }
    
    await db.collection('orders').doc(id).update({ kitchenNotes: notes, updatedAt: new Date().toISOString() });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export { router as kitchenRouter };
