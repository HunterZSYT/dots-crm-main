// src/app/(crm)/orgs/analytics/page.tsx
import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";
import {
  Phone,
  Mail,
  Building2,
  Layers,
  Globe2,
  MapPin,
  Handshake,
  CalendarClock,
  ShieldX,
  Rocket,
} from "lucide-react";

/** Tables in your DB */
const ORGS_TABLE = "organizations";
const EVENTS_TABLE = "contact_history";

/* ---------------- date helpers ---------------- */
const startOfDay = (d = new Date()) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86400000);
const ym = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

type SearchParamsObj = Record<string, string | string[] | undefined>;
const getParam = (sp: SearchParamsObj, k: string, fb = "") =>
  Array.isArray(sp[k]) ? (sp[k]?.[0] ?? fb) : (sp[k] ?? fb);

/* medium helpers */
const isCall = (m?: string | null) => {
  const v = (m ?? "").toLowerCase();
  return v === "phone" || v === "call";
};
const isEmail = (m?: string | null) => (m ?? "").toLowerCase() === "email";

/* ---------------- page ---------------- */
export default async function AnalyticsPage({
  searchParams,
}: {
  // Next 15: searchParams is a Promise, so type it that way and await it
  searchParams: Promise<SearchParamsObj>;
}) {
  const sp = await searchParams;
  const preset = String(getParam(sp, "preset", "today")).toLowerCase();
  const group = String(getParam(sp, "group", "day")).toLowerCase() as
    | "day"
    | "month"
    | "year";

  // Resolve range from preset
  const todayStart = startOfDay(new Date());
  let from: Date | null = null;
  switch (preset) {
    case "today":
      from = todayStart;
      break;
    case "7d":
      from = addDays(todayStart, -6);
      break;
    case "30d":
      from = addDays(todayStart, -29);
      break;
    case "90d":
      from = addDays(todayStart, -89);
      break;
    case "365d":
      from = addDays(todayStart, -364);
      break;
    case "all":
    default:
      from = null;
  }

  const supabase = await createServerSupabase();

  /* ---------- Orgs: global counts & top sectors ---------- */
  const { data: orgsData, error: orgsErr } = await supabase
    .from(ORGS_TABLE)
    .select("id,name,sector,country,city,last_event_at")
    .limit(100000);
  if (orgsErr) throw new Error(orgsErr.message);

  const totalOrgs = orgsData.length;
  const sectorTypes = new Set(
    orgsData.map((o) => o.sector).filter(Boolean)
  ).size;
  const countryTypes = new Set(
    orgsData.map((o) => o.country).filter(Boolean)
  ).size;
  const cityTypes = new Set(orgsData.map((o) => o.city).filter(Boolean)).size;

  const sectorCounts = orgsData.reduce<Record<string, number>>((acc, o) => {
    const s = (o.sector ?? "").trim();
    if (!s) return acc;
    acc[s] = (acc[s] ?? 0) + 1;
    return acc;
  }, {});
  const sectorRows = Object.entries(sectorCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([sector, count]) => ({ sector, count }));

  /* ---------- Events: calls/emails, statuses, group-by ---------- */
  let eventsQ = supabase
    .from(EVENTS_TABLE)
    .select("event_at,medium,status,contact_id")
    .order("event_at", { ascending: false })
    .limit(100000);

  if (from) eventsQ = eventsQ.gte("event_at", from.toISOString());

  const { data: events, error: eventsErr } = await eventsQ;
  if (eventsErr) throw new Error(eventsErr.message);

  // Today metrics (from start of *today*)
  const todayISO = todayStart.toISOString();
  const callsToday = events.filter(
    (e) => isCall(e.medium) && e.event_at && e.event_at >= todayISO
  ).length;
  const emailsToday = events.filter(
    (e) => isEmail(e.medium) && e.event_at && e.event_at >= todayISO
  ).length;

  // Global status totals (all time)
  const statusTotals = events.reduce<Record<string, number>>((acc, e) => {
    const s = (e.status ?? "").toLowerCase();
    if (!s) return acc;
    acc[s] = (acc[s] ?? 0) + 1;
    return acc;
  }, {});
  const followUpsAll = statusTotals["follow_up_lead"] ?? 0;
  const meetingsAll = statusTotals["meeting_fixed"] ?? 0;
  const deadAll = statusTotals["dead_lead"] ?? 0;
  const ongoingAll = statusTotals["ongoing_project"] ?? 0;

  // Top orgs interacted within the window (count all mediums)
  const contactIds = Array.from(
    new Set(events.map((e) => e.contact_id).filter(Boolean))
  );
  let contactToOrg = new Map<number, number>();
  if (contactIds.length) {
    const { data: cs } = await supabase
      .from("contacts")
      .select("id,org_id")
      .in("id", contactIds.slice(0, 100000));
    (cs ?? []).forEach((c: any) => contactToOrg.set(c.id, c.org_id));
  }

  const orgHitCounts: Record<number, number> = {};
  for (const e of events) {
    const cid = e.contact_id as number | null;
    if (!cid) continue;
    const oid = contactToOrg.get(cid);
    if (!oid) continue;
    orgHitCounts[oid] = (orgHitCounts[oid] ?? 0) + 1;
  }

  const topOrgs = Object.entries(orgHitCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([oid, total]) => {
      const o = orgsData.find((x) => String(x.id) === String(oid));
      return { id: Number(oid), name: o?.name ?? `Org #${oid}`, total };
    });

  // Activity grouped (calls/emails) by chosen granularity
  const grouped = new Map<
    string,
    { calls: number; emails: number; total: number }
  >();
  for (const e of events) {
    if (!e.event_at) continue;
    const d = new Date(e.event_at);
    const key =
      group === "year"
        ? String(d.getFullYear())
        : group === "month"
        ? ym(d)
        : d.toISOString().slice(0, 10); // YYYY-MM-DD

    const row = grouped.get(key) ?? { calls: 0, emails: 0, total: 0 };
    if (isCall(e.medium)) row.calls++;
    if (isEmail(e.medium)) row.emails++;
    row.total++;
    grouped.set(key, row);
  }
  const groupedRows = Array.from(grouped.entries())
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([period, v]) => ({ period, ...v }));

  /* ---------- UI helpers ---------- */
  const current = new URLSearchParams();
  current.set("preset", preset);
  current.set("group", group);

  const buildHref = (next: Partial<{ preset: string; group: string }>) => {
    const sp2 = new URLSearchParams(current);
    if (next.preset) sp2.set("preset", next.preset);
    if (next.group) sp2.set("group", next.group);
    return `/orgs/analytics?${sp2.toString()}`;
  };

  const PresetButton = ({ label, val }: { label: string; val: string }) => (
    <Link
      className={`px-3 py-1 rounded-md border text-sm ${
        preset === val
          ? "bg-foreground text-background"
          : "hover:bg-muted text-foreground"
      }`}
      href={buildHref({ preset: val })}
    >
      {label}
    </Link>
  );

  const GroupButton = ({
    label,
    val,
  }: {
    label: string;
    val: "day" | "month" | "year";
  }) => (
    <Link
      className={`px-3 py-1 rounded-md border text-sm ${
        group === val
          ? "bg-foreground text-background"
          : "hover:bg-muted text-foreground"
      }`}
      href={buildHref({ group: val })}
    >
      {label}
    </Link>
  );

  /* ---------- render ---------- */
  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Global analytics
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            High-level overview of outreach and organization mix. No charts—just clean numbers.
          </p>
        </div>
        <Link href="/orgs" className="px-3 py-2 rounded-md border hover:bg-muted">
          Back to list
        </Link>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap rounded-lg border p-3 bg-background">
        <span className="text-xs font-medium px-2 py-1 rounded bg-muted">Controls</span>
        <span className="text-sm font-medium mr-1">Range:</span>
        <PresetButton label="TODAY" val="today" />
        <PresetButton label="7D" val="7d" />
        <PresetButton label="30D" val="30d" />
        <PresetButton label="90D" val="90d" />
        <PresetButton label="365D" val="365d" />
        <PresetButton label="ALL" val="all" />
        <span className="text-sm font-medium ml-3 mr-1">Group:</span>
        <GroupButton label="day" val="day" />
        <GroupButton label="month" val="month" />
        <GroupButton label="year" val="year" />
      </div>

      {/* TODAY STRIP */}
      <Section
        title="Today"
        subtle
        description="What happened from the start of the current day."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <AccentKpi
            title="Calls today"
            value={callsToday}
            icon={<Phone className="h-5 w-5" />}
            accent="from-emerald-500/15 to-emerald-500/0"
            badge="live"
          />
          <AccentKpi
            title="Emails today"
            value={emailsToday}
            icon={<Mail className="h-5 w-5" />}
            accent="from-sky-500/15 to-sky-500/0"
            badge="live"
          />
        </div>
      </Section>

      {/* GLOBAL OVERVIEW */}
      <Section
        title="Global overview"
        description="Totals across your entire workspace."
      >
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <IconKpi title="Total orgs" value={totalOrgs} icon={<Building2 className="h-5 w-5" />} />
          <IconKpi title="Sector types" value={sectorTypes} icon={<Layers className="h-5 w-5" />} />
          <IconKpi title="Country types" value={countryTypes} icon={<Globe2 className="h-5 w-5" />} />
          <IconKpi title="City types" value={cityTypes} icon={<MapPin className="h-5 w-5" />} />
          <IconKpi title="Follow-ups (all time)" value={followUpsAll} icon={<CalendarClock className="h-5 w-5" />} />
          <IconKpi title="Meetings fixed (all time)" value={meetingsAll} icon={<Handshake className="h-5 w-5" />} />
          <IconKpi title="Dead leads (all time)" value={deadAll} icon={<ShieldX className="h-5 w-5" />} />
          <IconKpi title="Ongoing projects (all time)" value={ongoingAll} icon={<Rocket className="h-5 w-5" />} />
        </div>
      </Section>

      {/* Sectors table */}
      <Section title="Most used sectors (by org count)">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/30">
              <th className="text-left py-2 pl-2 rounded-l">Sector</th>
              <th className="text-right py-2 w-24 pr-2 rounded-r">Orgs</th>
            </tr>
          </thead>
          <tbody>
            {sectorRows.map((r) => (
              <tr key={r.sector} className="border-b hover:bg-muted/20">
                <td className="py-2 pl-2">{r.sector}</td>
                <td className="py-2 text-right pr-2">{r.count}</td>
              </tr>
            ))}
            {sectorRows.length === 0 && (
              <tr>
                <td colSpan={2} className="py-3 text-muted-foreground">
                  No data.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Section>

      {/* Top orgs */}
      <Section title={`Top orgs interacted with (${preset.toUpperCase()})`}>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/30">
              <th className="text-left py-2 pl-2 rounded-l">Organization</th>
              <th className="text-right py-2 w-24 pr-2 rounded-r">Total</th>
            </tr>
          </thead>
          <tbody>
            {topOrgs.map((o) => (
              <tr key={o.id} className="border-b hover:bg-muted/20">
                <td className="py-2 pl-2">{o.name}</td>
                <td className="py-2 text-right pr-2">{o.total}</td>
              </tr>
            ))}
            {topOrgs.length === 0 && (
              <tr>
                <td colSpan={2} className="py-3 text-muted-foreground">
                  No interactions in range.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Section>

      {/* Activity grouped */}
      <Section title={`Activity by ${group}`}>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/30">
              <th className="text-left py-2 pl-2 rounded-l">Period</th>
              <th className="text-right py-2 w-24">Calls</th>
              <th className="text-right py-2 w-24">Emails</th>
              <th className="text-right py-2 w-24 pr-2 rounded-r">Total</th>
            </tr>
          </thead>
          <tbody>
            {groupedRows.map((r) => (
              <tr key={r.period} className="border-b hover:bg-muted/20">
                <td className="py-2 pl-2">{r.period}</td>
                <td className="py-2 text-right">{r.calls}</td>
                <td className="py-2 text-right">{r.emails}</td>
                <td className="py-2 text-right pr-2">{r.total}</td>
              </tr>
            ))}
            {groupedRows.length === 0 && (
              <tr>
                <td colSpan={4} className="py-3 text-muted-foreground">
                  No activity in range.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Section>
    </div>
  );
}

/* --------------- UI bits --------------- */
function IconKpi({
  title,
  value,
  icon,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border p-3 bg-card/60 backdrop-blur-sm hover:shadow-sm transition-shadow">
      <div className="flex items-center justify-between">
        <div className="text-xs text-muted-foreground">{title}</div>
        <div className="p-1.5 rounded-md bg-muted text-muted-foreground">{icon}</div>
      </div>
      <div className="text-2xl font-semibold mt-1">{value}</div>
    </div>
  );
}

function AccentKpi({
  title,
  value,
  icon,
  accent,
  badge,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  accent: string; // e.g. "from-emerald-500/15 to-emerald-500/0"
  badge?: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-lg border p-4 bg-card/60 backdrop-blur-sm hover:shadow-sm transition-shadow">
      <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${accent}`} />
      <div className="relative flex items-start justify-between">
        <div>
          <div className="text-xs text-muted-foreground flex items-center gap-2">
            <span>{title}</span>
            {badge && (
              <span className="px-1.5 py-0.5 rounded bg-foreground/10 text-[10px] uppercase tracking-wide">
                {badge}
              </span>
            )}
          </div>
          <div className="text-3xl font-semibold mt-1">{value}</div>
        </div>
        <div className="p-2 rounded-md bg-background/80 border text-muted-foreground">
          {icon}
        </div>
      </div>
    </div>
  );
}

function Section({
  title,
  description,
  children,
  subtle,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  subtle?: boolean;
}) {
  return (
    <section
      className={`rounded-lg border ${
        subtle ? "bg-background" : "bg-card/40 backdrop-blur-sm"
      }`}
    >
      <div className="px-3 py-2 border-b flex items-center justify-between">
        <div>
          <div className="text-sm font-medium">{title}</div>
          {description && (
            <div className="text-xs text-muted-foreground">{description}</div>
          )}
        </div>
      </div>
      <div className="p-3">{children}</div>
    </section>
  );
}
