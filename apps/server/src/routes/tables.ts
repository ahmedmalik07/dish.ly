import { Router } from 'express';
import { db } from '../config/firebase';
import { AuthRequest, requireAuth, requireRole } from '../middleware/auth';
import { v4 as uuidv4 } from 'uuid';
import QRCode from 'qrcode';

const router = Router();

// Validate table token (public)
router.get('/:token', async (req, res, next) => {
  try {
    const { token } = req.params;
    const snap = await db.collection('tables').where('qrToken', '==', token).limit(1).get();
    
    if (snap.empty) {
      return res.status(404).json({ error: { code: 'INVALID_TABLE', message: 'Invalid or expired QR code' } });
    }

    const table = snap.docs[0].data();
    if (!table.isActive) {
      return res.status(400).json({ error: { code: 'TABLE_INACTIVE', message: 'This table is not in service' } });
    }

    const restoSnap = await db.collection('restaurants').doc(table.restaurantId).get();
    const restaurant = restoSnap.data();

    res.json({
      table: {
        id: table.id,
        number: table.number,
        section: table.section,
        seats: table.seats,
      },
      restaurant: restaurant ? {
        id: restaurant.id,
        name: restaurant.name,
        slug: restaurant.slug,
        primaryColor: restaurant.primaryColor,
      } : null,
    });
  } catch (err) {
    next(err);
  }
});

// Manager: List tables
router.get('/', requireAuth, requireRole('owner', 'manager', 'chef', 'staff'), async (req: AuthRequest, res, next) => {
  try {
    const snap = await db.collection('tables')
      .where('restaurantId', '==', req.user!.restaurantId)
      .orderBy('number')
      .get();
    
    const tables = snap.docs.map(d => d.data());
    res.json(tables);
  } catch (err) {
    next(err);
  }
});

// Manager: Create table
router.post('/', requireAuth, requireRole('owner', 'manager'), async (req: AuthRequest, res, next) => {
  try {
    const { number, section, seats } = req.body;
    const id = uuidv4();
    const qrToken = Buffer.from(uuidv4() + uuidv4()).toString('base64url').slice(0, 43);
    
    const data = {
      id,
      restaurantId: req.user!.restaurantId,
      number: number || `${id.slice(0, 4)}`,
      qrToken,
      seats: seats || 4,
      section: section || 'Indoor',
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    await db.collection('tables').doc(id).set(data);
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

// Manager: Update table
router.patch('/:id', requireAuth, requireRole('owner', 'manager'), async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    
    // Verify ownership
    const snap = await db.collection('tables').doc(id).get();
    if (!snap.exists || snap.data()!.restaurantId !== req.user!.restaurantId) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Table not found' } });
    }
    
    await db.collection('tables').doc(id).update({ ...req.body, updatedAt: new Date().toISOString() });
    res.json({ id, ...req.body });
  } catch (err) {
    next(err);
  }
});

// Manager: Delete table (soft)
router.delete('/:id', requireAuth, requireRole('owner', 'manager'), async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    
    // Verify ownership
    const snap = await db.collection('tables').doc(id).get();
    if (!snap.exists || snap.data()!.restaurantId !== req.user!.restaurantId) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Table not found' } });
    }
    
    await db.collection('tables').doc(id).update({ isActive: false });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// Manager: Get QR code for table
router.get('/:id/qr', requireAuth, requireRole('owner', 'manager'), async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const snap = await db.collection('tables').doc(id).get();
    if (!snap.exists) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Table not found' } });
    }

    const table = snap.data()!;
    
    // Verify ownership
    if (table.restaurantId !== req.user!.restaurantId) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Not authorized' } });
    }
    
    const restoSnap = await db.collection('restaurants').doc(table.restaurantId).get();
    const restaurant = restoSnap.data();
    
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const url = `${baseUrl}/t/${restaurant?.slug}/${table.qrToken}`;
    
    const qrSvg = await QRCode.toString(url, { type: 'svg', errorCorrectionLevel: 'H', width: 300 });
    const qrPng = await QRCode.toDataURL(url, { errorCorrectionLevel: 'H', width: 300 });

    res.json({
      url,
      svg: qrSvg,
      png: qrPng,
      table: { number: table.number, section: table.section },
    });
  } catch (err) {
    next(err);
  }
});

// Manager: Regenerate QR token
router.post('/:id/regenerate', requireAuth, requireRole('owner', 'manager'), async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    
    // Verify ownership
    const snap = await db.collection('tables').doc(id).get();
    if (!snap.exists || snap.data()!.restaurantId !== req.user!.restaurantId) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Table not found' } });
    }
    
    const newToken = Buffer.from(uuidv4() + uuidv4()).toString('base64url').slice(0, 43);
    await db.collection('tables').doc(id).update({ qrToken: newToken, updatedAt: new Date().toISOString() });
    res.json({ qrToken: newToken });
  } catch (err) {
    next(err);
  }
});

// Manager: Bulk generate tables
router.post('/bulk', requireAuth, requireRole('owner', 'manager'), async (req: AuthRequest, res, next) => {
  try {
    const { start, end, section, seats } = req.body;
    const batch = db.batch();
    const created: any[] = [];

    for (let i = start; i <= end; i++) {
      const id = uuidv4();
      const qrToken = Buffer.from(uuidv4() + uuidv4()).toString('base64url').slice(0, 43);
      const data = {
        id,
        restaurantId: req.user!.restaurantId,
        number: `${i}`,
        qrToken,
        seats: seats || 4,
        section: section || 'Indoor',
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      batch.set(db.collection('tables').doc(id), data);
      created.push(data);
    }

    await batch.commit();
    res.status(201).json({ created: created.length, tables: created });
  } catch (err) {
    next(err);
  }
});

export { router as tableRouter };
