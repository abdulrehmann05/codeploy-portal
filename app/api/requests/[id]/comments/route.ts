import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { COLLECTIONS } from '@/lib/firebase/collections';
import { getSession } from '@/lib/auth';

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
    const { content } = await req.json();

    if (!content?.trim()) {
      return NextResponse.json({ error: 'Comment content is required' }, { status: 400 });
    }

    // Verify request exists and user has access
    const requestDoc = await adminDb.collection(COLLECTIONS.REQUESTS).doc(id).get();
    if (!requestDoc.exists) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }

    const requestData = requestDoc.data() as { clientId: string };
    if (session.role !== 'admin' && requestData.clientId !== session.uid) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const comment = {
      id: `comment_${Date.now()}`,
      authorId: session.uid,
      authorName: session.name,
      authorRole: session.role,
      content: content.trim(),
      createdAt: new Date().toISOString(),
    };

    // Add comment to the comments array in the request document
    await adminDb.collection(COLLECTIONS.REQUESTS).doc(id).update({
      comments: [...((requestDoc.data()?.comments as unknown[]) || []), comment],
      updatedAt: new Date().toISOString(),
    });

    return NextResponse.json({ success: true, comment });
  } catch (error) {
    console.error('Comment create error:', error);
    return NextResponse.json({ error: 'Failed to add comment' }, { status: 500 });
  }
}