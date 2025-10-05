// src/app/api/admin/delete-user/route.ts
import { NextRequest, NextResponse } from "next/server";
import { requireOwnerOrSuper } from "@/lib/guards/requireOwnerOrSuper";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * POST form fields:
 *  - user_id: string (auth.users.id)
 *  - mode: "reassign" | "hard"   (default: "reassign")
 *
 * Behavior:
 *  - reassign: keep CRM data; set created_by to a fallback owner; then delete user
 *  - hard: delete all CRM rows authored by the user; then delete user
 */
export async function POST(req: NextRequest) {
  await requireOwnerOrSuper(); // throws/redirects if not allowed

  const admin = createAdminClient();
  const formData = await req.formData();
  const userId = String(formData.get("user_id") || "");
  const mode = (String(formData.get("mode") || "reassign") as "reassign" | "hard");

  if (!userId) {
    return NextResponse.redirect(new URL("/admin?msg=Missing+user_id", req.url));
  }

  // Prevent accidental self-delete in the simple flow (optional safeguard).
  // You can remove this if you want to allow self-delete from admin.
  try {
    const { data: me } = await admin.auth.getUser();
    if (me?.user?.id && me.user.id === userId) {
      return NextResponse.redirect(new URL("/admin?msg=Cannot+delete+your+own+account", req.url));
    }
  } catch {
    /* ignore; service client may not include session */
  }

  // Obtain target user email so we can cleanup superadmins row (email-based)
  let targetEmail: string | null = null;
  try {
    const { data, error } = await admin.auth.admin.getUserById(userId);
    if (!error) targetEmail = data?.user?.email ?? null;
  } catch {
    /* ignore */
  }

  // Choose fallback owner for reassignment/hard delete ordering
  const { data: ownerRow } = await admin
    .from("team_members")
    .select("user_id")
    .eq("role", "owner")
    .neq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  const fallbackOwner: string | null = ownerRow?.user_id ?? null;

  try {
    if (mode === "reassign") {
      if (!fallbackOwner) {
        return NextResponse.redirect(
          new URL("/admin?msg=No+fallback+owner+available+to+reassign", req.url)
        );
      }

      // Reassign authored rows to fallback owner
      // (Only tables that have created_by; you added these in your migration)
      await admin.from("contact_history").update({ created_by: fallbackOwner }).eq("created_by", userId);
      await admin.from("contacts").update({ created_by: fallbackOwner }).eq("created_by", userId);
      await admin.from("organizations").update({ created_by: fallbackOwner }).eq("created_by", userId);

      // Clean role/profile rows for the user
      await admin.from("team_members").delete().eq("user_id", userId);
      await admin.from("profiles").delete().eq("id", userId);
      if (targetEmail) await admin.from("superadmins").delete().eq("email", targetEmail);

      // Finally remove the auth user
      await admin.auth.admin.deleteUser(userId);

      return NextResponse.redirect(new URL("/admin?msg=User+deleted+(reassigned)", req.url));
    }

    // HARD DELETE: remove all data authored by user (can be destructive!)
    // Order: child tables first, then parent-ish tables, then profile/roles, then auth.user
    await admin.from("contact_history").delete().eq("created_by", userId);
    await admin.from("contacts").delete().eq("created_by", userId);
    await admin.from("organizations").delete().eq("created_by", userId);

    await admin.from("team_members").delete().eq("user_id", userId);
    await admin.from("profiles").delete().eq("id", userId);
    if (targetEmail) await admin.from("superadmins").delete().eq("email", targetEmail);

    await admin.auth.admin.deleteUser(userId);

    return NextResponse.redirect(new URL("/admin?msg=User+hard-deleted", req.url));
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Delete failed";
    return NextResponse.redirect(new URL("/admin?msg=" + encodeURIComponent(msg), req.url));
  }
}
