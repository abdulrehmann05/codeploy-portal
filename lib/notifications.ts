import { adminDb } from '@/lib/firebase/admin';
import { COLLECTIONS } from '@/lib/firebase/collections';

export type NotificationType =
  | 'new_invoice'
  | 'request_status'
  | 'new_message'
  | 'new_request'
  | 'payment_submitted';

export async function createNotification({
  userId,
  type,
  title,
  body,
  link,
}: {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  link?: string;
}) {
  try {
    const now = new Date().toISOString();
    await adminDb.collection(COLLECTIONS.NOTIFICATIONS).add({
      userId,
      type,
      title,
      body,
      link: link || null,
      read: false,
      createdAt: now,
    });
  } catch (error) {
    // Never let notification failure break the main flow
    console.error('createNotification error:', error);
  }
}