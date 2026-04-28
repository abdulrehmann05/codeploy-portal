import { NextRequest, NextResponse } from 'next/server';
import { adminDb, adminAuth } from '@/lib/firebase/admin';
import { COLLECTIONS } from '@/lib/firebase/collections';

// GET — validate token and return email
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;

    // Find invite by token
    const snapshot = await adminDb
      .collection(COLLECTIONS.INVITES)
      .where('token', '==', token)
      .get();

    if (snapshot.empty) {
      return NextResponse.json(
        { error: 'Invalid invite link' },
        { status: 404 }
      );
    }

    const invite = snapshot.docs[0].data();

    // Check if already used
    if (invite.used) {
      return NextResponse.json(
        { error: 'This invite link has already been used' },
        { status: 410 }
      );
    }

    return NextResponse.json({
      valid: true,
      email: invite.email,
    });

  } catch (error) {
    console.error('Invite validation error:', error);
    return NextResponse.json({ error: 'Failed to validate invite' }, { status: 500 });
  }
}

// POST — create account using invite token
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    const { name, password, company } = await req.json();

    if (!name || !password) {
      return NextResponse.json(
        { error: 'Name and password are required' },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters' },
        { status: 400 }
      );
    }

    // Find invite by token
    const snapshot = await adminDb
      .collection(COLLECTIONS.INVITES)
      .where('token', '==', token)
      .get();

    if (snapshot.empty) {
      return NextResponse.json(
        { error: 'Invalid invite link' },
        { status: 404 }
      );
    }

    const inviteDoc = snapshot.docs[0];
    const invite = inviteDoc.data();

    // Check if already used
    if (invite.used) {
      return NextResponse.json(
        { error: 'This invite link has already been used' },
        { status: 410 }
      );
    }

    // Create Firebase Auth user
    const userRecord = await adminAuth.createUser({
      email: invite.email,
      password,
      displayName: name,
    });

    const now = new Date().toISOString();

    // Create Firestore user document
    await adminDb.collection(COLLECTIONS.USERS).doc(userRecord.uid).set({
      uid: userRecord.uid,
      email: invite.email,
      name,
      company: company || null,
      role: 'client',
      status: 'active',
      avatarUrl: null,
      invitedBy: invite.invitedBy,
      invitedAt: invite.createdAt,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: null,
    });

    // Mark invite as used
    await inviteDoc.ref.update({
      used: true,
      usedAt: now,
      usedBy: userRecord.uid,
    });

    return NextResponse.json({
      success: true,
      message: 'Account created successfully! Please log in.',
    });

  } catch (error: any) {
    console.error('Account creation error:', error);

    if (error.code === 'auth/email-already-exists') {
      return NextResponse.json(
        { error: 'An account with this email already exists' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to create account. Please try again.' },
      { status: 500 }
    );
  }
}