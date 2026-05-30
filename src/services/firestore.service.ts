// src/services/firestore.service.ts

import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  query,
  where,
  orderBy,
  Timestamp,
} from 'firebase/firestore';
import { db } from '../../firebase.config';
import { Subscription } from '../types';

const SUBS_COLLECTION = 'subscriptions';

/** Add a new subscription for a user */
export const addSubscription = async (
  userId: string,
  data: Omit<Subscription, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<string> => {
  const now = new Date().toISOString();
  const docRef = await addDoc(collection(db, SUBS_COLLECTION), {
    ...data,
    userId,
    createdAt: now,
    updatedAt: now,
  });
  return docRef.id;
};

/** Update an existing subscription */
export const updateSubscription = async (
  id: string,
  data: Partial<Omit<Subscription, 'id' | 'userId' | 'createdAt'>>
): Promise<void> => {
  await updateDoc(doc(db, SUBS_COLLECTION, id), {
    ...data,
    updatedAt: new Date().toISOString(),
  });
};

/** Delete a subscription permanently */
export const deleteSubscription = async (id: string): Promise<void> => {
  await deleteDoc(doc(db, SUBS_COLLECTION, id));
};

/** Mark a subscription as cancelled */
export const cancelSubscription = async (id: string): Promise<void> => {
  await updateDoc(doc(db, SUBS_COLLECTION, id), {
    status: 'Cancelled',
    updatedAt: new Date().toISOString(),
  });
};

/** Fetch all subscriptions for a user */
export const getUserSubscriptions = async (userId: string): Promise<Subscription[]> => {
  const q = query(
    collection(db, SUBS_COLLECTION),
    where('userId', '==', userId)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs
    .map(d => ({ id: d.id, ...d.data() } as Subscription))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
};

/** Fetch a single subscription by ID */
export const getSubscriptionById = async (id: string): Promise<Subscription | null> => {
  const docSnap = await getDoc(doc(db, SUBS_COLLECTION, id));
  if (!docSnap.exists()) return null;
  return { id: docSnap.id, ...docSnap.data() } as Subscription;
};

/** Count active subscriptions for a user (used for free plan limit check) */
export const getActiveSubscriptionCount = async (userId: string): Promise<number> => {
  const q = query(
    collection(db, SUBS_COLLECTION),
    where('userId', '==', userId),
    where('status', '==', 'Active')
  );
  const snapshot = await getDocs(q);
  return snapshot.size;
};
