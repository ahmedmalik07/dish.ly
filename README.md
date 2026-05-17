# dishly

QR-Based Contactless Restaurant Ordering System

## Overview

dishly is a complete end-to-end platform for restaurants to offer QR-code-based contactless ordering. It includes:

- **Customer PWA** — Scan QR, browse menu, customize orders, pay, track status
- **Kitchen Display System (KDS)** — Real-time order dashboard for kitchen staff
- **Manager Dashboard** — Menu management, QR generation, analytics, staff management
- **React Native Mobile App** — Customer ordering and manager tools on iOS/Android

## Architecture

- **Backend**: Node.js + Express + TypeScript + Socket.io
- **Database**: Firebase Firestore (free tier)
- **Auth**: Firebase Auth + Custom JWT for staff
- **Real-time**: Socket.io (WebSocket with polling fallback)
- **Payments**: Stripe (test mode ready)
- **QR Codes**: Server-generated SVG/PNG QR codes

## Project Structure

```
dishly/
├── apps/
│   ├── web/          # React + Vite + Tailwind (Customer, Kitchen, Admin)
│   ├── mobile/       # React Native + Expo (Customer + Manager)
│   └── server/       # Express + Firebase Admin SDK
├── packages/
│   └── shared/       # Shared TypeScript types
```

## Quick Start

### Prerequisites

- Node.js 20+
- Firebase project (free tier)
- Stripe account (for payments)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

```bash
cp apps/server/.env.example apps/server/.env
cp apps/web/.env.example apps/web/.env
```

Fill in your Firebase and Stripe credentials.

### 3. Run Development Servers

```bash
npm run dev
```

This starts:
- Backend API on `http://localhost:3000`
- Web app on `http://localhost:5173`

### 4. Run Mobile App

```bash
cd apps/mobile
npx expo start
```

## Key Features

### Restaurant Onboarding
- Sign up at `/admin/register`
- Automatically creates restaurant, default menu categories, and 12 tables with QR codes
- Ready to accept orders immediately

### QR Code Generation
- Generate QR codes for unlimited tables
- Bulk generate table ranges (e.g., Tables 1-50)
- Download as PNG/SVG for printing
- Regenerate tokens to invalidate old QR codes

### Customer Experience
- Scan QR → instant menu access
- Browse categories, filter dietary options
- Customize items with add-ons
- Cart with tipping
- Card (Stripe) or cash payment
- Real-time order status tracking

### Kitchen Display System
- Kanban board: New → Accepted → Preparing → Ready → Served
- Sound notifications for new orders
- Auto-refresh and reconnect handling
- PIN-based quick login for kitchen staff

### Manager Dashboard
- Revenue analytics (today/week/month)
- Top items and hourly breakdown
- Menu CRUD with customizations builder
- Table & QR management
- Staff management with roles (owner/manager/chef/staff)
- Restaurant settings and feature toggles

## Firebase Free Tier Limits

- **Auth**: 50,000 daily active users
- **Firestore**: 50K reads/day, 20K writes/day, 1GB storage
- **Storage**: 5GB total, 1GB/day download
- **Cloud Functions**: 125K invocations/month (optional)

This architecture is designed to stay within Firebase Spark (free) tier for small to medium restaurants.

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | /api/auth/restaurant/register | Restaurant onboarding |
| POST | /api/auth/staff/login | Staff login |
| GET | /api/r/:slug | Public restaurant info |
| GET | /api/r/:slug/menu | Full menu |
| GET | /api/t/:token | Validate table QR |
| POST | /api/orders | Create order |
| GET | /api/orders/:id | Get order |
| GET | /api/kitchen/orders | Active orders |
| PATCH | /api/kitchen/orders/:id/status | Update status |
| GET | /api/manager/analytics/dashboard | Analytics |
| GET | /api/t/:id/qr | Get QR code |
| POST | /api/t/bulk | Bulk create tables |

## License

MIT
