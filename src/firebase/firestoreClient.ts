import type { FirebaseApp, FirebaseOptions } from 'firebase/app';
import { getApp, getApps, initializeApp } from 'firebase/app';
import type { Firestore } from 'firebase/firestore';
import { collection, getDocs, getFirestore } from 'firebase/firestore';

let app: FirebaseApp | null = null;
let db: Firestore | null = null;

export function configureFirebase(options: FirebaseOptions): Firestore {
  if (!options || !options.projectId) {
    throw new Error('Firebase configuration must include at least a projectId.');
  }

  if (!app) {
    app = getApps().length ? getApp() : initializeApp(options);
    db = getFirestore(app);
  }

  return db as Firestore;
}

function ensureFirestore(): Firestore {
  if (!db) {
    throw new Error('Firebase has not been configured. Call configureFirebase first.');
  }
  return db;
}

export async function fetchCollectionDocuments<T = Record<string, unknown>>(
  collectionPath: string,
): Promise<Array<T & { id: string }>> {
  if (!collectionPath) {
    throw new Error('collectionPath is required.');
  }

  const firestore = ensureFirestore();
  const snapshot = await getDocs(collection(firestore, collectionPath));

  return snapshot.docs.map((doc) => ({ id: doc.id, ...(doc.data() as T) }));
}
