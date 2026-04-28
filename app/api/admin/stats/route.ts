import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { COLLECTIONS } from '@/lib/firebase/collections';
import { getSession } from '@/lib/auth';

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch everything in parallel
    const [usersSnap, requestsSnap, invoicesSnap, servicesSnap] = await Promise.all([
      adminDb.collection(COLLECTIONS.USERS).get(),
      adminDb.collection(COLLECTIONS.REQUESTS).get(),
      adminDb.collection(COLLECTIONS.INVOICES).get(),
      adminDb.collection(COLLECTIONS.SERVICES).get(),
    ]);

    // Clients
    const users = usersSnap.docs.map((doc) => doc.data());
    const totalClients = users.filter((u) => u.role === 'client').length;
    const activeClients = users.filter((u) => u.role === 'client' && u.status === 'active').length;

    // Open requests (not completed or cancelled)
    const requests = requestsSnap.docs.map((doc) => doc.data());
    const openRequests = requests.filter(
      (r) => r.status !== 'completed' && r.status !== 'cancelled'
    ).length;

    // Unpaid invoices
    const invoices = invoicesSnap.docs.map((doc) => doc.data());
    const unpaidInvoices = invoices.filter(
      (i) => i.status === 'unpaid' || i.status === 'overdue'
    ).length;

    // MRR — sum of all active services monthly cost
    const services = servicesSnap.docs.map((doc) => doc.data());
    const mrr = services
      .filter((s) => s.status === 'active')
      .reduce((sum, s) => sum + (s.monthlyCost || 0), 0);

    return NextResponse.json({
      totalClients,
      activeClients,
      openRequests,
      unpaidInvoices,
      mrr,
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}