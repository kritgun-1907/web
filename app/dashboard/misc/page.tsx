"use client";

import { useState, useCallback } from "react";
import useSWR from "swr";
import { C, fmtS } from "@/lib/colors";
import { fetcher } from "@/lib/api";
import CallFilters, { CallFilterState, buildLineIcParam } from "@/components/calls/CallFilters";
import CallTable from "@/components/calls/CallTable";
import CallPanel from "@/components/calls/CallPanel";
import StatCard from "@/components/ui/StatCard";
import type { Call, Paginated, MiscStats } from "@callflow/shared-types";

const PAGE_SIZE = 25;

function buildQuery(filters: CallFilterState, page: number): string {
  const p = new URLSearchParams();
  p.set("limit",  String(PAGE_SIZE));
  p.set("offset", String((page - 1) * PAGE_SIZE));
  p.set("is_misc", "true");
  if (filters.search)     p.set("search",      filters.search);
  if (filters.direction)  p.set("direction",   filters.direction);
  if (filters.employeeId) p.set("employee_id", filters.employeeId);
  if (filters.dateFrom)   p.set("date_from",   filters.dateFrom);
  if (filters.dateTo)     p.set("date_to",     filters.dateTo);
  const lic = buildLineIcParam(filters.lineOrIc);
  if (lic.line_number)    p.set("line_number",   lic.line_number);
  if (lic.intercom_code)  p.set("intercom_code", lic.intercom_code);
  return `/calls?${p.toString()}`;
}

const EMPTY_FILTERS: CallFilterState = {
  search: "", direction: "", employeeId: "", dateFrom: "", dateTo: "", lineOrIc: "",
};


export default function MiscPage() {
  const [filters, setFilters]       = useState<CallFilterState>(EMPTY_FILTERS);
  const [page, setPage]             = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const query = buildQuery(filters, page);
  const { data, isLoading } = useSWR<Paginated<Call>>(query, fetcher, { keepPreviousData: true });
  const { data: stats } = useSWR<MiscStats>("/calls/misc/stats", fetcher);

  const handleFilterChange = useCallback((partial: Partial<CallFilterState>) => {
    setFilters((f) => ({ ...f, ...partial }));
    setPage(1);
  }, []);

  const handleSelect = useCallback((call: Call) => {
    setSelectedId((id) => (id === call.id ? null : call.id));
  }, []);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

      {/* Page header */}
      <div>
        <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700, color: C.text, letterSpacing: -0.5 }}>Misc Calls</h1>
        <p style={{ margin: "5px 0 0", fontSize: 15, color: C.muted }}>
          Disconnected, no-response, and short calls under 10 secs — excluded from all analytics
        </p>
      </div>

      {/* Stats bar */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16 }}>
        <StatCard
          label="Total Misc"
          value={stats?.total ?? "—"}
          icon="📋"
        />
        <StatCard
          label="Avg Duration"
          value={stats ? fmtS(stats.avg_duration_secs) : "—"}
          icon="⏱"
          accent={C.blue}
        />
        <StatCard
          label="Disconnected"
          value={stats?.disconnected_count ?? "—"}
          icon="📵"
          accent={C.red}
        />
        <StatCard
          label="No Response"
          value={stats?.no_response_count ?? "—"}
          icon="🔇"
          accent={C.muted}
        />
      </div>

      {/* Filters */}
      <CallFilters filters={filters} onChange={handleFilterChange} />

      {/* Table */}
      {isLoading && !data ? (
        <div style={{ padding: 48, textAlign: "center", color: C.muted, fontSize: 14 }}>
          Loading…
        </div>
      ) : (
        <CallTable
          calls={data?.data ?? []}
          total={data?.total ?? 0}
          page={page}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          onSelect={handleSelect}
          selectedId={selectedId ?? undefined}
        />
      )}

      {/* Detail panel */}
      <CallPanel
        callId={selectedId}
        onClose={() => setSelectedId(null)}
      />
    </div>
  );
}
