import { Router } from 'express';
import { db } from '../config/firebase';
import { AuthRequest, requireAuth, requireRole } from '../middleware/auth';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// Public menu read handled in restaurants.ts

// Manager: Create category
router.post('/categories', requireAuth, requireRole('owner', 'manager'), async (req: AuthRequest, res, next) => {
  try {
    const { name, description, sortOrder } = req.body;
    const id = uuidv4();
    const data = {
      id,
      restaurantId: req.user!.restaurantId,
      name,
      description: description || '',
      sortOrder: sortOrder || 0,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    await db.collection('menuCategories').doc(id).set(data);
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

// Manager: Update category
router.patch('/categories/:id', requireAuth, requireRole('owner', 'manager'), async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const ref = db.collection('menuCategories').doc(id);
    const snap = await ref.get();
    if (!snap.exists || snap.data()!.restaurantId !== req.user!.restaurantId) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Category not found' } });
    }
    await ref.update({ ...req.body, updatedAt: new Date().toISOString() });
    res.json({ id, ...req.body });
  } catch (err) {
    next(err);
  }
});

// Manager: Delete category (soft)
router.delete('/categories/:id', requireAuth, requireRole('owner', 'manager'), async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    
    // Verify ownership
    const snap = await db.collection('menuCategories').doc(id).get();
    if (!snap.exists || snap.data()!.restaurantId !== req.user!.restaurantId) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Category not found' } });
    }
    
    await db.collection('menuCategories').doc(id).update({ isActive: false });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// Manager: Create menu item
router.post('/items', requireAuth, requireRole('owner', 'manager'), async (req: AuthRequest, res, next) => {
  try {
    const { name, description, price, categoryId, imageUrl, allergens, dietaryTags, preparationTime, customizations } = req.body;
    const id = uuidv4();
    const now = new Date().toISOString();
    const restaurantId = req.user!.restaurantId;

    const data = {
      id,
      restaurantId,
      categoryId,
      name,
      description: description || '',
      price,
      imageUrl: imageUrl || '',
      allergens: allergens || [],
      dietaryTags: dietaryTags || [],
      preparationTime: preparationTime || 15,
      isAvailable: true,
      isFeatured: false,
      sortOrder: 0,
      createdAt: now,
    };

    await db.collection('menuItems').doc(id).set(data);

    // Create customizations if provided
    if (customizations && customizations.length > 0) {
      const batch = db.batch();
      for (const cust of customizations) {
        const custId = uuidv4();
        batch.set(db.collection('customizations').doc(custId), {
          id: custId,
          restaurantId,
          menuItemId: id,
          name: cust.name,
          type: cust.type || 'single',
          isRequired: cust.isRequired || false,
          sortOrder: cust.sortOrder || 0,
          createdAt: now,
        });

        if (cust.options) {
          for (const opt of cust.options) {
            const optId = uuidv4();
            batch.set(db.collection('customizationOptions').doc(optId), {
              id: optId,
              restaurantId,
              customizationId: custId,
              name: opt.name,
              priceAdjustment: opt.priceAdjustment || 0,
              isAvailable: true,
              sortOrder: opt.sortOrder || 0,
              createdAt: now,
            });
          }
        }
      }
      await batch.commit();
    }

    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

// Manager: Update menu item
router.patch('/items/:id', requireAuth, requireRole('owner', 'manager'), async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const ref = db.collection('menuItems').doc(id);
    const snap = await ref.get();
    if (!snap.exists || snap.data()!.restaurantId !== req.user!.restaurantId) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Item not found' } });
    }
    await ref.update({ ...req.body, updatedAt: new Date().toISOString() });
    res.json({ id, ...req.body });
  } catch (err) {
    next(err);
  }
});

// Manager: Delete menu item (soft)
router.delete('/items/:id', requireAuth, requireRole('owner', 'manager'), async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    
    // Verify ownership
    const snap = await db.collection('menuItems').doc(id).get();
    if (!snap.exists || snap.data()!.restaurantId !== req.user!.restaurantId) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Item not found' } });
    }
    
    await db.collection('menuItems').doc(id).update({ isAvailable: false });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export { router as menuRouter };
