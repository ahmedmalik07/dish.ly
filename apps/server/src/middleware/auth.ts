import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../config/firebase';

export interface AuthRequest extends Request {
  user?: {
    uid: string;
    email: string;
    restaurantId: string;
    role: string;
  };
}

const JWT_SECRET = process.env.JWT_SECRET || 'dishly-dev-secret-min-32-chars-long';

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Missing token' } });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    // Map JWT 'sub' claim to 'uid' for consistency
    req.user = {
      uid: decoded.sub,
      email: decoded.email || '',
      restaurantId: decoded.restaurantId,
      role: decoded.role,
    };
    next();
  } catch (err) {
    return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid token' } });
  }
}

export function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Insufficient permissions' } });
    }
    next();
  };
}

export async function verifyFirebaseToken(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Missing token' } });
  }

  const token = authHeader.split(' ')[1];
  try {
    const { auth } = await import('../config/firebase');
    const decoded = await auth.verifyIdToken(token);
    
    // Look up staff record
    const staffSnap = await db.collection('staff').where('firebaseUid', '==', decoded.uid).limit(1).get();
    let staffData: any = null;
    let restaurantId = '';
    let role = 'customer';
    
    if (!staffSnap.empty) {
      staffData = staffSnap.docs[0].data();
      restaurantId = staffData.restaurantId;
      role = staffData.role;
    }

    req.user = {
      uid: decoded.uid,
      email: decoded.email || '',
      restaurantId,
      role,
    };
    next();
  } catch (err) {
    return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid Firebase token' } });
  }
}
