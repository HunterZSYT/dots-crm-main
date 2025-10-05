// src/app/auth/callback/page.tsx
export const dynamic = "force-dynamic";

import { Suspense } from "react";
import { CallbackClient } from "./CallbackClient";

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<main className="p-6">Signing you in…</main>}>
      <CallbackClient />
    </Suspense>
  );
}
