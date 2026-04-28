import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { COLLECTIONS } from '@/lib/firebase/collections';
import { getSession } from '@/lib/auth';
import { createNotification } from '@/lib/notifications';

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const snapshot = await adminDb
      .collection(COLLECTIONS.REQUESTS)
      .where('clientId', '==', session.uid)
      .get();

    const requests = snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .sort((a: any, b: any) => {
        const dateA = new Date(a.createdAt || 0).getTime();
        const dateB = new Date(b.createdAt || 0).getTime();
        return dateB - dateA;
      });

    return NextResponse.json({ requests });
  } catch (error) {
    console.error('Requests fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch requests' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { title, description, priority, serviceId, serviceName } = body;

    if (!title || !description) {
      return NextResponse.json({ error: 'Title and description are required' }, { status: 400 });
    }

    const now = new Date().toISOString();
    const docRef = adminDb.collection(COLLECTIONS.REQUESTS).doc();

    const request = {
      id: docRef.id,
      clientId: session.uid,
      clientName: session.name,
      title,
      description,
      priority: priority || 'medium',
      serviceId: serviceId || null,
      serviceName: serviceName || null,
      status: 'submitted',
      attachments: [],
      comments: [],
      createdAt: now,
      updatedAt: now,
    };

    await docRef.set(request);

    // Notify all admins about the new request
    const adminsSnapshot = await adminDb
      .collection(COLLECTIONS.USERS)
      .where('role', '==', 'admin')
      .get();

    for (const adminDoc of adminsSnapshot.docs) {
      await createNotification({
        userId: adminDoc.id,
        type: 'new_request',
        title: `New request from ${session.name}`,
        body: title,
        link: `/requests/${docRef.id}`,
      });
    }

    return NextResponse.json({ success: true, request });
  } catch (error) {
    console.error('Request create error:', error);
    return NextResponse.json({ error: 'Failed to create request' }, { status: 500 });
  }
}