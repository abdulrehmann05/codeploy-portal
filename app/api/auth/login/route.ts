import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { COLLECTIONS } from '@/lib/firebase/collections';
import { createToken, setSessionCookie } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const { email, password, isAdminLogin } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // Sign in with Firebase Auth REST API
    const firebaseApiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    const firebaseRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${firebaseApiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          returnSecureToken: true,
        }),
      }
    );

    const firebaseData = await firebaseRes.json();

    if (!firebaseRes.ok) {
      const errorCode = firebaseData.error?.message as string | undefined;
      if (
        errorCode === 'EMAIL_NOT_FOUND' ||
        errorCode === 'INVALID_PASSWORD' ||
        errorCode === 'INVALID_LOGIN_CREDENTIALS'
      ) {
        return NextResponse.json(
          { error: 'Invalid email or password' },
          { status: 401 }
        );
      }
      return NextResponse.json(
        { error: 'Login failed. Please try again.' },
        { status: 401 }
      );
    }

    const uid = firebaseData.localId as string;

    // Get user record from Firestore
    const userDoc = await adminDb
      .collection(COLLECTIONS.USERS)
      .doc(uid)
      .get();

    if (!userDoc.exists) {
      return NextResponse.json(
        { error: 'Account not found. Please contact Codeploy.' },
        { status: 404 }
      );
    }

    const userData = userDoc.data() as {
      email: string;
      role: string;
      name: string;
      status: string;
    };

    if (userData.status === 'inactive') {
      return NextResponse.json(
        { error: 'Your account has been deactivated. Please contact Codeploy.' },
        { status: 403 }
      );
    }

    // Block admin accounts from logging in through client login page
    if (!isAdminLogin && userData.role === 'admin') {
      return NextResponse.json(
        { error: 'Please use the admin portal to sign in.' },
        { status: 403 }
      );
    }

    // Block non-admin accounts from logging in through admin login page
    if (isAdminLogin && userData.role !== 'admin') {
      return NextResponse.json(
        { error: 'Access denied. Admin accounts only.' },
        { status: 403 }
      );
    }

    // Create JWT session token
    const token = await createToken({
      uid,
      email: userData.email,
      role: userData.role,
      name: userData.name,
    });

    // Set session cookie using lib/auth (uses correct cookie name)
    await setSessionCookie(token);

    // Update last login timestamp
    await adminDb
      .collection(COLLECTIONS.USERS)
      .doc(uid)
      .update({ lastLoginAt: new Date().toISOString() });

    return NextResponse.json({
      success: true,
      role: userData.role,
      name: userData.name,
    });

  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Something went wrong. Please try again.' },
      { status: 500 }
    );
  }
}