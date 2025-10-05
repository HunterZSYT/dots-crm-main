// src/app/admin/page.tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOwnerOrSuper } from "@/lib/guards/requireOwnerOrSuper";
import { createAdminClient } from "@/lib/supabase/admin";
import ConfirmDeleteUser from "@/components/admin/ConfirmDeleteUser";

/* ---------------- helpers ---------------- */
const startOfDay = (d = new Date()) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86400000);

type SP = Record<string, string | string[] | undefined>;
const getParam = (sp: SP, k: string, fb = "") =>
  Array.isArray(sp[k]) ? (sp[k]?.[0] ?? fb) : (sp[k] ?? fb);

const PRESETS = ["today", "7d", "30d", "all"] as const;
type Preset = (typeof PRESETS)[number];

function badge(cls: string, text: string) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs ${cls}`}>
      {text}
    </span>
  );
}

/* ---------------- page ---------------- */
export default async function AdminPage({ searchParams }: { searchParams?: SP }) {
  await requireOwnerOrSuper();

  const sp = searchParams ?? {};
  const preset = (String(getParam(sp, "preset", "7d")) as Preset).toLowerCase();
  const roleFilter = String(getParam(sp, "role", "all")).toLowerCase(); // all|owner|member|pending
  const q = String(getParam(sp, "q", "")).trim().toLowerCase();
  const msg = typeof sp.msg === "string" ? sp.msg : "";

  // Resolve range
  const todayStart = startOfDay(new Date());
  const from: Date | null =
    preset === "today"
      ? todayStart
      : preset === "7d"
      ? addDays(todayStart, -6)
      : preset === "30d"
      ? addDays(todayStart, -29)
      : null;

  const admin = createAdminClient();

  // Who am I (to disable self-delete)
  let meId: string | null = null;
  try {
    const { data } = await admin.auth.getUser();
    meId = data?.user?.id ?? null;
  } catch {}

  // Roles
  const { data: tmRows, error: tmErr } = await admin
    .from("team_members")
    .select("user_id, role");
  if (tmErr) notFound();
  const roleById = new Map<string, "owner" | "member">();
  (tmRows ?? []).forEach((r: any) => roleById.set(r.user_id, r.role as any));

  // Auth users
  const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 500 });
  const users = list?.users ?? [];

  // Names
  const { data: profRows } = await admin.from("profiles").select("id, full_name");
  const nameById = new Map<string, string>(
    (profRows ?? []).map((p: any) => [p.id, p.full_name || ""])
  );

  // Activity (contact_history)
  let chQ = admin.from("contact_history").select("created_by, event_at, medium, status");
  if (from) chQ = chQ.gte("event_at", from.toISOString());
  const { data: events } = await chQ;

  type Agg = { total: number; calls: number; emails: number; followups: number; lastAt: string | null };
  const aggByUser = new Map<string, Agg>();
  (events ?? []).forEach((e: any) => {
    const uid = e.created_by as string | null;
    if (!uid) return;
    const A = aggByUser.get(uid) ?? { total: 0, calls: 0, emails: 0, followups: 0, lastAt: null };
    A.total++;
    const m = (e.medium ?? "").toLowerCase();
    if (m === "call") A.calls++;
    if (m === "email") A.emails++;
    const s = (e.status ?? "").toLowerCase();
    if (s === "follow_up_lead") A.followups++;
    const at = e.event_at as string;
    if (!A.lastAt || at > A.lastAt) A.lastAt = at;
    aggByUser.set(uid, A);
  });

  type Row = { id: string; email: string; name: string; role: "owner" | "member" | "pending"; agg: Agg };
  const rows: Row[] = users.map((u) => ({
    id: u.id,
    email: u.email ?? "—",
    name: nameById.get(u.id) ?? "",
    role: (roleById.get(u.id) as Row["role"]) ?? "pending",
    agg: aggByUser.get(u.id) ?? { total: 0, calls: 0, emails: 0, followups: 0, lastAt: null },
  }));

  const rowsFiltered = roleFilter === "all" ? rows : rows.filter((r) => r.role === roleFilter);
  const rowsSearched = !q
    ? rowsFiltered
    : rowsFiltered.filter((r) => r.email.toLowerCase().includes(q) || (r.name || "").toLowerCase().includes(q));

  const roleRank = (r: Row["role"]) => (r === "owner" ? 0 : r === "member" ? 1 : 2);
  rowsSearched.sort((a, b) => {
    const d = roleRank(a.role) - roleRank(b.role);
    if (d !== 0) return d;
    const la = a.agg.lastAt ?? "";
    const lb = b.agg.lastAt ?? "";
    return la < lb ? 1 : la > lb ? -1 : 0;
  });

  // KPIs
  const totalUsers = rows.length;
  const owners = rows.filter((r) => r.role === "owner").length;
  const members = rows.filter((r) => r.role === "member").length;
  const pending = rows.filter((r) => r.role === "pending").length;
  const todayISO = startOfDay(new Date()).toISOString();
  const last7dISO = addDays(startOfDay(new Date()), -6).toISOString();
  const activeToday = rows.filter((r) => (r.agg.lastAt ?? "") >= todayISO).length;
  const active7d = rows.filter((r) => (r.agg.lastAt ?? "") >= last7dISO).length;

  const buildHref = (next: Partial<{ preset: Preset; role: string; q: string }>) => {
    const sp2 = new URLSearchParams();
    if (next.preset ?? preset) sp2.set("preset", next.preset ?? preset);
    if (next.role ?? roleFilter) sp2.set("role", next.role ?? roleFilter);
    if (typeof next.q === "string") sp2.set("q", next.q);
    else if (q) sp2.set("q", q);
    const s = sp2.toString();
    return s ? `/admin?${s}` : "/admin";
  };

  const Pill = ({ val, label }: { val: Preset; label: string }) => (
    <Link
      href={buildHref({ preset: val })}
      className={`px-3 py-1 rounded border text-xs ${preset === val ? "bg-black text-white" : "hover:bg-muted"}`}
    >
      {label}
    </Link>
  );
  const RoleTab = ({ val, label }: { val: string; label: string }) => (
    <Link
      href={buildHref({ role: val })}
      className={`px-3 py-1 rounded border text-xs ${roleFilter === val ? "bg-black text-white" : "hover:bg-muted"}`}
    >
      {label}
    </Link>
  );

  return (
    <main className="p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Admin</h1>
        <Link href="/orgs" className="px-3 py-2 rounded border hover:bg-muted text-sm">← Back to app</Link>
      </div>

      {/* Banner */}
      {msg ? (
        <div className="rounded-md border bg-muted px-3 py-2 text-sm">
          {decodeURIComponent(msg)}
        </div>
      ) : null}

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium mr-2">Range:</span>
        <Pill val="today" label="TODAY" />
        <Pill val="7d" label="7D" />
        <Pill val="30d" label="30D" />
        <Pill val="all" label="ALL" />
        <span className="text-sm font-medium ml-4 mr-2">Role:</span>
        <RoleTab val="all" label="All" />
        <RoleTab val="owner" label="Owners" />
        <RoleTab val="member" label="Members" />
        <RoleTab val="pending" label="Pending" />
        <div className="ml-auto" />
        <form action="/admin" className="flex items-center gap-2">
          <input name="q" defaultValue={q} placeholder="Search email or name…" className="h-8 w-64 rounded border px-2 text-sm" />
          <input type="hidden" name="preset" value={preset} />
          <input type="hidden" name="role" value={roleFilter} />
          <button className="h-8 rounded border px-3 text-sm hover:bg-muted">Search</button>
        </form>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3">
        <Kpi title="Total users" value={totalUsers} />
        <Kpi title="Owners" value={owners} />
        <Kpi title="Members" value={members} />
        <Kpi title="Pending" value={pending} />
        <Kpi title="Active today" value={activeToday} />
        <Kpi title="Active 7D" value={active7d} />
      </div>

      {/* Table */}
      <div className="rounded-xl border overflow-hidden">
        <div className="max-h-[70vh] overflow-auto">
          <table className="min-w-full text-sm table-fixed">
            <thead className="sticky top-0 bg-background z-10">
              <tr className="border-b">
                <Th className="w-[260px]">Email</Th>
                <Th className="w-[260px]">User ID</Th>
                <Th className="w-[280px]">Name</Th>
                <Th className="w-[90px]">Role</Th>
                <Th className="w-[70px] text-right">Events</Th>
                <Th className="w-[70px] text-right">Calls</Th>
                <Th className="w-[70px] text-right">Emails</Th>
                <Th className="w-[90px] text-right">Follow-ups</Th>
                <Th className="w-[210px]">Last activity</Th>
                <Th className="w-[260px]">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {rowsSearched.map((r) => (
                <tr key={r.id} className="border-b hover:bg-muted/30">
                  <Td><div className="truncate">{r.email}</div></Td>
                  <Td><div className="truncate"><code className="text-xs">{r.id}</code></div></Td>
                  <Td>
                    <form method="post" action="/api/admin/set-name" className="flex items-center gap-2">
                      <input type="hidden" name="user_id" value={r.id} />
                      <input
                        name="full_name"
                        defaultValue={r.name}
                        placeholder="(no name)"
                        className="border rounded px-2 py-1 text-sm w-full"
                      />
                      <button type="submit" className="px-2 py-1 rounded border text-xs hover:bg-muted">
                        Save
                      </button>
                    </form>
                  </Td>
                  <Td>
                    {r.role === "owner"
                      ? badge("border-amber-500/40", "owner")
                      : r.role === "member"
                      ? badge("border-emerald-500/40", "member")
                      : badge("border-slate-400/50", "pending")}
                  </Td>
                  <Td className="text-right">{r.agg.total}</Td>
                  <Td className="text-right">{r.agg.calls}</Td>
                  <Td className="text-right">{r.agg.emails}</Td>
                  <Td className="text-right">{r.agg.followups}</Td>
                  <Td>{r.agg.lastAt ? new Date(r.agg.lastAt).toLocaleString() : "—"}</Td>
                  <Td>
                    <div className="flex flex-wrap items-center gap-2">
                      {r.role === "pending" ? (
                        <>
                          <form method="post" action="/api/admin/grant" className="inline-flex">
                            <input type="hidden" name="user_id" value={r.id} />
                            <input type="hidden" name="role" value="member" />
                            <button className="px-2 py-1 rounded border text-xs hover:bg-muted">Grant member</button>
                          </form>
                          <form method="post" action="/api/admin/grant" className="inline-flex">
                            <input type="hidden" name="user_id" value={r.id} />
                            <input type="hidden" name="role" value="owner" />
                            <button className="px-2 py-1 rounded border text-xs hover:bg-muted">Grant owner</button>
                          </form>
                        </>
                      ) : (
                        <form method="post" action="/api/admin/revoke" className="inline-flex">
                          <input type="hidden" name="user_id" value={r.id} />
                          <button className="px-2 py-1 rounded border text-xs hover:bg-destructive/10">
                            Revoke
                          </button>
                        </form>
                      )}

                      {/* Delete (confirm dialog) */}
                      <ConfirmDeleteUser
                        userId={r.id}
                        email={r.email}
                        mode="reassign"
                        disabled={meId === r.id}
                      />
                    </div>
                  </Td>
                </tr>
              ))}
              {rowsSearched.length === 0 && (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-muted-foreground">
                    No users found for these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="text-xs text-muted-foreground">
        Activity metrics come from <code>contact_history.created_by</code> within the selected range. Choose a broader preset to see more.
      </div>
    </main>
  );
}

/* ---------------- tiny UI bits ---------------- */
function Kpi({ title, value }: { title: string; value: number }) {
  return (
    <div className="rounded-md border p-3">
      <div className="text-xs text-muted-foreground">{title}</div>
      <div className="text-2xl font-semibold mt-1">{value}</div>
    </div>
  );
}
function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`px-2 py-2 text-left ${className}`}>{children}</th>;
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-2 py-2 align-middle ${className}`}>{children}</td>;
}
