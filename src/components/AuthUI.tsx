// src/components/AuthUI.tsx
"use client";

import { useEffect, useMemo, useRef } from "react";
import { Auth } from "@supabase/auth-ui-react";
import { ThemeSupa } from "@supabase/auth-ui-shared";
import { createClient } from "@/lib/supabase/client";
import {
  Sparkles,
  ShieldCheck,
  UploadCloud,
  MousePointer2,
  ArrowRight,
} from "lucide-react";

/**
 * Auth UI with:
 * - Non-reactive spotlight (CSS vars) → no re-renders on mouse move
 * - Stable redirectTo (no state)
 * - Memoized appearance/providers so <Auth> never re-inits
 * - SIGNED_IN listener → hard redirect to ?next=/orgs (prevents "stuck" state)
 */

export default function AuthUI() {
  const supabase = createClient();

  // Stable redirect target (for OAuth callback)
  const redirectTo =
    typeof window !== "undefined"
      ? `${window.location.origin}/auth/callback`
      : undefined;

  // After *any* successful sign-in (email/password, magic link, OTP),
  // force a full navigation to sync the server session + land on next page.
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange(async (event) => {
      if (event === "SIGNED_IN") {
        const url = new URL(window.location.href);
        const next = url.searchParams.get("next") || "/orgs";
        // Hard redirect so server-side session (cookies) is guaranteed fresh
        window.location.assign(next);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [supabase]);

  // Spotlight without React state: update CSS variables directly
  const rootRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const onMove = (e: MouseEvent) => {
      el.style.setProperty("--spot-x", `${e.clientX}px`);
      el.style.setProperty("--spot-y", `${e.clientY}px`);
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  // Memoize props passed into <Auth> so it never re-inits on re-render
  const providers = useMemo(() => ["google"] as const, []);
  const appearance = useMemo(
    () => ({
      theme: ThemeSupa,
      variables: {
        default: {
          colors: {
            brand: "#0ea5e9", // sky-500
            brandAccent: "#10b981", // emerald-500
            inputText: "hsl(0,0%,20%)",
          },
          radii: {
            borderRadiusButton: "0.6rem",
            inputBorderRadius: "0.6rem",
          },
        },
      },
      className: {
        container: "supabase-auth-ui w-full",
      },
      style: {
        button: { boxShadow: "0 8px 30px -12px rgba(0,0,0,0.25)" },
      },
    }),
    []
  );

  return (
    <div ref={rootRef} className="relative min-h-[100svh]">
      {/* Animated background blobs */}
      <div className="pointer-events-none absolute inset-0 -z-20">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-background" />
        <div className="absolute -top-40 -left-40 h-[36rem] w-[36rem] rounded-full bg-gradient-to-br from-sky-500/25 via-indigo-500/10 to-transparent blur-3xl animate-pulse" />
        <div className="absolute -bottom-40 -right-40 h-[36rem] w-[36rem] rounded-full bg-gradient-to-br from-emerald-500/25 via-teal-500/10 to-transparent blur-3xl animate-[pulse_6s_ease-in-out_infinite]" />
      </div>

      {/* Spotlight driven by CSS vars, no React state */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 transition-[background] duration-200"
        style={{
          background:
            "radial-gradient(600px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgba(255,255,255,0.08), transparent 40%)",
        }}
      />

      {/* Header */}
      <div className="mx-auto max-w-6xl px-4 pt-6">
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2 text-sm font-semibold">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-foreground text-background">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="tracking-tight">Dots CRM</span>
          </div>
          <a
            href="/"
            className="group inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            Back home
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </a>
        </div>
      </div>

      {/* Card */}
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-4 py-10 md:grid-cols-2 md:py-16">
        {/* Marketing panel */}
        <div className="order-2 md:order-1">
          <div className="relative overflow-hidden rounded-2xl border bg-card/60 p-6 backdrop-blur transition-shadow hover:shadow-lg">
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-foreground/5 to-transparent" />
            <div className="relative">
              <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
                Welcome back
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Sign in to keep your pipeline moving. One account for web & app.
              </p>

              <div className="mt-6 space-y-3">
                <Bullet
                  icon={<UploadCloud className="h-4 w-4" />}
                  title="Import fast"
                  text="Bring your CSV/Excel in, dedupe automatically, start engaging."
                />
                <Bullet
                  icon={<MousePointer2 className="h-4 w-4" />}
                  title="Click less"
                  text="Keyboard-first actions and clean timelines—no clutter."
                />
                <Bullet
                  icon={<ShieldCheck className="h-4 w-4" />}
                  title="Secure by default"
                  text="Role-based access, audit trails, and export-anytime."
                />
              </div>

              <div className="mt-6 rounded-lg border bg-background/70 p-3 text-xs text-muted-foreground">
                Pro tip: use your Google account for one-click access.
              </div>
            </div>
          </div>
        </div>

        {/* Auth panel */}
        <div className="order-1 md:order-2">
          <div className="group relative overflow-hidden rounded-2xl border bg-card/60 p-6 backdrop-blur transition-shadow hover:shadow-lg">
            <div className="pointer-events-none absolute -inset-px rounded-2xl border border-transparent group-hover:border-foreground/10" />
            <div className="relative">
              <h2 className="text-lg font-medium">Sign in to your account</h2>
              <p className="mb-4 text-sm text-muted-foreground">
                Use Google or email & password.
              </p>

              <div className="[&_button]:transition [&_button]:active:scale-[0.98]">
                <Auth
                  supabaseClient={supabase}
                  providers={providers}
                  redirectTo={redirectTo}
                  appearance={appearance}
                />
              </div>

              <div className="mt-3 text-xs text-muted-foreground">
                By continuing you agree to our{" "}
                <a className="underline hover:text-foreground" href="#">
                  Terms
                </a>{" "}
                and{" "}
                <a className="underline hover:text-foreground" href="#">
                  Privacy Policy
                </a>
                .
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer tiny note */}
      <div className="px-4 pb-8">
        <div className="mx-auto max-w-6xl text-center text-xs text-muted-foreground">
          Experiencing issues signing in?{" "}
          <a href="#" className="underline hover:text-foreground">
            Contact support
          </a>
          .
        </div>
      </div>
    </div>
  );
}

/* ---------- small UI bits ---------- */

function Bullet({
  icon,
  title,
  text,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="group flex items-start gap-3 rounded-lg border bg-background/70 p-3 transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="rounded-md border bg-card/70 p-2 text-muted-foreground group-hover:text-foreground">
        {icon}
      </div>
      <div>
        <div className="text-sm font-medium">{title}</div>
        <div className="text-xs text-muted-foreground">{text}</div>
      </div>
    </div>
  );
}
