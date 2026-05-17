import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';

import { initializeFirebase } from './config/firebase';
import { errorHandler } from './middleware/errorHandler';
import { authRouter } from './routes/auth';
import { restaurantRouter } from './routes/restaurants';
import { menuRouter } from './routes/menu';
import { tableRouter } from './routes/tables';
import { orderRouter } from './routes/orders';
import { kitchenRouter } from './routes/kitchen';
import { managerRouter } from './routes/manager';
import { paymentRouter } from './routes/payments';
import { analyticsRouter } from './routes/analytics';
import { uploadRouter } from './routes/upload';
import { setupWebSocket } from './websocket/socket';

dotenv.config();
initializeFirebase();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || '*',
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    credentials: true
  }
});

app.use(cors());

// Stripe webhook MUST come before express.json() so it gets the raw body
app.use('/api/payment/webhook', express.raw({ type: 'application/json' }));

// Regular JSON parsing for everything else
app.use(express.json());

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Dev seed endpoint (only in development)
if (process.env.NODE_ENV !== 'production') {
  app.post('/api/dev/seed', async (_req, res) => {
    try {
      const { seed } = await import('./seed');
      await seed();
      res.json({ success: true, message: 'Demo data seeded' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });
}

// API routes
app.use('/api/auth', authRouter);
app.use('/api/r', restaurantRouter);
app.use('/api/menu', menuRouter);
app.use('/api/t', tableRouter);
app.use('/api/orders', orderRouter);
app.use('/api/kitchen', kitchenRouter);
app.use('/api/manager', managerRouter);
app.use('/api/payment', paymentRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/upload', uploadRouter);

// Attach io to app for routes to access
app.set('io', io);

// Error handler
app.use(errorHandler);

// WebSocket setup
setupWebSocket(io);

const PORT = process.env.PORT || 3000;
httpServer.listen(PORT, async () => {
  console.log(`dishly server running on port ${PORT}`);
  
  // Auto-seed demo data if no restaurants exist (dev only)
  try {
    const { db: firestoreDb } = await import('./config/firebase');
    const existing = await firestoreDb.collection('restaurants').get();
    if (existing.empty) {
      console.log('No restaurants found, seeding demo data...');
      const { seed } = await import('./seed');
      await seed();
    }
  } catch (err) {
    console.error('Seed check failed:', err);
  }
});
