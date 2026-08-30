import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { SESSION_COOKIE, verifySession } from '@/utils/auth';

// Routes that are always accessible without a session.
const PUBLIC_PATHS = ['/login', '/api/auth/login'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // Normalize trailing slash (trailingSlash: true is enabled) for comparisons.
  const normalized = pathname.replace(/\/+$/, '') || '/';
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = await verifySession(token);

  const isPublic = PUBLIC_PATHS.some(
    (p) => normalized === p || normalized.startsWith(p + '/')
  );

  // Signed-in users shouldn't see the login page.
  if (session && normalized === '/login') {
    return NextResponse.redirect(new URL('/', request.url));
  }

  if (!session && !isPublic) {
    const loginUrl = new URL('/login', request.url);
    if (normalized !== '/') {
      loginUrl.searchParams.set('from', normalized);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  // Protect everything except Next.js internals and static assets.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
};
