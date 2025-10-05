// src/app/login/page.tsx
import { createServerSupabase } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import AuthUI from "@/components/AuthUI";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  // Next 15: await searchParams
  const sp = await searchParams;
  const nextRaw = Array.isArray(sp.next) ? sp.next[0] : sp.next;
  const next = nextRaw && nextRaw.startsWith("/") ? nextRaw : "/orgs";

  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();

  if (user) {
    // 1) Must have a name first
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle();

    if (!profile?.full_name) {
      redirect(`/onboarding?next=${encodeURIComponent(next)}`);
    }

    // 2) Then membership check (member or superadmin bypass /no-access)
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
    redirect(`/no-access?next=${encodeURIComponent(next)}`);
  }

  // Not signed-in → show Supabase AuthUI
  return (
    <main className="mx-auto flex min-h-screen items-center justify-center p-6">
      <AuthUI />
    </main>
  );
}
