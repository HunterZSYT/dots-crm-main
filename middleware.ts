import { type NextRequest } from "next/server";
import { updateSession } from "./src/lib/supabase/middleware";

/**
 * Only refresh the Supabase session cookies.
 * Do NOT redirect in middleware.
 */
export async function middleware(request: NextRequest) {
  return updateSession(request);
}

// Run on app pages only; skip API, static assets, and all /auth/* + /login
export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|_next/webpack-hmr|favicon.ico|auth/.*|login|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
