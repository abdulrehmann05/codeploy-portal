import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { COLLECTIONS } from '@/lib/firebase/collections';
import { sendOverdueReminderEmail } from '@/lib/email';

// This route is called daily by Vercel Cron
// It checks all unpaid/overdue invoices and sends reminder emails
// at 3, 7, and 14 days overdue

const REMINDER_DAYS = [3, 7, 14];

export async function GET(req: NextRequest) {
  // Verify the request is from Vercel Cron
  const authHeader = req.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const now = new Date();
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    // Fetch all unpaid and overdue invoices
    const snapshot = await adminDb
      .collection(COLLECTIONS.INVOICES)
      .where('status', 'in', ['unpaid', 'overdue'])
      .get();

    const invoices = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() as any }));

    let remindersSent = 0;
    let errorsCount = 0;

    for (const invoice of invoices) {
      try {
        const dueDate = new Date(invoice.dueDate);

        // Skip if not yet due
        if (dueDate >= now) continue;

        const daysOverdue = Math.floor(
          (now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)
        );

        // Only send on specific days overdue
        if (!REMINDER_DAYS.includes(daysOverdue)) continue;

        // Skip if payment screenshot already submitted
        if (invoice.paymentScreenshotUrl) continue;

        // Get client email
        const clientDoc = await adminDb
          .collection(COLLECTIONS.USERS)
          .doc(invoice.clientId)
          .get();

        if (!clientDoc.exists) continue;
        const clientData = clientDoc.data()!;

        // Mark invoice as overdue in Firestore if not already
        if (invoice.status !== 'overdue') {
          await adminDb.collection(COLLECTIONS.INVOICES).doc(invoice.id).update({
            status: 'overdue',
            updatedAt: now.toISOString(),
          });
        }

        const formattedAmount = new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD',
        }).format(invoice.amount);

        const formattedDueDate = new Date(invoice.dueDate).toLocaleDateString('en-US', {
          month: 'long', day: 'numeric', year: 'numeric',
        });

        await sendOverdueReminderEmail({
          to: clientData.email,
          clientName: clientData.name || 'there',
          invoiceNumber: invoice.invoiceNumber,
          amount: formattedAmount,
          dueDate: formattedDueDate,
          invoiceUrl: `${baseUrl}/billing/${invoice.id}`,
          daysOverdue,
        });

        remindersSent++;

        console.log(
          `Overdue reminder sent to ${clientData.email} for invoice ${invoice.invoiceNumber} (${daysOverdue} days overdue)`
        );
      } catch (invoiceError) {
        console.error(`Error processing invoice ${invoice.id}:`, invoiceError);
        errorsCount++;
      }
    }

    return NextResponse.json({
      success: true,
      remindersSent,
      errorsCount,
      checkedAt: now.toISOString(),
    });

  } catch (error) {
    console.error('Overdue reminders cron error:', error);
    return NextResponse.json({ error: 'Cron job failed' }, { status: 500 });
  }
}