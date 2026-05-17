import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';
import { db } from '../config/firebase';
import { AuthRequest, requireAuth } from '../middleware/auth';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dishly-dev-secret-min-32-chars-long';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'dishly-refresh-secret-min-32-chars';

function generateTokens(staffId: string, email: string, restaurantId: string, role: string) {
  const accessToken = jwt.sign(
    { sub: staffId, email, restaurantId, role },
    JWT_SECRET,
    { expiresIn: '15m' }
  );
  const refreshToken = jwt.sign(
    { sub: staffId, tokenVersion: 1 },
    JWT_REFRESH_SECRET,
    { expiresIn: '7d' }
  );
  return { accessToken, refreshToken };
}

// Staff login with email/password
router.post('/staff/login', async (req, res, next) => {
  try {
    const { email, password, pin_code } = req.body;
    
    if (!email && !pin_code) {
      return res.status(400).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Email or PIN required' } });
    }

    let staffQuery = db.collection('staff');
    let staffSnap;
    
    if (pin_code && email) {
      staffSnap = await staffQuery.where('email', '==', email).where('pinCode', '==', pin_code).limit(1).get();
    } else if (pin_code) {
      staffSnap = await staffQuery.where('pinCode', '==', pin_code).limit(1).get();
    } else {
      staffSnap = await staffQuery.where('email', '==', email).limit(1).get();
    }

    if (staffSnap.empty) {
      return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid credentials' } });
    }

    const staffDoc = staffSnap.docs[0];
    const staff = staffDoc.data();

    if (password && staff.passwordHash) {
      const valid = await bcrypt.compare(password, staff.passwordHash);
      if (!valid) {
        return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid password' } });
      }
    }

    const restaurantSnap = await db.collection('restaurants').doc(staff.restaurantId).get();
    const restaurant = restaurantSnap.data();

    const tokens = generateTokens(staffDoc.id, staff.email, staff.restaurantId, staff.role);

    await staffDoc.ref.update({ lastLogin: new Date().toISOString() });

    res.json({
      access_token: tokens.accessToken,
      refresh_token: tokens.refreshToken,
      staff: {
        id: staffDoc.id,
        first_name: staff.firstName,
        last_name: staff.lastName,
        role: staff.role,
        restaurant: restaurant ? {
          id: staff.restaurantId,
          name: restaurant.name,
          slug: restaurant.slug,
          primary_color: restaurant.primaryColor,
          currency: restaurant.currency,
          taxRate: restaurant.taxRate || 0,
          serviceChargeRate: restaurant.serviceChargeRate || 0,
          logoUrl: restaurant.logoUrl || '',
        } : null,
      }
    });
  } catch (err) {
    next(err);
  }
});

// Register restaurant (onboarding)
router.post('/restaurant/register', async (req, res, next) => {
  try {
    const {
      name,
      slug,
      email,
      password,
      firstName,
      lastName,
      description,
      address,
      phone,
      currency = 'USD',
      taxRate = 0,
      primaryColor = '#ff6b35',
    } = req.body;

    // Validate slug
    const slugRegex = /^[a-z0-9-]+$/;
    if (!slugRegex.test(slug)) {
      return res.status(400).json({ error: { code: 'INVALID_SLUG', message: 'Slug must be lowercase alphanumeric with hyphens only' } });
    }

    // Check slug uniqueness
    const existing = await db.collection('restaurants').where('slug', '==', slug).limit(1).get();
    if (!existing.empty) {
      return res.status(409).json({ error: { code: 'SLUG_TAKEN', message: 'Restaurant slug already exists' } });
    }

    const now = new Date().toISOString();
    const restaurantId = uuidv4();
    const ownerId = uuidv4();

    const restaurantData = {
      id: restaurantId,
      slug,
      name,
      description: description || '',
      primaryColor,
      currency,
      taxRate,
      serviceChargeRate: 0,
      timezone: 'America/New_York',
      address: address || '',
      phone: phone || '',
      isActive: true,
      ownerId,
      settings: {
        features: { callWaiter: true, preOrdering: false, reservations: false, splitBill: false },
        operatingHours: {
          monday: { open: '09:00', close: '22:00' },
          tuesday: { open: '09:00', close: '22:00' },
          wednesday: { open: '09:00', close: '22:00' },
          thursday: { open: '09:00', close: '22:00' },
          friday: { open: '09:00', close: '23:00' },
          saturday: { open: '09:00', close: '23:00' },
          sunday: { open: '09:00', close: '22:00' },
        }
      },
      createdAt: now,
      updatedAt: now,
    };

    const passwordHash = await bcrypt.hash(password, 12);
    const staffData = {
      id: ownerId,
      restaurantId,
      email,
      passwordHash,
      firstName,
      lastName: lastName || '',
      role: 'owner',
      isActive: true,
      createdAt: now,
    };

    // Create in Firestore batch
    const batch = db.batch();
    batch.set(db.collection('restaurants').doc(restaurantId), restaurantData);
    batch.set(db.collection('staff').doc(ownerId), staffData);
    await batch.commit();

    // Generate default menu categories
    const categories = [
      { name: 'Starters', sortOrder: 1 },
      { name: 'Mains', sortOrder: 2 },
      { name: 'Sides', sortOrder: 3 },
      { name: 'Drinks', sortOrder: 4 },
      { name: 'Desserts', sortOrder: 5 },
    ];

    const catBatch = db.batch();
    for (const cat of categories) {
      const catId = uuidv4();
      catBatch.set(db.collection('menuCategories').doc(catId), {
        id: catId,
        restaurantId,
        name: cat.name,
        sortOrder: cat.sortOrder,
        isActive: true,
        createdAt: now,
      });
    }
    await catBatch.commit();

    // Generate default tables (1-12)
    const tableBatch = db.batch();
    for (let i = 1; i <= 12; i++) {
      const tableId = uuidv4();
      const qrToken = Buffer.from(uuidv4() + uuidv4()).toString('base64url').slice(0, 43);
      tableBatch.set(db.collection('tables').doc(tableId), {
        id: tableId,
        restaurantId,
        number: `${i}`,
        qrToken,
        seats: 4,
        section: i <= 8 ? 'Indoor' : 'Patio',
        isActive: true,
        createdAt: now,
      });
    }
    await tableBatch.commit();

    const tokens = generateTokens(ownerId, email, restaurantId, 'owner');

    res.status(201).json({
      message: 'Restaurant registered successfully',
      restaurant: restaurantData,
      staff: {
        id: ownerId,
        first_name: firstName,
        last_name: lastName,
        role: 'owner',
      },
      access_token: tokens.accessToken,
      refresh_token: tokens.refreshToken,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/staff/me', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const staffSnap = await db.collection('staff').doc(req.user!.uid).get();
    if (!staffSnap.exists) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Staff not found' } });
    }
    const staff = staffSnap.data();
    res.json({
      id: staffSnap.id,
      first_name: staff!.firstName,
      last_name: staff!.lastName,
      role: staff!.role,
      restaurant_id: staff!.restaurantId,
    });
  } catch (err) {
    next(err);
  }
});

export { router as authRouter };
