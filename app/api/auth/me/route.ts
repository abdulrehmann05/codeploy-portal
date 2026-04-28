import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { adminDb, adminAuth } from '@/lib/firebase/admin';
import { COLLECTIONS } from '@/lib/firebase/collections';

// GET /api/auth/me
// Returns the current user's profile.
// For clients: also returns personal stats (services, requests, invoices, messages, nextBillingDate).
// For admins: returns profile only.
export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userDoc = await adminDb.collection(COLLECTIONS.USERS).doc(session.uid).get();
    const userData = userDoc.exists ? userDoc.data() : {};

    const user = {
      id: session.uid,
      email: session.email,
      name: session.name,
      role: session.role,
      ...userData,
    };

    // Admins just get their profile
    if (session.role === 'admin') {
      return NextResponse.json({ user });
    }

    // Clients get their profile + personal stats
    const [servicesSnap, requestsSnap, invoicesSnap, threadsSnap] = await Promise.all([
      adminDb
        .collection(COLLECTIONS.SERVICES)
        .where('clientId', '==', session.uid)
        .where('status', '==', 'active')
        .get(),
      adminDb
        .collection(COLLECTIONS.REQUESTS)
        .where('clientId', '==', session.uid)
        .get(),
      adminDb
        .collection(COLLECTIONS.INVOICES)
        .where('clientId', '==', session.uid)
        .get(),
      adminDb
        .collection(COLLECTIONS.THREADS)
        .where('clientId', '==', session.uid)
        .limit(1)
        .get(),
    ]);

    const activeServices = servicesSnap.size;

    const openRequests = requestsSnap.docs.filter((doc) => {
      const status = doc.data().status;
      return status !== 'completed' && status !== 'cancelled';
    }).length;

    // Total requests ever submitted (for Getting Started step)
    const totalRequests = requestsSnap.size;

    const invoices = invoicesSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() as any }));

    const pendingInvoices = invoices.filter(
      (inv) => inv.status === 'unpaid' || inv.status === 'overdue'
    ).length;

    // Whether client has at least one paid invoice (for Getting Started step)
    const hasPaidInvoice = invoices.some((inv) => inv.status === 'paid');

    // Next billing date — earliest due date among unpaid/overdue invoices
    const unpaidInvoices = invoices.filter(
      (inv) => inv.status === 'unpaid' || inv.status === 'overdue'
    );
    let nextBillingDate: string | null = null;
    let nextBillingInvoiceId: string | null = null;
    if (unpaidInvoices.length > 0) {
      const sorted = unpaidInvoices.sort(
        (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
      );
      nextBillingDate = sorted[0].dueDate;
      nextBillingInvoiceId = sorted[0].id;
    }

    let unreadMessages = 0;
    if (!threadsSnap.empty) {
      const threadData = threadsSnap.docs[0].data();
      unreadMessages = threadData.unreadByClient ? 1 : 0;
    }

    return NextResponse.json({
      user,
      stats: {
        activeServices,
        openRequests,
        totalRequests,
        pendingInvoices,
        hasPaidInvoice,
        unreadMessages,
        nextBillingDate,
        nextBillingInvoiceId,
      },
    });
  } catch (error) {
    console.error('Auth me error:', error);
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}

// PATCH /api/auth/me
// Updates profile (name, company, phone) and optionally changes password.
export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, company, phone, currentPassword, newPassword } = await req.json();

    const now = new Date().toISOString();
    const updates: Record<string, string> = { updatedAt: now };

    if (name?.trim()) updates.name = name.trim();
    if (company !== undefined) updates.company = company.trim();
    if (phone !== undefined) updates.phone = phone.trim();

    // Update Firestore user document
    await adminDb.collection(COLLECTIONS.USERS).doc(session.uid).update(updates);

    // Update Firebase Auth display name if name changed
    if (name?.trim()) {
      await adminAuth.updateUser(session.uid, { displayName: name.trim() });
    }

    // Handle password change
    if (newPassword) {
      if (!currentPassword) {
        return NextResponse.json(
          { error: 'Current password is required to set a new password' },
          { status: 400 }
        );
      }

      if (newPassword.length < 8) {
        return NextResponse.json(
          { error: 'New password must be at least 8 characters' },
          { status: 400 }
        );
      }

      // Verify current password via Firebase REST API
      const firebaseApiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
      const verifyRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${firebaseApiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: session.email,
            password: currentPassword,
            returnSecureToken: true,
          }),
        }
      );

      if (!verifyRes.ok) {
        return NextResponse.json(
          { error: 'Current password is incorrect' },
          { status: 400 }
        );
      }

      // Update password in Firebase Auth
      await adminAuth.updateUser(session.uid, { password: newPassword });
    }

    // Return updated user
    const updatedDoc = await adminDb.collection(COLLECTIONS.USERS).doc(session.uid).get();
    const updatedUser = { id: updatedDoc.id, ...updatedDoc.data() };

    return NextResponse.json({ success: true, user: updatedUser });
  } catch (error) {
    console.error('Profile update error:', error);
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
  }
}