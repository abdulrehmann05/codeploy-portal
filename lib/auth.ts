import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { User } from '@/types';

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET);
const COOKIE_NAME = 'codeploy-session';

// ─── Create JWT Token ─────────────────────────────────────────────────────────
export async function createToken(payload: {
  uid: string;
  email: string;
  role: string;
  name: string;
}) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(JWT_SECRET);
}

// ─── Verify JWT Token ─────────────────────────────────────────────────────────
export async function verifyToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as {
      uid: string;
      email: string;
      role: string;
      name: string;
    };
  } catch {
    return null;
  }
}

// ─── Set Session Cookie ───────────────────────────────────────────────────────
export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: '/',
  });
}

// ─── Get Session ──────────────────────────────────────────────────────────────
export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return await verifyToken(token);
}

// ─── Clear Session ────────────────────────────────────────────────────────────
export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

// ─── Get Current User from Firestore ─────────────────────────────────────────
export async function getCurrentUser(): Promise<User | null> {
  const session = await getSession();
  if (!session) return null;

  try {
    const { adminDb } = await import('@/lib/firebase/admin');
    const { COLLECTIONS } = await import('@/lib/firebase/collections');
    const doc = await adminDb
      .collection(COLLECTIONS.USERS)
      .doc(session.uid)
      .get();

    if (!doc.exists) return null;
    return { id: doc.id, ...doc.data() } as User;
  } catch {
    return null;
  }
}