import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { COLLECTIONS } from '@/lib/firebase/collections';
import { getSession } from '@/lib/auth';
import { sendInvoiceEmail } from '@/lib/email';
import { createNotification } from '@/lib/notifications';
import { createAuditLog } from '@/lib/auditLog';

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const snapshot = await adminDb.collection(COLLECTIONS.INVOICES).get();

    const invoices = snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return NextResponse.json({ invoices });
  } catch (error) {
    console.error('Admin invoices fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch invoices' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { clientId, title, dueDate, notes, lineItems, amount } = await req.json();

    if (!clientId || !title || !dueDate || !lineItems || !amount) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const clientDoc = await adminDb.collection(COLLECTIONS.USERS).doc(clientId).get();
    if (!clientDoc.exists) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 });
    }
    const clientData = clientDoc.data() as { name: string; email: string };

    const count = (await adminDb.collection(COLLECTIONS.INVOICES).count().get()).data().count;
    const invoiceNumber = `INV-${String(count + 1).padStart(4, '0')}`;

    const now = new Date().toISOString();
    const invoiceData = {
      invoiceNumber,
      clientId,
      clientName: clientData.name,
      clientEmail: clientData.email,
      title,
      dueDate,
      notes: notes || '',
      lineItems,
      amount,
      status: 'unpaid',
      createdAt: now,
      updatedAt: now,
      createdBy: session.uid,
    };

    const docRef = await adminDb.collection(COLLECTIONS.INVOICES).add(invoiceData);

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const invoiceUrl = `${baseUrl}/billing/${docRef.id}`;
    const formattedAmount = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    const formattedDueDate = new Date(dueDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

    // Send invoice email
    try {
      await sendInvoiceEmail({
        to: clientData.email,
        clientName: clientData.name,
        invoiceNumber,
        title,
        amount: formattedAmount,
        dueDate: formattedDueDate,
        invoiceUrl,
      });
    } catch (emailError) {
      console.error('Invoice email send error:', emailError);
    }

    // Notify client
    await createNotification({
      userId: clientId,
      type: 'new_invoice',
      title: `New invoice: ${formattedAmount}`,
      body: `${title} — due ${formattedDueDate}`,
      link: `/billing/${docRef.id}`,
    });

    // Audit log
    await createAuditLog({
      action: 'invoice_created',
      adminId: session.uid,
      adminName: session.name,
      targetId: docRef.id,
      targetName: clientData.name,
      details: `Created invoice ${invoiceNumber} for ${clientData.name} — ${formattedAmount}`,
      link: `/billing/${docRef.id}`,
    });

    return NextResponse.json({
      success: true,
      invoice: { id: docRef.id, ...invoiceData },
    });
  } catch (error) {
    console.error('Invoice create error:', error);
    return NextResponse.json({ error: 'Failed to create invoice' }, { status: 500 });
  }
}