import { Router } from 'express';
import Stripe from 'stripe';
import { db } from '../config/firebase';
import { requireAuth, AuthRequest } from '../middleware/auth';

const router = Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_dummy', { apiVersion: '2024-04-10' as any });

// Create payment intent
router.post('/intent', async (req, res, next) => {
  try {
    const { orderId, amount, currency } = req.body;

    const orderSnap = await db.collection('orders').doc(orderId).get();
    if (!orderSnap.exists) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Order not found' } });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: currency || 'usd',
      metadata: { orderId },
    });

    // Use the Stripe payment intent ID as the Firestore document ID for easy lookup
    await db.collection('payments').doc(paymentIntent.id).set({
      id: paymentIntent.id,
      orderId,
      stripePaymentIntentId: paymentIntent.id,
      amount,
      currency: currency || 'usd',
      status: 'pending',
      createdAt: new Date().toISOString(),
    });

    res.json({ clientSecret: paymentIntent.client_secret });
  } catch (err) {
    next(err);
  }
});

// Confirm cash payment
router.post('/confirm-cash', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const { orderId } = req.body;
    await db.collection('orders').doc(orderId).update({
      paymentStatus: 'pending',
      status: 'confirmed',
      updatedAt: new Date().toISOString(),
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// Stripe webhook — body is already raw from index.ts middleware
router.post('/webhook', async (req, res, next) => {
  try {
    const sig = req.headers['stripe-signature'] as string;
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET || '';
    
    let event: Stripe.Event;
    try {
      // req.body is a Buffer here because of the raw middleware mounted in index.ts
      event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
    } catch (err: any) {
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === 'payment_intent.succeeded') {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      const orderId = paymentIntent.metadata.orderId;

      const orderRef = db.collection('orders').doc(orderId);
      const orderSnap = await orderRef.get();
      if (orderSnap.exists && orderSnap.data()!.paymentStatus !== 'paid') {
        await orderRef.update({
          paymentStatus: 'paid',
          status: 'confirmed',
          updatedAt: new Date().toISOString(),
        });

        // Now the document ID matches the payment intent ID
        await db.collection('payments').doc(paymentIntent.id).update({
          status: 'succeeded',
        });
      }
    }

    res.json({ received: true });
  } catch (err) {
    next(err);
  }
});

export { router as paymentRouter };
