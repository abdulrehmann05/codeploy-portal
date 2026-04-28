import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { COLLECTIONS } from '@/lib/firebase/collections';
import { getSession } from '@/lib/auth';
import { sendNewMessageEmail } from '@/lib/email';

// POST /api/messages/threads/[id]/messages
// Sends a message. 'new' as [id] auto-creates a thread for the client.
// Content is optional when attachments are provided.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const { content = '', attachments = [] } = body;

    const trimmedContent = content?.trim() ?? '';

    // Must have either text content or at least one attachment
    if (!trimmedContent && attachments.length === 0) {
      return NextResponse.json(
        { error: 'Message must contain text or at least one attachment' },
        { status: 400 }
      );
    }

    let threadId = id;

    // ── Auto-create thread if client sends first message ──────────────────
    if (id === 'new') {
      if (session.role !== 'client') {
        return NextResponse.json(
          { error: 'Admins must specify a valid thread ID' },
          { status: 400 }
        );
      }

      const existing = await adminDb
        .collection(COLLECTIONS.THREADS)
        .where('clientId', '==', session.uid)
        .limit(1)
        .get();

      if (!existing.empty) {
        threadId = existing.docs[0].id;
      } else {
        const now = new Date().toISOString();
        const threadRef = adminDb.collection(COLLECTIONS.THREADS).doc();
        await threadRef.set({
          clientId: session.uid,
          clientName: session.name,
          lastMessage: trimmedContent || '📎 Attachment',
          lastMessageAt: now,
          unreadByClient: false,
          unreadByAdmin: true,
          createdAt: now,
          updatedAt: now,
        });
        threadId = threadRef.id;
      }
    }

    // ── Verify thread exists and caller has access ─────────────────────────
    const threadDoc = await adminDb.collection(COLLECTIONS.THREADS).doc(threadId).get();
    if (!threadDoc.exists) {
      return NextResponse.json({ error: 'Thread not found' }, { status: 404 });
    }

    const threadData = threadDoc.data()!;

    if (session.role !== 'admin' && threadData.clientId !== session.uid) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // ── Write message ──────────────────────────────────────────────────────
    const now = new Date().toISOString();
    const messageRef = adminDb
      .collection(COLLECTIONS.THREADS)
      .doc(threadId)
      .collection('messages')
      .doc();

    const message = {
      threadId,
      senderId: session.uid,
      senderName: session.name,
      senderRole: session.role,
      content: trimmedContent,
      attachments,
      createdAt: now,
    };

    await messageRef.set(message);

    // ── Update thread metadata ─────────────────────────────────────────────
    const unreadField =
      session.role === 'admin' ? 'unreadByClient' : 'unreadByAdmin';

    // Use attachment label as preview when there's no text
    const previewText = trimmedContent
      ? trimmedContent.slice(0, 100)
      : attachments.length === 1
      ? `📎 ${attachments[0].name}`
      : `📎 ${attachments.length} attachments`;

    await adminDb.collection(COLLECTIONS.THREADS).doc(threadId).update({
      lastMessage: previewText,
      lastMessageAt: now,
      updatedAt: now,
      [unreadField]: true,
    });

    // ── Email notification ─────────────────────────────────────────────────
    try {
      const emailPreview = trimmedContent || `Sent ${attachments.length} attachment${attachments.length !== 1 ? 's' : ''}`;

      if (session.role === 'admin') {
        const clientDoc = await adminDb
          .collection(COLLECTIONS.USERS)
          .doc(threadData.clientId)
          .get();
        const clientData = clientDoc.data();
        if (clientData?.email) {
          await sendNewMessageEmail({
            to: clientData.email,
            recipientName: clientData.name || 'there',
            senderName: session.name,
            messagePreview: emailPreview,
            threadUrl: `${process.env.NEXT_PUBLIC_APP_URL}/messages`,
          });
        }
      } else {
        const adminsSnapshot = await adminDb
          .collection(COLLECTIONS.USERS)
          .where('role', '==', 'admin')
          .get();

        for (const adminDoc of adminsSnapshot.docs) {
          const adminData = adminDoc.data();
          if (adminData?.email) {
            await sendNewMessageEmail({
              to: adminData.email,
              recipientName: adminData.name || 'Admin',
              senderName: session.name,
              messagePreview: emailPreview,
              threadUrl: `${process.env.NEXT_PUBLIC_APP_URL}/admin/messages`,
            });
          }
        }
      }
    } catch (emailErr) {
      console.error('Email notification failed:', emailErr);
    }

    return NextResponse.json(
      { message: { id: messageRef.id, ...message }, threadId },
      { status: 201 }
    );
  } catch (error) {
    console.error('Message send error:', error);
    return NextResponse.json({ error: 'Failed to send message' }, { status: 500 });
  }
}