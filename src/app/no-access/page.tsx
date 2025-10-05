// src/app/no-access/page.tsx
import { redirect } from "next/navigation";
import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";
import { ShieldAlert, Clock3, LogOut, ArrowLeft, Mail } from "lucide-react";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function NoAccess({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const nextRaw = Array.isArray(sp.next) ? sp.next[0] : sp.next;
  const next = nextRaw && nextRaw.startsWith("/") ? nextRaw : "/orgs";

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);

  // Must complete onboarding first
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.full_name) {
    redirect(`/onboarding?next=${encodeURIComponent(next)}`);
  }

  // If approved already, bounce to target
  const { data: memberRow } = await supabase
    .from("team_members")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  const { data: superRow } = await supabase
    .from("superadmins")
    .select("email")
    .eq("email", user.email ?? "")
    .maybeSingle();

  if (memberRow || superRow) {
    redirect(next);
  }

  // Otherwise show waiting page
  return (
    <main className="relative min-h-[100svh] overflow-hidden">
      {/* Soft gradient background blobs */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-32 -left-32 h-[28rem] w-[28rem] rounded-full bg-gradient-to-br from-sky-500/20 via-indigo-500/10 to-transparent blur-3xl animate-pulse" />
        <div className="absolute -bottom-32 -right-32 h-[30rem] w-[30rem] rounded-full bg-gradient-to-br from-emerald-500/20 via-teal-500/10 to-transparent blur-3xl animate-[pulse_6s_ease-in-out_infinite]" />
      </div>

      {/* Header */}
      <header className="border-b backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <div className="inline-flex items-center gap-2 text-sm font-semibold">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-foreground text-background">
              <ShieldAlert className="h-4 w-4" />
            </span>
            <span className="tracking-tight">Dots CRM</span>
          </div>
          <nav className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-md border px-3 py-1.5 text-sm hover:bg-muted transition"
            >
              <ArrowLeft className="h-4 w-4" />
              Home
            </Link>
          </nav>
        </div>
      </header>

      {/* Content */}
      <section className="mx-auto flex max-w-5xl flex-col items-center px-4 py-10">
        <div className="relative w-full overflow-hidden rounded-2xl border bg-card/60 p-6 backdrop-blur md:p-8">
          {/* subtle overlay */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-foreground/5 to-transparent" />

          <div className="relative grid grid-cols-1 gap-6 md:grid-cols-[1.1fr_0.9fr]">
            {/* Left: message */}
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border bg-background/70 px-3 py-1 text-xs text-muted-foreground">
                <Clock3 className="h-3.5 w-3.5" />
                Approval pending
              </div>

              <h1 className="mt-3 text-2xl font-semibold tracking-tight">
                Hi {profile.full_name}.
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                You’re signed in as{" "}
                <span className="font-medium text-foreground">{user.email}</span>{" "}
                but your account hasn’t been approved yet.
              </p>

              <ul className="mt-5 space-y-3 text-sm">
                <li className="flex items-start gap-3">
                  <div className="mt-0.5 h-2 w-2 rounded-full bg-emerald-500" />
                  <div>
                    <div className="font-medium">No action needed</div>
                    <div className="text-muted-foreground">
                      An admin will grant access. You’ll get in automatically once approved.
                    </div>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="mt-0.5 h-2 w-2 rounded-full bg-sky-500" />
                  <div>
                    <div className="font-medium">Want to check again?</div>
                    <div className="text-muted-foreground">
                      Refresh this page after a while to see if access is granted.
                    </div>
                  </div>
                </li>
              </ul>

              <div className="mt-6 flex flex-wrap items-center gap-2">
                <a
                  href="" // reloads same page
                  className="inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm hover:bg-muted transition"
                >
                  <Clock3 className="h-4 w-4" />
                  Refresh status
                </a>

                <Link
                  href={`/login?next=${encodeURIComponent(next)}`}
                  className="inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm hover:bg-muted transition"
                >
                  <LogOut className="h-4 w-4" />
                  Sign in with a different account
                </Link>

                <a
                  href="mailto:admin@yourcompany.com?subject=Access%20request%20for%20Dots%20CRM"
                  className="inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm hover:bg-muted transition"
                >
                  <Mail className="h-4 w-4" />
                  Email admin
                </a>
              </div>
            </div>

            {/* Right: summary card */}
            <aside className="rounded-xl border bg-background/70 p-4">
              <div className="text-sm font-medium">Your request</div>
              <div className="mt-2 space-y-2 text-sm">
                <Row k="Name" v={profile.full_name} />
                <Row k="Email" v={user.email ?? "—"} />
                <Row k="Target" v={next} />
                <Row k="Status" v="Pending approval" badge />
              </div>

              <div className="mt-4 rounded-lg border bg-card/60 p-3 text-xs text-muted-foreground">
                Tip: keep this tab open—approval often happens quickly.
              </div>
            </aside>
          </div>
        </div>

        {/* Small footer note */}
        <p className="mt-6 text-center text-xs text-muted-foreground">
          If you believe this is an error, contact your workspace administrator.
        </p>
      </section>
    </main>
  );
}

/* --- tiny UI bit --- */
function Row({
  k,
  v,
  badge,
}: {
  k: string;
  v: string;
  badge?: boolean;
}) {
  return (
    <div className="flex items-center justify-between rounded-md border bg-card/40 px-3 py-2">
      <div className="text-muted-foreground">{k}</div>
      {badge ? (
        <span className="rounded-full bg-foreground/10 px-2 py-0.5 text-[11px] font-medium">
          {v}
        </span>
      ) : (
        <div className="font-medium">{v}</div>
      )}
    </div>
  );
}
