import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { COLLECTIONS } from '@/lib/firebase/collections';
import { getSession } from '@/lib/auth';
import { createNotification } from '@/lib/notifications';
import { createAuditLog } from '@/lib/auditLog';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const doc = await adminDb.collection(COLLECTIONS.REQUESTS).doc(id).get();

    if (!doc.exists) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }

    const request = { id: doc.id, ...doc.data() };

    if (session.role !== 'admin' && (request as any).clientId !== session.uid) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json({ request });
  } catch (error) {
    console.error('Request fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch request' }, { status: 500 });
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
    const body = await req.json();
    const { status } = body;

    const validStatuses = ['submitted', 'in-review', 'in-progress', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    const requestDoc = await adminDb.collection(COLLECTIONS.REQUESTS).doc(id).get();
    if (!requestDoc.exists) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }
    const requestData = requestDoc.data()!;

    const now = new Date().toISOString();
    await adminDb.collection(COLLECTIONS.REQUESTS).doc(id).update({
      status,
      updatedAt: now,
      ...(status === 'completed' ? { completedAt: now } : {}),
    });

    const STATUS_LABELS: Record<string, string> = {
      'submitted': 'Submitted',
      'in-review': 'In Review',
      'in-progress': 'In Progress',
      'completed': 'Completed',
      'cancelled': 'Cancelled',
    };

    // Notify client
    await createNotification({
      userId: requestData.clientId,
      type: 'request_status',
      title: `Request ${STATUS_LABELS[status] || status}`,
      body: requestData.title,
      link: `/requests/${id}`,
    });

    // Audit log
    await createAuditLog({
      action: 'request_status_changed',
      adminId: session.uid,
      adminName: session.name,
      targetId: id,
      targetName: requestData.clientName,
      details: `Request "${requestData.title}" marked as ${STATUS_LABELS[status]}`,
      link: `/requests/${id}`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Request update error:', error);
    return NextResponse.json({ error: 'Failed to update request' }, { status: 500 });
  }
}