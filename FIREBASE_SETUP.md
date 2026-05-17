# Firebase Setup Guide for dishly

## 1. Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project" and name it `dishly-yourname`
3. Disable Google Analytics (optional) and create the project

## 2. Get Service Account Credentials

1. In Firebase Console, go to Project Settings (gear icon)
2. Go to the **Service accounts** tab
3. Click **Generate new private key**
4. Save the JSON file securely

## 3. Configure Environment Variables

In `apps/server/.env`:

```env
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
FIREBASE_SERVICE_ACCOUNT={"type":"service_account",...}  # Paste entire JSON content on one line
```

Or set it as an environment variable in your deployment platform.

## 4. Enable Firebase Auth (Optional - for customer accounts)

1. Go to **Authentication** in Firebase Console
2. Click **Get started**
3. Enable **Email/Password** and **Anonymous** sign-in methods
4. Free tier: 50,000 daily active users

## 5. Firestore Database Rules

Go to **Firestore Database** → **Rules** and set:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /restaurants/{restaurantId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    match /menuItems/{itemId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    match /orders/{orderId} {
      allow read: if request.auth != null || resource.data.sessionId == request.query.sessionId;
      allow create: if true;
      allow update: if request.auth != null;
    }
  }
}
```

## 6. Firebase Storage Rules

Go to **Storage** → **Rules**:

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /restaurants/{restaurantId}/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

## 7. Free Tier Limits

| Service | Free Tier Limit |
|---------|----------------|
| Firebase Auth | 50,000 daily active users |
| Firestore | 50K reads/day, 20K writes/day, 1GB storage |
| Storage | 5GB total, 1GB/day download |
| Cloud Functions | 125K invocations/month |
| Hosting | 1GB storage, 10GB/month transfer |

For a typical restaurant with ~200 orders/day, you'll stay well within free tier limits.

## 8. Deployment

### Option A: Self-hosted (Render/Railway/Heroku free tier)
- Deploy the Express server
- Set environment variables
- The server uses Firebase Admin SDK to connect to Firestore

### Option B: Firebase Functions
- Convert Express routes to Firebase Cloud Functions
- Deploy with `firebase deploy`
- Free tier: 125K invocations/month

## 9. Stripe Setup (for payments)

1. Create a Stripe account at [stripe.com](https://stripe.com)
2. Get your test keys from the Dashboard
3. Add to `apps/server/.env`:

```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
```

4. For webhooks in development, use Stripe CLI:
```bash
stripe listen --forward-to localhost:3000/api/payment/webhook
```

## 10. Running Locally

```bash
# Terminal 1 - Backend
export FIREBASE_SERVICE_ACCOUNT=$(cat service-account.json | tr -d '\n')
cd apps/server
npx tsx src/index.ts

# Terminal 2 - Web App
cd apps/web
npx vite

# Terminal 3 - Mobile (optional)
cd apps/mobile
npx expo start
```

## Support

For issues or questions, check the README.md or open an issue.
