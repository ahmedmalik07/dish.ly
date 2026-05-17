import { Router } from 'express';
import { db } from '../config/firebase';

const router = Router({ mergeParams: true });

// Get public restaurant info by slug
router.get('/:slug', async (req, res, next) => {
  try {
    const { slug } = req.params;
    const snap = await db.collection('restaurants').where('slug', '==', slug).limit(1).get();
    
    if (snap.empty) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Restaurant not found' } });
    }

    const data = snap.docs[0].data();
    res.json({
      id: data.id,
      slug: data.slug,
      name: data.name,
      description: data.description,
      logoUrl: data.logoUrl,
      primaryColor: data.primaryColor,
      currency: data.currency,
      taxRate: data.taxRate,
      address: data.address,
      phone: data.phone,
    });
  } catch (err) {
    next(err);
  }
});

// Get full menu by slug
router.get('/:slug/menu', async (req, res, next) => {
  try {
    const { slug } = req.params;
    const restoSnap = await db.collection('restaurants').where('slug', '==', slug).limit(1).get();
    
    if (restoSnap.empty) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Restaurant not found' } });
    }

    const restaurant = restoSnap.docs[0].data();
    const restaurantId = restoSnap.docs[0].id;

    const [catSnap, itemsSnap, custSnap, optsSnap] = await Promise.all([
      db.collection('menuCategories').where('restaurantId', '==', restaurantId).where('isActive', '==', true).orderBy('sortOrder').get(),
      db.collection('menuItems').where('restaurantId', '==', restaurantId).where('isAvailable', '==', true).orderBy('sortOrder').get(),
      db.collection('customizations').where('restaurantId', '==', restaurantId).get(),
      db.collection('customizationOptions').where('restaurantId', '==', restaurantId).where('isAvailable', '==', true).get(),
    ]);

    const categories = catSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    const items = itemsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    const customizations = custSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    const options = optsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    // Build menu tree
    const menu = categories.map(cat => ({
      id: cat.id,
      name: cat.name,
      sortOrder: cat.sortOrder,
      items: items
        .filter((item: any) => item.categoryId === cat.id)
        .map((item: any) => ({
          id: item.id,
          name: item.name,
          description: item.description,
          price: item.price,
          imageUrl: item.imageUrl,
          allergens: item.allergens || [],
          dietaryTags: item.dietaryTags || [],
          preparationTime: item.preparationTime,
          customizations: customizations
            .filter((c: any) => c.menuItemId === item.id)
            .map((c: any) => ({
              id: c.id,
              name: c.name,
              type: c.type,
              isRequired: c.isRequired,
              options: options
                .filter((o: any) => o.customizationId === c.id)
                .map((o: any) => ({
                  id: o.id,
                  name: o.name,
                  priceAdjustment: o.priceAdjustment,
                })),
            })),
        })),
    }));

    res.json({
      restaurant: {
        id: restaurantId,
        name: restaurant.name,
        primaryColor: restaurant.primaryColor,
        currency: restaurant.currency,
        taxRate: restaurant.taxRate,
      },
      categories: menu,
    });
  } catch (err) {
    next(err);
  }
});

export { router as restaurantRouter };
