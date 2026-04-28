import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { COLLECTIONS } from '@/lib/firebase/collections';
import { getSession } from '@/lib/auth';
import { sendInviteEmail } from '@/lib/email';
import { createAuditLog } from '@/lib/auditLog';
import crypto from 'crypto';

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const snapshot = await adminDb
      .collection(COLLECTIONS.INVITES)
      .orderBy('createdAt', 'desc')
      .get();

    const invites = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

    return NextResponse.json({ invites });
  } catch (error) {
    console.error('Invites fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch invites' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { email } = await req.json();

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    // Check if user already exists
    const existingUser = await adminDb
      .collection(COLLECTIONS.USERS)
      .where('email', '==', email)
      .get();

    if (!existingUser.empty) {
      return NextResponse.json(
        { error: 'A client with this email already exists' },
        { status: 409 }
      );
    }

    // Check if there's already a pending invite for this email
    const existingInvite = await adminDb
      .collection(COLLECTIONS.INVITES)
      .where('email', '==', email)
      .where('used', '==', false)
      .get();

    if (!existingInvite.empty) {
      return NextResponse.json(
        { error: 'An invite has already been sent to this email' },
        { status: 409 }
      );
    }

    const token = crypto.randomBytes(32).toString('hex');
    const now = new Date().toISOString();

    const inviteData = {
      email,
      token,
      invitedBy: session.uid,
      invitedByName: session.name,
      used: false,
      createdAt: now,
    };

    await adminDb.collection(COLLECTIONS.INVITES).add(inviteData);

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const inviteUrl = `${baseUrl}/invite/${token}`;

    // Send invite email
    try {
      await sendInviteEmail({ to: email, inviteUrl });
    } catch (emailError) {
      console.error('Email send error:', emailError);
      await createAuditLog({
        action: 'client_invited',
        adminId: session.uid,
        adminName: session.name,
        details: `Invite sent to ${email} (email delivery failed)`,
      });
      return NextResponse.json({
        success: true,
        inviteUrl,
        emailSent: false,
        message: 'Invite created but email could not be sent. Copy the link below.',
      });
    }

    // Audit log
    await createAuditLog({
      action: 'client_invited',
      adminId: session.uid,
      adminName: session.name,
      details: `Invite sent to ${email}`,
    });

    return NextResponse.json({
      success: true,
      inviteUrl,
      emailSent: true,
      message: 'Invite sent successfully!',
    });

  } catch (error) {
    console.error('Invite create error:', error);
    return NextResponse.json({ error: 'Failed to create invite' }, { status: 500 });
  }
}