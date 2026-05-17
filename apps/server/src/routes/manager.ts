import { Router } from 'express';
import { db } from '../config/firebase';
import { AuthRequest, requireAuth, requireRole } from '../middleware/auth';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';

const router = Router();

// Staff management
router.get('/staff', requireAuth, requireRole('owner', 'manager'), async (req: AuthRequest, res, next) => {
  try {
    const snap = await db.collection('staff')
      .where('restaurantId', '==', req.user!.restaurantId)
      .get();
    res.json(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  } catch (err) {
    next(err);
  }
});

router.post('/staff', requireAuth, requireRole('owner', 'manager'), async (req: AuthRequest, res, next) => {
  try {
    const { email, firstName, lastName, role, pinCode } = req.body;
    const id = uuidv4();
    const tempPassword = Math.random().toString(36).slice(2, 10);
    const passwordHash = await bcrypt.hash(tempPassword, 12);

    const data = {
      id,
      restaurantId: req.user!.restaurantId,
      email,
      passwordHash,
      firstName,
      lastName: lastName || '',
      role: role || 'staff',
      pinCode: pinCode || '',
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    await db.collection('staff').doc(id).set(data);
    res.status(201).json({ ...data, tempPassword });
  } catch (err) {
    next(err);
  }
});

router.patch('/staff/:id', requireAuth, requireRole('owner', 'manager'), async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    
    // Verify ownership
    const snap = await db.collection('staff').doc(id).get();
    if (!snap.exists || snap.data()!.restaurantId !== req.user!.restaurantId) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Staff member not found' } });
    }
    
    const updates: any = { ...req.body, updatedAt: new Date().toISOString() };
    if (updates.password) {
      updates.passwordHash = await bcrypt.hash(updates.password, 12);
      delete updates.password;
    }
    await db.collection('staff').doc(id).update(updates);
    res.json({ id, ...updates });
  } catch (err) {
    next(err);
  }
});

// Settings
router.get('/settings', requireAuth, requireRole('owner', 'manager'), async (req: AuthRequest, res, next) => {
  try {
    const snap = await db.collection('restaurants').doc(req.user!.restaurantId).get();
    if (!snap.exists) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Restaurant not found' } });
    res.json(snap.data());
  } catch (err) {
    next(err);
  }
});

router.patch('/settings', requireAuth, requireRole('owner', 'manager'), async (req: AuthRequest, res, next) => {
  try {
    await db.collection('restaurants').doc(req.user!.restaurantId).update({
      ...req.body,
      updatedAt: new Date().toISOString(),
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// Order history with filters
router.get('/orders', requireAuth, requireRole('owner', 'manager'), async (req: AuthRequest, res, next) => {
  try {
    let query: any = db.collection('orders').where('restaurantId', '==', req.user!.restaurantId);
    
    if (req.query.status) {
      query = query.where('status', '==', req.query.status);
    }
    
    const snap = await query.orderBy('createdAt', 'desc').limit(100).get();
    res.json(snap.docs.map(d => d.data()));
  } catch (err) {
    next(err);
  }
});

export { router as managerRouter };
