import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { COLLECTIONS } from '@/lib/firebase/collections';
import { getSession } from '@/lib/auth';

// GET /api/messages/threads/[id]
// Returns thread metadata + all messages. Marks thread read for caller.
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

    const threadDoc = await adminDb.collection(COLLECTIONS.THREADS).doc(id).get();
    if (!threadDoc.exists) {
      return NextResponse.json({ error: 'Thread not found' }, { status: 404 });
    }

    const threadData = threadDoc.data()!;

    // Clients can only access their own thread
    if (session.role !== 'admin' && threadData.clientId !== session.uid) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // ── Fetch messages from subcollection ─────────────────────────────────
    // Use literal 'messages' string for subcollection — Firestore subcollection
    // names must be plain strings, not looked up via COLLECTIONS constant
    const messagesSnapshot = await adminDb
      .collection(COLLECTIONS.THREADS)
      .doc(id)
      .collection('messages')   // <-- literal string, not COLLECTIONS.MESSAGES
      .orderBy('createdAt', 'asc')
      .get();

    const messages = messagesSnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    // ── Mark thread as read for the caller ────────────────────────────────
    const unreadField =
      session.role === 'admin' ? 'unreadByAdmin' : 'unreadByClient';

    if (threadData[unreadField] === true) {
      await adminDb
        .collection(COLLECTIONS.THREADS)
        .doc(id)
        .update({ [unreadField]: false });
    }

    return NextResponse.json({
      thread: { id: threadDoc.id, ...threadData },
      messages,
    });
  } catch (error) {
    console.error('Thread fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch thread' }, { status: 500 });
  }
}