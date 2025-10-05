// src/app/(crm)/orgs/OrgTableClient.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { createClient } from "@/lib/supabase/client";

import FilterHead from "./FilterHead";
import OrgRow from "./OrgRow";
import BulkUploadDialog from "./bulk-upload/BulkUploadDialog";
import AddOrgDialog from "./AddOrgDialog";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/* ---------- Types ---------- */

type Org = {
  id: number;
  name: string;
  website: string | null;
  city: string | null;
  country: string | null;
  sector: string | null;
  last_event_at: string | null;
};

type LatestEvent = {
  org_id: number;
  event_at: string | null;
  medium: string | null;
  status: string | null;
  notes_short: string | null;
};

type Row = { org: Org; recent?: LatestEvent };

type FiltersPayload = {
  selected: {
    city?: string[] | string;
    country?: string[] | string;
    sector?: string[] | string;
    status?: string[] | string;
  };
  options: {
    cities?: string[];
    countries?: string[];
    sectors?: string[];
    statuses?: string[];
  };
};

function toArr(v?: string[] | string | null): string[] {
  if (!v) return [];
  return Array.isArray(v) ? v : [v];
}

/* ---------- Component ---------- */

export default function OrgTableClient({
  orgs,
  filters,
}: {
  orgs: Row[];
  filters: FiltersPayload;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();

  /* ---------- Search bar (URL-synced) ---------- */
  const [search, setSearch] = useState<string>(searchParams.get("q") ?? "");
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setSearch(searchParams.get("q") ?? "");
  }, [searchParams]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement &&
        (document.activeElement as HTMLElement).tagName !== "INPUT" &&
        (document.activeElement as HTMLElement).tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const applyParams = (update: (p: URLSearchParams) => void) => {
    const params = new URLSearchParams(searchParams.toString());
    update(params);
    const url = params.toString() ? `/orgs?${params.toString()}` : `/orgs`;
    router.replace(url);
    router.refresh();
  };

  const applySearch = (value: string) =>
    applyParams((params) => {
      if (value.trim()) params.set("q", value.trim());
      else params.delete("q");
    });

  const onChangeSearch = (v: string) => {
    setSearch(v);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => applySearch(v), 300);
  };
  const onSubmitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    applySearch(search);
  };
  const onClearSearch = () => {
    setSearch("");
    if (debounceRef.current) clearTimeout(debounceRef.current);
    applySearch("");
    inputRef.current?.focus();
  };

  /* ---------- Bulk delete UX ---------- */
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  const visibleIds = useMemo(() => orgs.map((r) => r.org.id), [orgs]);

  const allSelectedOnPage = useMemo(
    () => visibleIds.length > 0 && visibleIds.every((id) => selectedIds.has(id)),
    [visibleIds, selectedIds]
  );
  const someSelectedOnPage = useMemo(
    () => visibleIds.some((id) => selectedIds.has(id)) && !allSelectedOnPage,
    [visibleIds, selectedIds, allSelectedOnPage]
  );

  const headerCheckboxRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (headerCheckboxRef.current) {
      headerCheckboxRef.current.indeterminate = someSelectedOnPage;
    }
  }, [someSelectedOnPage]);

  const toggleRow = (id: number, checked?: boolean) =>
    setSelectedIds((s) => {
      const n = new Set(s);
      const next = checked ?? !n.has(id);
      if (next) n.add(id);
      else n.delete(id);
      return n;
    });

  const toggleAllOnPage = (checked: boolean) =>
    setSelectedIds((s) => {
      const n = new Set(s);
      if (checked) visibleIds.forEach((id) => n.add(id));
      else visibleIds.forEach((id) => n.delete(id));
      return n;
    });

  const exitSelect = () => {
    setSelectedIds(new Set());
    setSelectMode(false);
  };

  const deleteSelected = async () => {
    if (!selectedIds.size) return;
    if (!confirm(`Delete ${selectedIds.size} organization(s)? This cannot be undone.`)) return;

    const ids = Array.from(selectedIds);
    const { error } = await supabase.from("organizations").delete().in("id", ids);
    if (error) {
      alert(error.message);
      return;
    }
    exitSelect();
    router.refresh();
  };

  /* ---------- Filters normalization ---------- */
  const statusOptions = filters.options.statuses ?? [];
  const statusSelected = useMemo(() => {
    const wanted = toArr(filters.selected.status).map(String);
    if (!wanted.length) return wanted;
    return wanted
      .map((v) => statusOptions.find((o) => o.toLowerCase() === v.toLowerCase()) ?? v)
      .filter(Boolean);
  }, [filters.selected.status, statusOptions]);

  const citySelected = toArr(filters.selected.city);
  const countrySelected = toArr(filters.selected.country);
  const sectorSelected = toArr(filters.selected.sector);

  /* ---------- Download CSV ---------- */
  const onDownloadCSV = () => {
    const q = searchParams?.toString() ?? "";
    window.location.href = q ? `/api/orgs/export?${q}` : `/api/orgs/export`;
  };

  /* ---------- Date added filter dialog ---------- */
  const [openDate, setOpenDate] = useState(false);
  const [from, setFrom] = useState<string>(searchParams.get("added_from") ?? "");
  const [to, setTo] = useState<string>(searchParams.get("added_to") ?? "");

  useEffect(() => {
    setFrom(searchParams.get("added_from") ?? "");
    setTo(searchParams.get("added_to") ?? "");
  }, [searchParams]);

  const applyDateFilter = () => {
    applyParams((params) => {
      if (from) params.set("added_from", from);
      else params.delete("added_from");
      if (to) params.set("added_to", to);
      else params.delete("added_to");
    });
    setOpenDate(false);
  };
  const clearDateFilter = () => {
    setFrom("");
    setTo("");
    applyParams((params) => {
      params.delete("added_from");
      params.delete("added_to");
    });
    setOpenDate(false);
  };

  return (
    <div className="p-6 space-y-4">
      {/* header: search + actions */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        {/* Search bar */}
        <form onSubmit={onSubmitSearch} className="relative w-full md:max-w-sm">
          <Input
            ref={inputRef}
            value={search}
            onChange={(e) => onChangeSearch(e.currentTarget.value)}
            placeholder='Search organizations (press "/" to focus)'
            aria-label="Search organizations by name"
            className="pr-20"
          />
          <div className="pointer-events-none absolute inset-y-0 right-1 flex items-center gap-1">
            {search ? (
              <button
                type="button"
                onClick={onClearSearch}
                className="pointer-events-auto rounded px-2 py-1 text-xs text-muted-foreground hover:bg-muted"
                aria-label="Clear search"
              >
                Clear
              </button>
            ) : null}
            <button
              type="submit"
              className="pointer-events-auto rounded px-2 py-1 text-xs hover:bg-muted"
              aria-label="Search"
            >
              Go
            </button>
          </div>
        </form>

        {/* actions */}
        <div className="flex items-center justify-end gap-2">
          <Button asChild variant="secondary">
            <Link href="/orgs/analytics">Analytics</Link>
          </Button>

          <AddOrgDialog />

          <BulkUploadDialog onImported={() => router.refresh()} />

          <Button variant="outline" onClick={onDownloadCSV}>
            Download CSV
          </Button>

          {!selectMode ? (
            <Button variant="secondary" onClick={() => setSelectMode(true)}>
              Bulk delete
            </Button>
          ) : (
            <>
              <Button variant="secondary" onClick={exitSelect}>
                Exit select
              </Button>
              <Button
                variant="destructive"
                onClick={deleteSelected}
                disabled={selectedIds.size === 0}
              >
                Delete selected ({selectedIds.size})
              </Button>
            </>
          )}
        </div>
      </div>

      {/* table wrapper */}
      <div className="overflow-x-auto">
        <Table className="w-full table-fixed">
          <colgroup>
            <col />
            <col style={{ width: 280 }} />
            <col style={{ width: 120 }} />
            <col style={{ width: 200 }} />
            <col style={{ width: 160 }} />
            <col style={{ width: 100 }} />
            <col style={{ width: 360 }} />
            <col style={{ width: 130 }} />
          </colgroup>

          <TableHeader>
            <TableRow>
              {selectMode && (
                <TableHead className="w-10">
                  <input
                    ref={headerCheckboxRef}
                    aria-label="Select all rows on this page"
                    type="checkbox"
                    checked={allSelectedOnPage}
                    onChange={(e) => toggleAllOnPage(e.currentTarget.checked)}
                  />
                </TableHead>
              )}

              <TableHead className="w-64 md:w-[280px] whitespace-nowrap">
                <div className="inline-flex items-center gap-2">
                  <span>Org name</span>
                  {/* NEW: Date added range filter */}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-xs"
                    onClick={() => setOpenDate(true)}
                    title="Filter by date added"
                  >
                    Date added
                  </Button>
                </div>
              </TableHead>

              <TableHead className="whitespace-nowrap">Website</TableHead>

              <TableHead className="hidden md:table-cell whitespace-nowrap">
                <div className="inline-flex items-center gap-1">
                  <span>City</span>
                  <FilterHead
                    label="City"
                    param="city"
                    options={filters.options.cities ?? []}
                    selected={citySelected}
                    allLabel="All cities"
                  />
                </div>
              </TableHead>

              <TableHead className="hidden lg:table-cell whitespace-nowrap">
                <div className="inline-flex items-center gap-1">
                  <span>Country</span>
                  <FilterHead
                    label="Country"
                    param="country"
                    options={filters.options.countries ?? []}
                    selected={countrySelected}
                    allLabel="All countries"
                  />
                </div>
              </TableHead>

              <TableHead className="hidden xl:table-cell whitespace-nowrap">
                <div className="inline-flex items-center gap-1">
                  <span>Sector</span>
                  <FilterHead
                    label="Sector"
                    param="sector"
                    options={filters.options.sectors ?? []}
                    selected={sectorSelected}
                    allLabel="All sectors"
                  />
                </div>
              </TableHead>

              <TableHead className="hidden md:table-cell whitespace-nowrap">
                <div className="inline-flex items-center gap-1">
                  <span>Status</span>
                  <FilterHead
                    label="Status"
                    param="status"
                    options={statusOptions}
                    selected={statusSelected}
                    allLabel="All status"
                  />
                </div>
              </TableHead>

              <TableHead className="hidden lg:table-cell whitespace-nowrap">
                Recent events
              </TableHead>

              <TableHead className="text-right whitespace-nowrap">Contacts DB</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {orgs.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={selectMode ? 9 : 8}
                  className="text-center text-sm text-muted-foreground"
                >
                  No organizations found.
                </TableCell>
              </TableRow>
            ) : (
              orgs.map(({ org, recent }) => (
                <OrgRow
                  key={org.id}
                  org={org}
                  recent={recent}
                  selectMode={selectMode}
                  selected={selectedIds.has(org.id)}
                  onSelectChange={(checked) => toggleRow(org.id, checked)}
                />
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Date range dialog */}
      <Dialog open={openDate} onOpenChange={setOpenDate}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Filter by date added</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">From</label>
              <Input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.currentTarget.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">To</label>
              <Input
                type="date"
                value={to}
                onChange={(e) => setTo(e.currentTarget.value)}
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <Button variant="secondary" onClick={clearDateFilter}>
              Clear
            </Button>
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={() => setOpenDate(false)}>
                Cancel
              </Button>
              <Button onClick={applyDateFilter}>Apply</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
