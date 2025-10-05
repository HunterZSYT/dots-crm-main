// src/app/auth/callback/CallbackClient.tsx
"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function CallbackClient() {
  const router = useRouter();
  const sp = useSearchParams();

  useEffect(() => {
    const code = sp.get("code");
    const nextParam = sp.get("next");
    const next = nextParam && nextParam.startsWith("/") ? nextParam : "/orgs";

    (async () => {
      if (code) {
        const supabase = createClient();
        await supabase.auth.exchangeCodeForSession(code);
      }
      router.replace(next);
    })();
  }, [sp, router]);

  return <p>Finishing sign-in…</p>;
}
