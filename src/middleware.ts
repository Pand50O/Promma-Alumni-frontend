import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
const AUTH_COOKIE_NAME = 'access_token';

async function isValidAdminSession(cookieValue: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
      method: 'GET',
      headers: {
        cookie: `${AUTH_COOKIE_NAME}=${cookieValue}`,
      },
      cache: 'no-store',
    });
    if (!res.ok) return false;
    const json = await res.json();
    return Boolean(json?.success && json?.data?.user?.role === 'ADMIN');
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;

  const isLoginPage = pathname === '/admin/login';

  // Protect all /admin/* routes except /admin/login
  if (!isLoginPage) {
    if (!token) {
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }

    const validAdmin = await isValidAdminSession(token);
    if (!validAdmin) {
      const response = NextResponse.redirect(new URL('/admin/login', request.url));
      response.cookies.delete(AUTH_COOKIE_NAME);
      return response;
    }

    return NextResponse.next();
  }

  // If already logged in as ADMIN and visiting /admin/login, redirect to /admin
  if (token) {
    const validAdmin = await isValidAdminSession(token);
    if (validAdmin) {
      return NextResponse.redirect(new URL('/admin', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};
