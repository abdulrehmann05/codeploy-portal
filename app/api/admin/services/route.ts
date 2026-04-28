import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { COLLECTIONS } from '@/lib/firebase/collections';
import { getSession } from '@/lib/auth';

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const snapshot = await adminDb.collection(COLLECTIONS.SERVICES).get();

    const services = snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return NextResponse.json({ services });
  } catch (error) {
    console.error('Admin services fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch services' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { clientId, name, category, description, deliverables, monthlyCost, startDate, nextBillingDate } = await req.json();

    if (!clientId || !name || !category || !monthlyCost) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Get client info
    const clientDoc = await adminDb.collection(COLLECTIONS.USERS).doc(clientId).get();
    if (!clientDoc.exists) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 });
    }
    const clientData = clientDoc.data() as { name: string; email: string };

    const now = new Date().toISOString();
    const serviceData = {
      clientId,
      clientName: clientData.name,
      name,
      category,
      status: 'active',
      description: description || '',
      deliverables: deliverables || [],
      monthlyCost: parseFloat(monthlyCost),
      startDate: startDate || now,
      nextBillingDate: nextBillingDate || now,
      createdAt: now,
      updatedAt: now,
      createdBy: session.uid,
    };

    const docRef = await adminDb.collection(COLLECTIONS.SERVICES).add(serviceData);

    return NextResponse.json({
      success: true,
      service: { id: docRef.id, ...serviceData },
    });
  } catch (error) {
    console.error('Service create error:', error);
    return NextResponse.json({ error: 'Failed to create service' }, { status: 500 });
  }
}