import { db } from './config/firebase';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';

export async function seed() {
  const now = new Date().toISOString();
  const restaurantId = uuidv4();
  const ownerId = uuidv4();

  // Restaurant
  await db.collection('restaurants').doc(restaurantId).set({
    id: restaurantId,
    slug: 'demo-diner',
    name: 'Demo Diner',
    description: 'The best burgers in town',
    primaryColor: '#ff6b35',
    currency: 'USD',
    taxRate: 0.0825,
    serviceChargeRate: 0,
    timezone: 'America/New_York',
    address: '123 Main St',
    phone: '+1-555-0123',
    isActive: true,
    ownerId,
    settings: {
      features: { callWaiter: true, preOrdering: false, reservations: false, splitBill: false },
    },
    createdAt: now,
    updatedAt: now,
  });

  // Owner
  const passwordHash = await bcrypt.hash('password123', 12);
  await db.collection('staff').doc(ownerId).set({
    id: ownerId,
    restaurantId,
    email: 'owner@demodiner.com',
    passwordHash,
    firstName: 'Demo',
    lastName: 'Owner',
    role: 'owner',
    isActive: true,
    createdAt: now,
  });

  // Categories
  const categories = [
    { id: uuidv4(), name: 'Starters', sortOrder: 1 },
    { id: uuidv4(), name: 'Burgers', sortOrder: 2 },
    { id: uuidv4(), name: 'Sides', sortOrder: 3 },
    { id: uuidv4(), name: 'Drinks', sortOrder: 4 },
    { id: uuidv4(), name: 'Desserts', sortOrder: 5 },
  ];

  for (const cat of categories) {
    await db.collection('menuCategories').doc(cat.id).set({
      ...cat,
      restaurantId,
      description: '',
      isActive: true,
      createdAt: now,
    });
  }

  // Menu Items
  const items = [
    {
      id: uuidv4(),
      categoryId: categories[0].id,
      name: 'Truffle Fries',
      description: 'Crispy fries with truffle oil and parmesan',
      price: 8.99,
      allergens: [],
      dietaryTags: ['vegetarian'],
      preparationTime: 8,
    },
    {
      id: uuidv4(),
      categoryId: categories[0].id,
      name: 'Wings',
      description: 'Buffalo wings with blue cheese dip',
      price: 12.99,
      allergens: ['dairy'],
      dietaryTags: [],
      preparationTime: 12,
    },
    {
      id: uuidv4(),
      categoryId: categories[1].id,
      name: 'Classic Cheeseburger',
      description: 'Angus beef, cheddar, lettuce, tomato',
      price: 14.99,
      allergens: ['gluten', 'dairy'],
      dietaryTags: [],
      preparationTime: 12,
    },
    {
      id: uuidv4(),
      categoryId: categories[1].id,
      name: 'Beyond Burger',
      description: 'Plant-based patty with vegan cheese',
      price: 16.99,
      allergens: ['gluten'],
      dietaryTags: ['vegan'],
      preparationTime: 10,
    },
    {
      id: uuidv4(),
      categoryId: categories[2].id,
      name: 'Onion Rings',
      description: 'Beer-battered onion rings',
      price: 6.99,
      allergens: ['gluten'],
      dietaryTags: ['vegetarian'],
      preparationTime: 8,
    },
    {
      id: uuidv4(),
      categoryId: categories[3].id,
      name: 'Craft Soda',
      description: 'House-made cola',
      price: 3.99,
      allergens: [],
      dietaryTags: ['vegan'],
      preparationTime: 1,
    },
    {
      id: uuidv4(),
      categoryId: categories[4].id,
      name: 'Brownie Sundae',
      description: 'Warm brownie with vanilla ice cream',
      price: 9.99,
      allergens: ['gluten', 'dairy', 'eggs'],
      dietaryTags: ['vegetarian'],
      preparationTime: 5,
    },
  ];

  for (const item of items) {
    await db.collection('menuItems').doc(item.id).set({
      ...item,
      restaurantId,
      imageUrl: '',
      isAvailable: true,
      isFeatured: false,
      sortOrder: 0,
      createdAt: now,
    });
  }

  // Customizations for Classic Cheeseburger
  const cheeseburger = items.find((i) => i.name === 'Classic Cheeseburger')!;
  const sizeCustId = uuidv4();
  await db.collection('customizations').doc(sizeCustId).set({
    id: sizeCustId,
    restaurantId,
    menuItemId: cheeseburger.id,
    name: 'Patty Style',
    type: 'single',
    isRequired: true,
    sortOrder: 0,
    createdAt: now,
  });
  await db.collection('customizationOptions').doc(uuidv4()).set({
    id: uuidv4(),
    restaurantId,
    customizationId: sizeCustId,
    name: 'Regular',
    priceAdjustment: 0,
    isAvailable: true,
    sortOrder: 0,
    createdAt: now,
  });
  await db.collection('customizationOptions').doc(uuidv4()).set({
    id: uuidv4(),
    restaurantId,
    customizationId: sizeCustId,
    name: 'Double',
    priceAdjustment: 5.00,
    isAvailable: true,
    sortOrder: 1,
    createdAt: now,
  });

  // Tables
  for (let i = 1; i <= 12; i++) {
    const tableId = uuidv4();
    const qrToken = Buffer.from(uuidv4() + uuidv4()).toString('base64url').slice(0, 43);
    await db.collection('tables').doc(tableId).set({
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

  console.log('Seed complete!');
  console.log('Restaurant: demo-diner');
  console.log('Login: owner@demodiner.com / password123');
}

