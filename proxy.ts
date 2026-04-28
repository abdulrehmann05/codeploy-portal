import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET);
const COOKIE_NAME = 'codeploy-session';

// Routes that don't require authentication
const PUBLIC_ROUTES = ['/login', '/forgot-password', '/invite', '/admin/login'];

// Routes that require admin role
const ADMIN_ROUTES = ['/admin'];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow public routes
  if (PUBLIC_ROUTES.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  // Get session token from cookie
  const token = request.cookies.get(COOKIE_NAME)?.value;

  // No token — redirect based on which area they're trying to access
  if (!token) {
    if (ADMIN_ROUTES.some((route) => pathname.startsWith(route))) {
      const adminLoginUrl = new URL('/admin/login', request.url);
      adminLoginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(adminLoginUrl);
    }
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  try {
    // Verify token
    const { payload } = await jwtVerify(token, JWT_SECRET);
    const role = payload.role as string;

    const isAdmin = role === 'admin';
    const isAdminRoute = ADMIN_ROUTES.some((route) => pathname.startsWith(route));

    // Admin visiting /login → redirect to /admin
    if (pathname === '/login' && isAdmin) {
      return NextResponse.redirect(new URL('/admin', request.url));
    }

    // Client trying to access admin routes — redirect to dashboard
    if (isAdminRoute && !isAdmin) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }

    // Admin accessing client dashboard — allow (for impersonation)
    return NextResponse.next();
  } catch {
    // Invalid token — clear cookie and redirect to appropriate login
    const isAdminRoute = ADMIN_ROUTES.some((route) => pathname.startsWith(route));
    const response = NextResponse.redirect(
      new URL(isAdminRoute ? '/admin/login' : '/login', request.url)
    );
    response.cookies.delete(COOKIE_NAME);
    return response;
  }
}

export const config = {
  matcher: [
    /*
     * Match all routes except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico
     * - public folder
     * - api routes (handled separately)
     */
    '/((?!_next/static|_next/image|favicon.ico|public|.*\\..*|api).*)',
  ],
};