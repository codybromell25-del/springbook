import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { roleFromToken } from "@/lib/supabase/jwt";

const PROTECTED = ["/account", "/admin"];

function startsWithPath(pathname: string, base: string) {
  return pathname === base || pathname.startsWith(`${base}/`);
}

/**
 * Refreshes the Supabase session cookie on every matched request (standard
 * @supabase/ssr pattern) and does optimistic auth redirects. Pages re-check.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const { pathname, search } = request.nextUrl;
  const isProtected = PROTECTED.some((p) => startsWithPath(pathname, p));

  if (!url || !key) {
    // Not configured: protected areas can't work, send to the login page
    // which explains that.
    if (isProtected) return NextResponse.redirect(new URL("/login", request.url));
    return response;
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
      },
    },
  });

  // Refreshes the token if needed (writes new cookies via setAll above).
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!isProtected) return response;

  if (!user) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname + search);
    return NextResponse.redirect(login);
  }

  if (startsWithPath(pathname, "/admin")) {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (roleFromToken(session?.access_token) !== "admin") {
      return NextResponse.redirect(new URL("/account", request.url));
    }
  }

  return response;
}

export const config = {
  // Skip static assets and the Next internals; run everywhere else so the
  // session cookie stays fresh.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)"],
};
