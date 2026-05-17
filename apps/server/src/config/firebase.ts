import admin from 'firebase-admin';
import { readFileSync } from 'fs';
import { resolve } from 'path';

// In-memory mock for development without Firebase credentials
class MockFirestore {
  private data: Map<string, Map<string, any>> = new Map();
  private idCounter = 0;

  private getCollection(name: string) {
    if (!this.data.has(name)) {
      this.data.set(name, new Map());
    }
    return this.data.get(name)!;
  }

  collection(name: string) {
    const col = this.getCollection(name);
    return {
      doc: (id: string) => this.makeDoc(col, id),
      add: async (data: any) => {
        const id = `mock-${++this.idCounter}`;
        col.set(id, data);
        return { id };
      },
      where: (field: string, op: string, value: any) => this.makeQuery(col, [{ field, op, value }]),
      get: async () => {
        const docs: any[] = [];
        col.forEach((v, k) => {
          docs.push(this.makeDocSnapshot(col, k, v));
        });
        return { docs, empty: docs.length === 0 };
      },
    };
  }

  private makeDoc(col: Map<string, any>, id: string) {
    return {
      get: async () => {
        const val = col.get(id);
        return {
          exists: !!val,
          data: () => val || null,
          id,
          ref: { update: async (d: any) => { col.set(id, { ...col.get(id), ...d }); } },
        };
      },
      set: async (data: any) => { col.set(id, data); },
      update: async (data: any) => { col.set(id, { ...col.get(id), ...data }); },
      delete: async () => { col.delete(id); },
    };
  }

  private makeDocSnapshot(col: Map<string, any>, id: string, data: any) {
    return {
      id,
      data: () => data,
      ref: { update: async (d: any) => { col.set(id, { ...data, ...d }); } },
    };
  }

  private makeQuery(col: Map<string, any>, filters: { field: string; op: string; value: any }[]) {
    const applyFilters = (v: any) => {
      return filters.every((f) => {
        if (f.op === '==') return v[f.field] === f.value;
        if (f.op === 'in') return (f.value as any[]).includes(v[f.field]);
        return true;
      });
    };

    const getDocs = () => {
      const docs: any[] = [];
      col.forEach((v, k) => {
        if (applyFilters(v)) {
          docs.push(this.makeDocSnapshot(col, k, v));
        }
      });
      return docs;
    };

    return {
      where: (field: string, op: string, value: any) =>
        this.makeQuery(col, [...filters, { field, op, value }]),
      orderBy: (_field: string, _dir?: string) => ({
        get: async () => {
          const docs = getDocs();
          return { docs, empty: docs.length === 0 };
        },
        limit: (n: number) => ({
          get: async () => {
            const docs = getDocs().slice(0, n);
            return { docs, empty: docs.length === 0 };
          },
        }),
      }),
      get: async () => {
        const docs = getDocs();
        return { docs, empty: docs.length === 0 };
      },
      limit: (n: number) => ({
        get: async () => {
          const docs = getDocs().slice(0, n);
          return { docs, empty: docs.length === 0 };
        },
      }),
    };
  }

  batch() {
    const ops: (() => void)[] = [];
    return {
      set: (ref: any, data: any) => { ops.push(() => ref.set(data)); },
      update: (ref: any, data: any) => { ops.push(() => ref.update(data)); },
      delete: (ref: any) => { ops.push(() => ref.delete()); },
      commit: async () => { ops.forEach((op) => op()); },
    };
  }
}

class MockAuth {
  async verifyIdToken() { return { uid: 'mock-user', email: 'mock@example.com' }; }
}

class MockStorage {
  bucket() {
    return {
      upload: async () => ({ get: async () => ({ name: 'mock' }) }),
    };
  }
}

let mockFirestore = new MockFirestore();
let mockAuth = new MockAuth();
let mockStorage = new MockStorage();
let useRealFirebase = false;

export function initializeFirebase() {
  if (admin.apps.length > 0) return;

  let serviceAccount: any = undefined;

  // Option 1: Read from file path (recommended)
  if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH) {
    try {
      const filePath = resolve(process.env.FIREBASE_SERVICE_ACCOUNT_PATH);
      serviceAccount = JSON.parse(readFileSync(filePath, 'utf-8'));
    } catch (err: any) {
      console.error('Failed to read Firebase service account file:', err.message);
    }
  }

  // Option 2: Inline JSON string
  if (!serviceAccount && process.env.FIREBASE_SERVICE_ACCOUNT) {
    try {
      serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    } catch {
      console.error('Failed to parse FIREBASE_SERVICE_ACCOUNT env var as JSON');
    }
  }

  if (serviceAccount) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET || `${serviceAccount.project_id}.appspot.com`,
    });
    useRealFirebase = true;
    console.log('Firebase initialized with service account for project:', serviceAccount.project_id);
  } else if (process.env.FIREBASE_PROJECT_ID) {
    try {
      admin.initializeApp({
        projectId: process.env.FIREBASE_PROJECT_ID,
        storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
      });
      useRealFirebase = true;
      console.log('Firebase initialized with project ID');
    } catch {
      console.log('Using mock Firebase for development');
    }
  } else {
    console.log('No Firebase credentials found. Using in-memory mock for development.');
  }
}

export const db = new Proxy({} as any, {
  get(_target, prop) {
    if (useRealFirebase) {
      return (admin.firestore() as any)[prop];
    }
    return (mockFirestore as any)[prop];
  },
});

export const auth = new Proxy({} as any, {
  get(_target, prop) {
    if (useRealFirebase) {
      return (admin.auth() as any)[prop];
    }
    return (mockAuth as any)[prop];
  },
});

export const storage = new Proxy({} as any, {
  get(_target, prop) {
    if (useRealFirebase) {
      return (admin.storage() as any)[prop];
    }
    return (mockStorage as any)[prop];
  },
});
