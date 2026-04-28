import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { COLLECTIONS } from '@/lib/firebase/collections';
import { getSession } from '@/lib/auth';
import { sendNewMessageEmail } from '@/lib/email';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { content } = await req.json();

    if (!content?.trim()) {
      return NextResponse.json({ error: 'Message content is required' }, { status: 400 });
    }

    // Get all active clients
    const clientsSnapshot = await adminDb
      .collection(COLLECTIONS.USERS)
      .where('role', '==', 'client')
      .where('status', '==', 'active')
      .get();

    if (clientsSnapshot.empty) {
      return NextResponse.json({ error: 'No active clients found' }, { status: 404 });
    }

    const now = new Date().toISOString();
    const trimmedContent = content.trim();
    let sentCount = 0;

    for (const clientDoc of clientsSnapshot.docs) {
      const clientData = clientDoc.data();
      const clientId = clientDoc.id;

      try {
        // Find or create thread for this client
        const existingThread = await adminDb
          .collection(COLLECTIONS.THREADS)
          .where('clientId', '==', clientId)
          .limit(1)
          .get();

        let threadId: string;

        if (!existingThread.empty) {
          threadId = existingThread.docs[0].id;
        } else {
          // Create new thread for this client
          const threadRef = adminDb.collection(COLLECTIONS.THREADS).doc();
          await threadRef.set({
            clientId,
            clientName: clientData.name,
            lastMessage: trimmedContent.slice(0, 100),
            lastMessageAt: now,
            unreadByClient: true,
            unreadByAdmin: false,
            createdAt: now,
            updatedAt: now,
          });
          threadId = threadRef.id;
        }

        // Write message to thread's messages subcollection
        const messageRef = adminDb
          .collection(COLLECTIONS.THREADS)
          .doc(threadId)
          .collection('messages')
          .doc();

        await messageRef.set({
          threadId,
          senderId: session.uid,
          senderName: session.name,
          senderRole: 'admin',
          content: trimmedContent,
          attachments: [],
          createdAt: now,
          isBroadcast: true,
        });

        // Update thread metadata
        await adminDb.collection(COLLECTIONS.THREADS).doc(threadId).update({
          lastMessage: trimmedContent.slice(0, 100),
          lastMessageAt: now,
          updatedAt: now,
          unreadByClient: true,
        });

        // Send email notification to client
        if (clientData.email) {
          try {
            await sendNewMessageEmail({
              to: clientData.email,
              recipientName: clientData.name || 'there',
              senderName: session.name,
              messagePreview: trimmedContent.slice(0, 200),
              threadUrl: `${process.env.NEXT_PUBLIC_APP_URL}/messages`,
            });
          } catch (emailErr) {
            console.error(`Email failed for ${clientData.email}:`, emailErr);
          }
        }

        sentCount++;
      } catch (clientErr) {
        console.error(`Failed to send broadcast to client ${clientId}:`, clientErr);
      }
    }

    return NextResponse.json({
      success: true,
      sentCount,
      totalClients: clientsSnapshot.size,
      message: `Broadcast sent to ${sentCount} client${sentCount !== 1 ? 's' : ''}.`,
    });
  } catch (error) {
    console.error('Broadcast error:', error);
    return NextResponse.json({ error: 'Failed to send broadcast' }, { status: 500 });
  }
}