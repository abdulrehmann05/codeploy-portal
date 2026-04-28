import { adminDb } from '@/lib/firebase/admin';
import { COLLECTIONS } from '@/lib/firebase/collections';

export type AuditAction =
  | 'invoice_created'
  | 'invoice_status_changed'
  | 'request_status_changed'
  | 'client_invited'
  | 'client_status_changed'
  | 'service_created'
  | 'service_status_changed'
  | 'payment_reviewed';

export async function createAuditLog({
  action,
  adminId,
  adminName,
  targetId,
  targetName,
  details,
  link,
}: {
  action: AuditAction;
  adminId: string;
  adminName: string;
  targetId?: string;
  targetName?: string;
  details: string;
  link?: string;
}) {
  try {
    await adminDb.collection(COLLECTIONS.AUDIT_LOGS).add({
      action,
      adminId,
      adminName,
      targetId: targetId || null,
      targetName: targetName || null,
      details,
      link: link || null,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    // Never let audit log failure break the main flow
    console.error('createAuditLog error:', error);
  }
}