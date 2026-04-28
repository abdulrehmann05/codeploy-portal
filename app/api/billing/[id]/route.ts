import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { COLLECTIONS } from '@/lib/firebase/collections';
import { getSession } from '@/lib/auth';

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
    const doc = await adminDb.collection(COLLECTIONS.INVOICES).doc(id).get();

    if (!doc.exists) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    const invoice = { id: doc.id, ...doc.data() };

    // Clients can only see their own invoices
    if (session.role !== 'admin' && (invoice as any).clientId !== session.uid) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json({ invoice });
  } catch (error) {
    console.error('Invoice fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch invoice' }, { status: 500 });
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
    const { status } = await req.json();

    const validStatuses = ['paid', 'unpaid', 'overdue'];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    await adminDb.collection(COLLECTIONS.INVOICES).doc(id).update({
      status,
      updatedAt: new Date().toISOString(),
      // Note: intentionally NOT clearing paymentPending here so the
      // screenshot remains visible in the Review Payment tab after marking paid
      ...(status === 'paid' ? {
        paidAt: new Date().toISOString(),
      } : {}),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Invoice update error:', error);
    return NextResponse.json({ error: 'Failed to update invoice' }, { status: 500 });
  }
}