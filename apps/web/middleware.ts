import { NextResponse, type NextRequest } from 'next/server';

/** admin.divd.app serves the /admin routes from the same app. */
export function middleware(req: NextRequest) {
  const host = req.headers.get('host') ?? '';
  const { pathname } = req.nextUrl;
  if (host.startsWith('admin.') && !pathname.startsWith('/admin') && !pathname.startsWith('/_next') && !pathname.startsWith('/api/')) {
    const url = req.nextUrl.clone();
    url.pathname = `/admin${pathname === '/' ? '' : pathname}`;
    return NextResponse.rewrite(url);
  }
  if (!host.startsWith('admin.') && !host.startsWith('localhost') && pathname.startsWith('/admin')) {
    return new NextResponse('Not found', { status: 404 });
  }
  return NextResponse.next();
}

export const config = { matcher: ['/((?!_next/static|_next/image|icons|manifest.webmanifest|favicon.ico).*)'] };
