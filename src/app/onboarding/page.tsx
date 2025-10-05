// src/app/onboarding/page.tsx
import { redirect } from "next/navigation";
import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";
import OnboardingForm from "./form";
import { Sparkles, ArrowLeft, UserRound } from "lucide-react";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Server action lives here and is passed down to the client form.
export async function saveName(formData: FormData) {
  "use server";
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const full_name = (formData.get("full_name")?.toString() ?? "").trim();
  const next = (formData.get("next")?.toString() ?? "/orgs").startsWith("/")
    ? formData.get("next")!.toString()
    : "/orgs";

  if (!full_name) {
    // Simple guard — re-render the page (Next will show the same form)
    return;
  }

  // Upsert own profile (RLS policy profiles_update_self / insert_self)
  await supabase.from("profiles").upsert({ id: user.id, full_name });

  // After adding a name, we move to the access gate
  redirect(`/no-access?next=${encodeURIComponent(next)}`);
}

export default async function OnboardingPage({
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

  // If the user already set a name, skip right to access check
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.full_name) {
    redirect(`/no-access?next=${encodeURIComponent(next)}`);
  }

  return (
    <main className="relative min-h-[100svh] overflow-hidden">
      {/* Soft gradient background blobs */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 -left-40 h-[36rem] w-[36rem] rounded-full bg-gradient-to-br from-sky-500/20 via-indigo-500/10 to-transparent blur-3xl animate-pulse" />
        <div className="absolute -bottom-40 -right-40 h-[36rem] w-[36rem] rounded-full bg-gradient-to-br from-emerald-500/20 via-teal-500/10 to-transparent blur-3xl animate-[pulse_6s_ease-in-out_infinite]" />
      </div>

      {/* Header */}
      <header className="border-b backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <div className="inline-flex items-center gap-2 text-sm font-semibold">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-foreground text-background">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="tracking-tight">Dots CRM</span>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded-md border px-3 py-1.5 text-sm hover:bg-muted transition"
          >
            <ArrowLeft className="h-4 w-4" />
            Home
          </Link>
        </div>
      </header>

      {/* Content */}
      <section className="mx-auto max-w-5xl px-4 py-10 md:py-16">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[1.1fr_0.9fr]">
          {/* Left: Welcome panel */}
          <div className="relative overflow-hidden rounded-2xl border bg-card/60 p-6 backdrop-blur md:p-8">
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-foreground/5 to-transparent" />
            <div className="relative">
              <div className="inline-flex items-center gap-2 rounded-full border bg-background/70 px-3 py-1 text-xs text-muted-foreground">
                Step 1 of 2
              </div>
              <h1 className="mt-3 text-2xl md:text-3xl font-semibold tracking-tight">
                Welcome! Let’s get you set up.
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                We’ll start by adding your display name. You can change it later in profile settings.
              </p>

              <div className="mt-6 flex items-center gap-3 rounded-xl border bg-background/70 p-3">
                <div className="rounded-md border bg-card/70 p-2 text-muted-foreground">
                  <UserRound className="h-5 w-5" />
                </div>
                <div className="text-sm">
                  <div className="font-medium">Your workspace identity</div>
                  <div className="text-muted-foreground">
                    This is how teammates will see you across contacts and notes.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Form card */}
          <div className="relative overflow-hidden rounded-2xl border bg-card/60 p-6 backdrop-blur md:p-8">
            <div className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-br from-foreground/5 to-transparent" />
            <div className="relative">
              <h2 className="text-lg font-medium">Tell us your name</h2>
              <p className="text-sm text-muted-foreground mb-4">
                We’ll use this on your timeline and activities.
              </p>

              <OnboardingForm action={saveName} next={next} />

              <p className="mt-4 text-xs text-muted-foreground">
                By continuing you agree to our{" "}
                <a className="underline hover:text-foreground" href="#">
                  Terms
                </a>{" "}
                and{" "}
                <a className="underline hover:text-foreground" href="#">
                  Privacy Policy
                </a>.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
