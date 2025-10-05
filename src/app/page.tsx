// src/app/page.tsx
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Rocket,
  MousePointer2,
  UploadCloud,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  PhoneCall,
  Mail,
  Workflow,
} from "lucide-react";

/**
 * Landing page with:
 * - Animated gradient background & cursor-follow spotlight
 * - Glass cards with hover lift/tilt, gradient borders
 * - Subtle micro-interactions on CTAs (shine, arrow slide)
 * - Feature grid + mini "How it works" steps
 * - Fully Tailwind; no external assets required
 */

export default function Home() {
  // Cursor-follow "spotlight"
  const [pos, setPos] = useState({ x: 0, y: 0 });
  useEffect(() => {
    const onMove = (e: MouseEvent) => setPos({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  // Spotlight background style (throttled via useMemo)
  const spotlightStyle = useMemo(
    () => ({
      background: `radial-gradient(600px circle at ${pos.x}px ${pos.y}px, rgba(255,255,255,0.08), transparent 40%)`,
    }),
    [pos.x, pos.y]
  );

  return (
    <main className="relative min-h-screen text-foreground">
      {/* Animated gradient background */}
      <div className="pointer-events-none absolute inset-0 -z-20">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-background" />
        <div className="absolute -top-32 -left-32 h-[36rem] w-[36rem] rounded-full bg-gradient-to-br from-indigo-500/25 via-sky-500/10 to-transparent blur-3xl animate-pulse" />
        <div className="absolute -bottom-32 -right-32 h-[36rem] w-[36rem] rounded-full bg-gradient-to-br from-emerald-500/25 via-teal-500/10 to-transparent blur-3xl animate-[pulse_6s_ease-in-out_infinite]" />
      </div>

      {/* Cursor-follow spotlight */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 transition-[background] duration-200"
        style={spotlightStyle}
      />

      {/* Header */}
      <header className="sticky top-0 z-30 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex h-16 items-center justify-between">
            <Link
              href="/"
              className="group inline-flex items-center gap-2 text-sm font-semibold"
            >
              <span className="relative inline-flex h-6 w-6 items-center justify-center rounded-md bg-foreground text-background">
                <Sparkles className="h-4 w-4" />
              </span>
              <span className="tracking-tight">Dots CRM</span>
              <span className="ml-1 text-xs text-muted-foreground group-hover:opacity-100 opacity-0 transition">
                • fast & simple
              </span>
            </Link>

            <nav className="flex items-center gap-2">
              <GhostButton href="/demo" icon={<MousePointer2 className="h-4 w-4" />}>
                View demo
              </GhostButton>
              <PrimaryButton href="/login" iconRight={<ArrowRight className="h-4 w-4" />}>
                Sign in
              </PrimaryButton>
            </nav>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex min-h-[72vh] flex-col items-center justify-center text-center">
            <div className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs text-muted-foreground bg-background/60 backdrop-blur hover:shadow-sm">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-600">
                <Rocket className="h-3 w-3" />
              </span>
              Launch faster—import, annotate, follow up.
            </div>

            <h1 className="mt-4 text-4xl md:text-6xl font-semibold tracking-tight leading-[1.05]">
              A fast, simple CRM
              <span className="block bg-gradient-to-r from-sky-500 to-emerald-500 bg-clip-text text-transparent">
                that teams actually enjoy using
              </span>
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-base md:text-lg text-muted-foreground">
              Bulk upload contacts, annotate activity, and never miss a deal.
              Clean UX. Instant actions. Zero clutter.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <PrimaryButton href="/login" size="lg" iconRight={<ArrowRight className="h-5 w-5" />}>
                Get started free
              </PrimaryButton>
              <SecondaryButton href="/demo" size="lg" icon={<MousePointer2 className="h-5 w-5" />}>
                Try the demo
              </SecondaryButton>
            </div>

            {/* Floating stats strip */}
            <div className="mt-10 grid w-full max-w-3xl grid-cols-2 gap-3 md:grid-cols-4">
              <StatPill label="Imports/day" value="10k+" />
              <StatPill label="Avg. response time" value="~120ms" />
              <StatPill label="Data retention" value="SOC2-ready" />
              <StatPill label="Uptime" value="99.9%" />
            </div>
          </div>
        </div>
      </section>

      {/* Feature grid */}
      <section className="relative py-10 md:py-16">
        <div className="mx-auto max-w-6xl px-4">
          <div className="mb-6 flex items-end justify-between">
            <h2 className="text-xl md:text-2xl font-semibold tracking-tight">Built for speed</h2>
            <p className="text-sm text-muted-foreground">
              Hover the cards ↓
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <FeatureCard
              icon={<UploadCloud className="h-5 w-5" />}
              title="Bulk import in seconds"
              description="CSV/Excel uploads with schema hints, dedupe, and instant previews."
              accent="from-sky-500/20 to-transparent"
            />
            <FeatureCard
              icon={<Workflow className="h-5 w-5" />}
              title="Activity that flows"
              description="Add calls, emails, meetings seamlessly—keyboard-first, no friction."
              accent="from-emerald-500/20 to-transparent"
            />
            <FeatureCard
              icon={<ShieldCheck className="h-5 w-5" />}
              title="Private and reliable"
              description="Role-based access, audit trails, and export-anytime philosophy."
              accent="from-indigo-500/20 to-transparent"
            />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="relative pb-16">
        <div className="mx-auto max-w-6xl px-4">
          <div className="rounded-xl border bg-card/50 backdrop-blur">
            <div className="border-b px-4 py-3">
              <h3 className="text-sm font-medium">How it works</h3>
            </div>
            <div className="grid gap-3 p-4 md:grid-cols-3">
              <Step
                k="1"
                title="Import"
                text="Upload your contacts and map fields in one pass."
                icon={<UploadCloud className="h-4 w-4" />}
              />
              <Step
                k="2"
                title="Engage"
                text="Log calls & emails fast; the timeline stays tidy."
                icon={<PhoneCall className="h-4 w-4" />}
              />
              <Step
                k="3"
                title="Close"
                text="Follow up by date and status. Keep momentum."
                icon={<Mail className="h-4 w-4" />}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t">
        <div className="mx-auto max-w-6xl px-4 py-6 text-sm text-muted-foreground flex flex-col md:flex-row items-center justify-between gap-3">
          <div>© {new Date().getFullYear()} Dots CRM. All rights reserved.</div>
          <div className="flex items-center gap-3">
            <Link className="hover:text-foreground transition" href="/demo">
              Demo
            </Link>
            <span className="opacity-30">•</span>
            <Link className="hover:text-foreground transition" href="/login">
              Sign in
            </Link>
            <span className="opacity-30">•</span>
            <Link className="hover:text-foreground transition" href="#">
              Privacy
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}

/* ---------- small UI pieces (inline, no external deps) ---------- */

function GhostButton({
  href,
  children,
  icon,
}: {
  href: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm hover:bg-muted/60 transition shadow-[0_0_0_0_rgba(0,0,0,0)] hover:shadow-[0_8px_30px_-12px_rgba(0,0,0,0.2)]"
    >
      {icon && <span className="text-muted-foreground group-hover:text-foreground">{icon}</span>}
      <span>{children}</span>
    </Link>
  );
}

function PrimaryButton({
  href,
  children,
  iconRight,
  size = "md",
}: {
  href: string;
  children: React.ReactNode;
  iconRight?: React.ReactNode;
  size?: "md" | "lg";
}) {
  const sizing = size === "lg" ? "px-5 py-2.5 text-base" : "px-3.5 py-2 text-sm";
  return (
    <Link
      href={href}
      className={`group relative inline-flex items-center gap-2 rounded-md border border-transparent bg-foreground text-background ${sizing} transition-transform active:scale-[0.98]`}
    >
      {/* shine */}
      <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-md">
        <span className="absolute -inset-1 translate-x-[-120%] bg-gradient-to-r from-transparent via-white/30 to-transparent opacity-0 transition group-hover:translate-x-[120%] group-hover:opacity-100" />
      </span>
      <span>{children}</span>
      {iconRight && (
        <span className="transition-transform group-hover:translate-x-0.5">
          {iconRight}
        </span>
      )}
    </Link>
  );
}

function SecondaryButton({
  href,
  children,
  icon,
  size = "md",
}: {
  href: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
  size?: "md" | "lg";
}) {
  const sizing = size === "lg" ? "px-5 py-2.5 text-base" : "px-3.5 py-2 text-sm";
  return (
    <Link
      href={href}
      className={`group inline-flex items-center gap-2 rounded-md border px-0.5 ${sizing} bg-background/70 backdrop-blur hover:bg-muted transition shadow-[0_0_0_0_rgba(0,0,0,0)] hover:shadow-[0_8px_30px_-12px_rgba(0,0,0,0.2)]`}
    >
      <span className="rounded-md bg-background px-2 py-0.5 text-muted-foreground group-hover:text-foreground">
        {icon}
      </span>
      <span className="px-1"> {children} </span>
    </Link>
  );
}

function StatPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="group relative overflow-hidden rounded-lg border bg-card/60 p-3 backdrop-blur hover:shadow-sm">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-foreground/5 to-transparent opacity-0 transition group-hover:opacity-100" />
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="text-lg font-semibold">{value}</div>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
  accent,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  accent: string; // e.g. "from-sky-500/20 to-transparent"
}) {
  return (
    <div className="group relative rounded-xl border bg-card/60 p-4 backdrop-blur transition will-change-transform hover:-translate-y-0.5 hover:shadow-lg">
      {/* accent gradient */}
      <div className={`pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-br ${accent} opacity-0 transition group-hover:opacity-100`} />
      {/* border glow */}
      <div className="pointer-events-none absolute -inset-px rounded-xl border border-transparent group-hover:border-foreground/10" />
      <div className="relative flex items-start gap-3">
        <div className="rounded-md border bg-background/70 p-2 text-muted-foreground group-hover:text-foreground">
          {icon}
        </div>
        <div>
          <div className="text-sm font-medium">{title}</div>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
    </div>
  );
}

function Step({
  k,
  title,
  text,
  icon,
}: {
  k: string;
  title: string;
  text: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="group relative rounded-lg border bg-background/70 p-4 backdrop-blur transition hover:shadow-md">
      <div className="mb-2 inline-flex items-center gap-2">
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border bg-card/70 text-muted-foreground group-hover:text-foreground">
          {icon}
        </span>
        <div className="text-xs font-semibold text-muted-foreground">Step {k}</div>
      </div>
      <div className="text-sm font-medium">{title}</div>
      <p className="mt-1 text-sm text-muted-foreground">{text}</p>
    </div>
  );
}
