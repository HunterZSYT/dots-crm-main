// src/lib/supabase/service.ts
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

export async function createServerSupabaseServiceRole() {
  const cookieStore = await cookies();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  if (!url || !serviceKey) {
    throw new Error("Missing SUPABASE env (URL or SERVICE_ROLE_KEY).");
  }

  // Service client: do NOT forward user cookies to auth admin calls — but we
  // still pass cookie jar to reuse the same SSR plumbing for PostgREST calls.
  return createServerClient(url, serviceKey, {
    cookies: {
      get(name) { return cookieStore.get(name)?.value; },
      set() {},
      remove() {},
    },
  });
}
