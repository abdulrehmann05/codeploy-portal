import { NextRequest, NextResponse } from 'next/server';
import { adminDb, adminStorage } from '@/lib/firebase/admin';
import { COLLECTIONS } from '@/lib/firebase/collections';
import { getSession } from '@/lib/auth';
import { createNotification } from '@/lib/notifications';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'client') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    // Verify invoice belongs to this client
    const invoiceDoc = await adminDb.collection(COLLECTIONS.INVOICES).doc(id).get();
    if (!invoiceDoc.exists) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    const invoice = invoiceDoc.data();
    if (invoice?.clientId !== session.uid) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    if (invoice?.status === 'paid') {
      return NextResponse.json({ error: 'Invoice is already paid' }, { status: 400 });
    }

    // Parse form data
    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ error: 'File must be an image' }, { status: 400 });
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: 'File size must be less than 10MB' }, { status: 400 });
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Upload to Firebase Storage
    const bucket = adminStorage.bucket();
    const fileName = `payment-screenshots/${id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const fileRef = bucket.file(fileName);

    await fileRef.save(buffer, {
      metadata: { contentType: file.type },
    });

    await fileRef.makePublic();
    const screenshotUrl = `https://storage.googleapis.com/${bucket.name}/${fileName}`;

    const now = new Date().toISOString();

    // Update invoice — save screenshot and flag for admin review
    await adminDb.collection(COLLECTIONS.INVOICES).doc(id).update({
      paymentScreenshotUrl: screenshotUrl,
      paymentSubmittedAt: now,
      paymentSubmittedBy: session.uid,
      paymentPending: true,
      updatedAt: now,
    });

    // Notify all admins that a payment screenshot was submitted
    const adminsSnapshot = await adminDb
      .collection(COLLECTIONS.USERS)
      .where('role', '==', 'admin')
      .get();

    const formattedAmount = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(invoice?.amount || 0);

    for (const adminDoc of adminsSnapshot.docs) {
      await createNotification({
        userId: adminDoc.id,
        type: 'payment_submitted',
        title: `Payment submitted by ${session.name}`,
        body: `${invoice?.title} — ${formattedAmount} · Review screenshot`,
        link: `/admin/invoices`,
      });
    }

    return NextResponse.json({
      success: true,
      screenshotUrl,
      message: 'Payment screenshot submitted successfully',
    });

  } catch (error) {
    console.error('Payment submission error:', error);
    return NextResponse.json({ error: 'Failed to submit payment' }, { status: 500 });
  }
}