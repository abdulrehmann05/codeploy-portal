import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { COLLECTIONS } from '@/lib/firebase/collections';
import { getSession } from '@/lib/auth';

// GET /api/messages/threads
export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let snapshot;

    if (session.role === 'admin') {
      snapshot = await adminDb
        .collection(COLLECTIONS.THREADS)
        .orderBy('lastMessageAt', 'desc')
        .get();
    } else {
      snapshot = await adminDb
        .collection(COLLECTIONS.THREADS)
        .where('clientId', '==', session.uid)
        .get();
    }

    const threads = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    // Sort client threads in memory (avoids composite index requirement)
    if (session.role !== 'admin') {
      threads.sort((a: any, b: any) => {
        const aTime = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
        const bTime = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
        return bTime - aTime;
      });
    }

    return NextResponse.json({ threads });
  } catch (error) {
    console.error('Threads fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch threads' }, { status: 500 });
  }
}

// POST /api/messages/threads
// Admin creates a thread for a specific client
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { clientId, clientName } = body;

    if (!clientId || !clientName) {
      return NextResponse.json({ error: 'clientId and clientName are required' }, { status: 400 });
    }

    // Return existing thread if one already exists for this client
    const existing = await adminDb
      .collection(COLLECTIONS.THREADS)
      .where('clientId', '==', clientId)
      .limit(1)
      .get();

    if (!existing.empty) {
      return NextResponse.json({
        thread: { id: existing.docs[0].id, ...existing.docs[0].data() },
        existed: true,
      });
    }

    const now = new Date().toISOString();
    const threadRef = adminDb.collection(COLLECTIONS.THREADS).doc();

    const thread = {
      clientId,
      clientName,
      lastMessage: null,
      lastMessageAt: now,
      unreadByClient: false,
      unreadByAdmin: false,
      createdAt: now,
      updatedAt: now,
    };

    await threadRef.set(thread);

    return NextResponse.json(
      { thread: { id: threadRef.id, ...thread } },
      { status: 201 }
    );
  } catch (error) {
    console.error('Thread create error:', error);
    return NextResponse.json({ error: 'Failed to create thread' }, { status: 500 });
  }
}