// src/app/(crm)/orgs/page.tsx
import { createServerSupabase } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import OrgTableClient from "./OrgTableClient";
import UserMenu from "@/components/UserMenu";

export const revalidate = 0;

/* ---------- Types ---------- */
type OrgBase = {
  id: number;
  name: string;
  website: string | null;
  city: string | null;
  country: string | null;
  sector: string | null;
  created_at?: string | null; // <— used for sorting/filtering
};

type LatestEvent = {
  org_id: number;
  event_at: string | null;
  medium: string | null;
  status: string | null;
  notes_short: string | null;
};

type SP = Record<string, string | string[] | undefined>;

function toArray(v: string | string[] | undefined): string[] {
  if (!v) return [];
  if (Array.isArray(v)) {
    return v
      .flatMap((x) => String(x).split(","))
      .map((x) => x.trim())
      .filter(Boolean);
  }
  return String(v)
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

function firstStr(v: string | string[] | undefined): string {
  if (!v) return "";
  return Array.isArray(v) ? (v[0] ?? "") : v;
}
function isoStartOfDay(dStr: string) {
  const d = new Date(dStr + "T00:00:00");
  return d.toISOString();
}
function isoEndOfDay(dStr: string) {
  const d = new Date(dStr + "T23:59:59.999");
  return d.toISOString();
}

/* ---------- Page ---------- */
export default async function OrgsPage({
  searchParams,
}: {
  searchParams: Promise<SP> | SP;
}) {
  const sp = (await searchParams) as SP;

  // --- Auth gate ---
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Onboarding gate: must have profiles.full_name
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.full_name) {
    redirect("/onboarding");
  }

  // Membership gate: must be in team_members
  const { data: tm, error: tmErr } = await supabase
    .from("team_members")
    .select("user_id, role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (tmErr) {
    return <pre className="p-4 text-red-600">{tmErr.message}</pre>;
  }
  if (!tm) redirect("/no-access");

  // --- Read filter params ---
  const q = (typeof sp.q === "string" ? sp.q : "").trim();
  const cityParams = toArray(sp.city);
  const countryParams = toArray(sp.country);
  const sectorParams = toArray(sp.sector);
  const statusParams = toArray(sp.status).map((s) => s.toLowerCase()); // incl. "fresh"

  // NEW: date-added range
  const addedFrom = firstStr(sp.added_from).trim(); // YYYY-MM-DD
  const addedTo = firstStr(sp.added_to).trim();     // YYYY-MM-DD

  // --- Base orgs query with multi IN filters + date-added filter ---
  let orgQ = supabase
    .from("organizations")
    .select("id,name,website,city,country,sector,created_at")
    .order("created_at", { ascending: false }); // NEWEST first

  if (q) orgQ = orgQ.ilike("name", `%${q}%`);
  if (cityParams.length) orgQ = orgQ.in("city", cityParams);
  if (countryParams.length) orgQ = orgQ.in("country", countryParams);
  if (sectorParams.length) orgQ = orgQ.in("sector", sectorParams);

  // NEW: filter by created_at date range (inclusive)
  if (addedFrom) orgQ = orgQ.gte("created_at", isoStartOfDay(addedFrom));
  if (addedTo) orgQ = orgQ.lte("created_at", isoEndOfDay(addedTo));

  const { data: orgRows, error: orgErr } = await orgQ;
  if (orgErr) return <pre className="p-4 text-red-600">{orgErr.message}</pre>;

  let orgsBase: OrgBase[] = (orgRows ?? []) as OrgBase[];

  // --- Latest-event lookup for listed orgs ---
  const latestMap = new Map<number, LatestEvent>();
  const statusOptionSet = new Set<string>(); // for header list

  if (orgsBase.length) {
    const ids = orgsBase.map((o) => o.id);
    const { data: latestRows, error: latestErr } = await supabase
      .from("org_latest_event_v")
      .select("org_id,event_at,medium,status,notes_short")
      .in("org_id", ids);

    if (latestErr) {
      return <pre className="p-4 text-red-600">{latestErr.message}</pre>;
    }

    (latestRows ?? []).forEach((r: any) => {
      latestMap.set(r.org_id as number, r as LatestEvent);
      if (r.status) statusOptionSet.add(String(r.status));
    });

    // Include "Fresh" option if some orgs have no events
    const hasFresh = orgsBase.some((o) => !latestMap.get(o.id)?.event_at);
    if (hasFresh) statusOptionSet.add("Fresh");

    // Apply status filter (in-memory) if provided
    if (statusParams.length) {
      const keep = new Set(
        orgsBase
          .filter((o) => {
            const ev = latestMap.get(o.id);
            if (!ev || !ev.status) return statusParams.includes("fresh");
            return statusParams.includes(String(ev.status).toLowerCase());
          })
          .map((o) => o.id)
      );
      orgsBase = orgsBase.filter((o) => keep.has(o.id));
    }
  }

  // --- Distincts for header filters (from current set) ---
  const cities = Array.from(
    new Set(orgsBase.map((o) => o.city).filter(Boolean))
  ) as string[];
  const countries = Array.from(
    new Set(orgsBase.map((o) => o.country).filter(Boolean))
  ) as string[];
  const sectors = Array.from(
    new Set(orgsBase.map((o) => o.sector).filter(Boolean))
  ) as string[];
  const statuses = Array.from(statusOptionSet);

  // --- Build rows for client table ---
  const orgs = orgsBase.map((o) => ({
    org: { ...o, last_event_at: latestMap.get(o.id)?.event_at ?? null },
    recent: latestMap.get(o.id),
  }));

  const helloName =
    profile?.full_name ||
    (user.user_metadata?.full_name as string | undefined) ||
    (user.email ? user.email.split("@")[0] : "there");

  return (
    <>
      {/* Top greeting */}
      <div className="px-6 pt-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold">Hello, {helloName}</h1>
        <UserMenu name={profile?.full_name} email={user.email ?? null} />
      </div>

      <OrgTableClient
        orgs={orgs}
        filters={{
          selected: {
            city: cityParams,
            country: countryParams,
            sector: sectorParams,
            status: statusParams, // lowercased incl. "fresh"
          },
          options: { cities, countries, sectors, statuses },
        }}
      />
    </>
  );
}
