import { Router } from 'express';
import { db } from '../config/firebase';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// Create order
router.post('/', async (req, res, next) => {
  try {
    const { tableToken, customerName, customerPhone, items, tipAmount, specialInstructions, paymentMethod } = req.body;

    // Validate table
    const tableSnap = await db.collection('tables').where('qrToken', '==', tableToken).limit(1).get();
    if (tableSnap.empty) {
      return res.status(404).json({ error: { code: 'INVALID_TABLE', message: 'Invalid table' } });
    }

    const table = tableSnap.docs[0].data();
    const restaurantId = table.restaurantId;
    const tableId = tableSnap.docs[0].id;

    // Get restaurant for tax rate
    const restoSnap = await db.collection('restaurants').doc(restaurantId).get();
    const restaurant = restoSnap.data();
    const taxRate = restaurant?.taxRate || 0;

    // Calculate totals
    let subtotal = 0;
    const orderItems: any[] = [];

    for (const item of items) {
      const menuItemSnap = await db.collection('menuItems').doc(item.menuItemId).get();
      if (!menuItemSnap.exists) continue;
      
      const menuItem = menuItemSnap.data()!;
      let itemTotal = menuItem.price * item.quantity;
      const itemCustomizations: any[] = [];

      if (item.selectedCustomizations) {
        for (const sc of item.selectedCustomizations) {
          const optSnap = await db.collection('customizationOptions').doc(sc.optionId).get();
          if (optSnap.exists) {
            const opt = optSnap.data()!;
            itemTotal += opt.priceAdjustment * item.quantity;
            itemCustomizations.push({
              name: sc.customizationName || opt.name,
              option: opt.name,
              price: opt.priceAdjustment,
            });
          }
        }
      }

      subtotal += itemTotal;
      orderItems.push({
        id: uuidv4(),
        menuItemId: item.menuItemId,
        itemName: menuItem.name,
        unitPrice: menuItem.price,
        quantity: item.quantity,
        customizations: itemCustomizations,
        subtotal: itemTotal,
        specialNotes: item.specialNotes || '',
      });
    }

    const taxAmount = Math.round(subtotal * taxRate * 100) / 100;
    const tip = tipAmount || 0;
    const total = Math.round((subtotal + taxAmount + tip) * 100) / 100;
    const sessionId = uuidv4();
    const orderId = uuidv4();
    const now = new Date().toISOString();

    const orderData = {
      id: orderId,
      restaurantId,
      tableId,
      tableNumber: table.number,
      customerName: customerName || '',
      customerPhone: customerPhone || '',
      sessionId,
      status: paymentMethod === 'cash' ? 'confirmed' : 'pending',
      subtotal,
      taxAmount,
      serviceCharge: 0,
      tipAmount: tip,
      total,
      paymentStatus: 'pending',
      paymentMethod: paymentMethod || 'card',
      specialInstructions: specialInstructions || '',
      items: orderItems,
      createdAt: now,
      updatedAt: now,
    };

    await db.collection('orders').doc(orderId).set(orderData);

    // Create status history
    await db.collection('orderStatusHistory').add({
      orderId,
      status: orderData.status,
      changedBy: null,
      notes: 'Order created',
      createdAt: now,
    });

    res.status(201).json({
      order: {
        id: orderId,
        status: orderData.status,
        subtotal,
        taxAmount,
        tipAmount: tip,
        total,
        sessionId,
        createdAt: now,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Get order by ID (requires session token)
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { session } = req.query;

    const snap = await db.collection('orders').doc(id).get();
    if (!snap.exists) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Order not found' } });
    }

    const order = snap.data()!;
    
    // Session is required for customer-facing order lookup
    if (!session || order.sessionId !== session) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Invalid session' } });
    }

    res.json(order);
  } catch (err) {
    next(err);
  }
});

// Get order status
router.get('/:id/status', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { session } = req.query;

    const snap = await db.collection('orders').doc(id).get();
    if (!snap.exists) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Order not found' } });
    }

    const order = snap.data()!;
    
    // Require session token for status lookups too
    if (!session || order.sessionId !== session) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Invalid session' } });
    }

    res.json({ status: order.status, updatedAt: order.updatedAt });
  } catch (err) {
    next(err);
  }
});

export { router as orderRouter };
