import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { COLLECTIONS } from '@/lib/firebase/collections';
import { getSession } from '@/lib/auth';
import { createAuditLog } from '@/lib/auditLog';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    const clientDoc = await adminDb.collection(COLLECTIONS.USERS).doc(id).get();
    if (!clientDoc.exists) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 });
    }

    const client = { id: clientDoc.id, ...clientDoc.data() };

    const [servicesSnap, requestsSnap, invoicesSnap] = await Promise.all([
      adminDb.collection(COLLECTIONS.SERVICES).where('clientId', '==', id).get(),
      adminDb.collection(COLLECTIONS.REQUESTS).where('clientId', '==', id).get(),
      adminDb.collection(COLLECTIONS.INVOICES).where('clientId', '==', id).get(),
    ]);

    const services = servicesSnap.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const requests = requestsSnap.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const invoices = invoicesSnap.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return NextResponse.json({ client, services, requests, invoices });
  } catch (error) {
    console.error('Client detail error:', error);
    return NextResponse.json({ error: 'Failed to fetch client' }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const updates = await req.json();
    const now = new Date().toISOString();

    // Fetch client name for audit log
    const clientDoc = await adminDb.collection(COLLECTIONS.USERS).doc(id).get();
    const clientData = clientDoc.data();

    await adminDb.collection(COLLECTIONS.USERS).doc(id).update({
      ...updates,
      updatedAt: now,
    });

    // Audit log — only when status is being changed
    if (updates.status && clientData) {
      await createAuditLog({
        action: 'client_status_changed',
        adminId: session.uid,
        adminName: session.name,
        targetId: id,
        targetName: clientData.name,
        details: `Client ${clientData.name} ${updates.status === 'active' ? 'activated' : 'deactivated'}`,
        link: `/admin/clients/${id}`,
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Client update error:', error);
    return NextResponse.json({ error: 'Failed to update client' }, { status: 500 });
  }
}