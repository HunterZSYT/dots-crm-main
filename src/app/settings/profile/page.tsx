// src/app/settings/profile/page.tsx
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";
import ProfileForm from "./profile-form";
import PasswordForm from "./password-form";
import DangerZone from "./danger-zone";
import { Button } from "@/components/ui/button";

export const revalidate = 0;

export default async function ProfilePage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  /* -------------------- Server actions -------------------- */
  async function saveName(formData: FormData) {
    "use server";
    const supa = await createServerSupabase();
    const {
      data: { user: u },
    } = await supa.auth.getUser();
    if (!u) redirect("/login");

    const full_name = (formData.get("full_name")?.toString() ?? "").trim();
    if (!full_name) return;

    await supa.from("profiles").upsert({ id: u.id, full_name });
    revalidatePath("/settings/profile");
  }

  async function changePasswordAction(
    _prev: { success?: string; error?: string } | undefined,
    formData: FormData
  ) {
    "use server";
    const newPass = (formData.get("new_password")?.toString() ?? "").trim();
    if (newPass.length < 6) return { error: "Password must be at least 6 characters." };

    const supa = await createServerSupabase();
    const {
      data: { user: u },
    } = await supa.auth.getUser();
    if (!u) return { error: "You need to be signed in." };

    const { error } = await supa.auth.updateUser({ password: newPass });
    if (error) return { error: error.message };

    revalidatePath("/settings/profile");
    return { success: "Password updated successfully." };
  }

  async function deleteAccount() {
    "use server";
    const { createServerSupabaseServiceRole } = await import("@/lib/supabase/service");
    const svc = await createServerSupabaseServiceRole();

    const supa = await createServerSupabase();
    const {
      data: { user: u },
    } = await supa.auth.getUser();
    if (!u) redirect("/login");

    // Optional if you set ON DELETE CASCADE
    await svc.from("profiles").delete().eq("id", u.id);
    await svc.from("team_members").delete().eq("user_id", u.id);

    await svc.auth.admin.deleteUser(u.id);
    redirect("/");
  }
  /* -------------------------------------------------------- */

  return (
    <main className="mx-auto max-w-2xl p-6 space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Your profile</h1>
        <Button asChild variant="secondary">
          <Link href="/orgs">← Back to app</Link>
        </Button>
      </header>

      <section className="rounded-xl border p-4">
        <h2 className="text-sm font-medium mb-3">Basic info</h2>
        <ProfileForm
          defaultName={profile?.full_name ?? ""}
          onSave={saveName}
          email={user.email ?? ""}
        />
      </section>

      <section className="rounded-xl border p-4">
        <h2 className="text-sm font-medium mb-3">Security</h2>
        <PasswordForm action={changePasswordAction} />
      </section>

      <section className="rounded-xl border p-4">
        <h2 className="text-sm font-medium mb-3">Danger zone</h2>
        <DangerZone onDelete={deleteAccount} />
      </section>
    </main>
  );
}
