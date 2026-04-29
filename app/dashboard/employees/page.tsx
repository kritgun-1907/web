"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { C, eClr, init, fmtS } from "@/lib/colors";
import { fetcher } from "@/lib/api";
import CallFilters, { CallFilterState, buildLineIcParam } from "@/components/calls/CallFilters";
import CallTable from "@/components/calls/CallTable";
import CallPanel from "@/components/calls/CallPanel";
import type { Employee, Call, Paginated } from "@callflow/shared-types";

const PAGE_SIZE = 25;

interface EmployeeAnalytics {
  total_calls: number;
  avg_duration_secs: number;
  daily_breakdown: { day: string; inbound: number; outbound: number }[];
}

// ── Mini bar chart ────────────────────────────────────────────────────────────
function MiniBar({ data }: { data: { inbound: number; outbound: number }[] }) {
  const max = Math.max(...data.flatMap(d => [d.inbound, d.outbound]), 1);
  const H = 28;
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 2, height: H }}>
      {data.map((d, i) => (
        <div key={i} style={{ display: "flex", flexDirection: "column-reverse", alignItems: "center", gap: 1 }}>
          <div style={{
            width: 5, borderRadius: 2,
            background: C.orange + "cc",
            height: Math.max(Math.round((d.outbound / max) * H * 0.9), d.outbound > 0 ? 2 : 0),
          }} />
          <div style={{
            width: 5, borderRadius: 2,
            background: C.green + "cc",
            height: Math.max(Math.round((d.inbound / max) * H * 0.9), d.inbound > 0 ? 2 : 0),
          }} />
        </div>
      ))}
    </div>
  );
}

// ── Employee chip ─────────────────────────────────────────────────────────────
function EmployeeChip({ emp, onClick }: { emp: Employee; onClick: () => void }) {
  const clr = eClr(emp.color_index);
  const { data } = useSWR<EmployeeAnalytics>(`/employees/${emp.id}/analytics?period=week`, fetcher);

  const totalCalls = data?.total_calls ?? null;
  const avgSecs    = data?.avg_duration_secs ?? null;
  const daily      = data?.daily_breakdown ?? [];

  return (
    <button
      onClick={onClick}
      style={{
        display: "flex", alignItems: "center", gap: 14,
        padding: "16px 20px", borderRadius: 16,
        border: `1px solid ${C.border}`,
        background: C.card,
        cursor: "pointer", flexShrink: 0,
        boxShadow: C.shadow,
        transition: "all 0.15s",
        minWidth: 220,
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = clr.br;
        e.currentTarget.style.boxShadow = C.shadowMd;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = C.border;
        e.currentTarget.style.boxShadow = C.shadow;
      }}
    >
      {/* Avatar */}
      <div style={{
        width: 44, height: 44, borderRadius: 12, flexShrink: 0,
        background: clr.bg, border: `1px solid ${clr.br}`,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 15, fontWeight: 800, color: clr.t,
      }}>
        {init(emp.name)}
      </div>

      {/* Info */}
      <div style={{ textAlign: "left", flex: 1, minWidth: 0 }}>
        <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: C.text, whiteSpace: "nowrap" }}>
          {emp.name.split(" ")[0]}
        </p>
        <p style={{ margin: "2px 0 0", fontSize: 12, color: C.muted, whiteSpace: "nowrap" }}>
          {totalCalls !== null
            ? `${totalCalls} calls · avg ${avgSecs ? fmtS(avgSecs) : "—"}`
            : "View analytics →"}
        </p>
      </div>

      {/* Mini bar chart */}
      {daily.length > 0 && <MiniBar data={daily} />}
    </button>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
const EMPTY_FILTERS: CallFilterState = {
  search: "", direction: "", employeeId: "", dateFrom: "", dateTo: "", lineOrIc: "",
};

export default function EmployeesPage() {
  const router = useRouter();
  const { data: employees } = useSWR<Employee[]>("/employees", fetcher);
  const [filters, setFilters]         = useState<CallFilterState>(EMPTY_FILTERS);
  const [page, setPage]               = useState(1);
  const [selectedId, setSelectedId]   = useState<string | null>(null);

  const activeEmps = (employees ?? []).filter(e => e.status === "active");

  const query = (() => {
    const p = new URLSearchParams();
    p.set("limit",  String(PAGE_SIZE));
    p.set("offset", String((page - 1) * PAGE_SIZE));
    p.set("is_misc", "false");
    if (filters.search)     p.set("search",      filters.search);
    if (filters.direction)  p.set("direction",   filters.direction);
    if (filters.employeeId) p.set("employee_id", filters.employeeId);
    if (filters.dateFrom)   p.set("date_from",   filters.dateFrom);
    if (filters.dateTo)     p.set("date_to",     filters.dateTo);
    const lic = buildLineIcParam(filters.lineOrIc);
    if (lic.line_number)    p.set("line_number",   lic.line_number);
    if (lic.intercom_code)  p.set("intercom_code", lic.intercom_code);
    return `/calls?${p.toString()}`;
  })();

  const { data: callsData, isLoading } = useSWR<Paginated<Call>>(query, fetcher, { keepPreviousData: true });

  const handleFilterChange = useCallback((partial: Partial<CallFilterState>) => {
    setFilters(f => ({ ...f, ...partial }));
    setPage(1);
  }, []);

  const handleSelect = useCallback((call: Call) => {
    setSelectedId(id => id === call.id ? null : call.id);
  }, []);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Header */}
      <div>
        <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700, color: C.text, letterSpacing: -0.5 }}>Employees</h1>
        <p style={{ margin: "5px 0 0", fontSize: 15, color: C.muted }}>Team performance and individual analytics</p>
      </div>

      {/* Agent chips */}
      <div style={{ display: "flex", gap: 12, overflowX: "auto", paddingBottom: 2 }}>
        {/* All Agents */}
        <button
          onClick={() => { setFilters(EMPTY_FILTERS); setPage(1); }}
          style={{
            display: "flex", alignItems: "center", gap: 14,
            padding: "16px 20px", borderRadius: 16,
            border: `1px solid ${C.border}`,
            background: C.card,
            cursor: "pointer", flexShrink: 0,
            boxShadow: C.shadow, transition: "all 0.15s",
            minWidth: 180,
          }}
        >
          <div style={{
            width: 44, height: 44, borderRadius: 12, flexShrink: 0,
            background: "rgba(100,95,90,0.10)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 15, fontWeight: 800, color: C.muted,
          }}>A↕</div>
          <div style={{ textAlign: "left" }}>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: C.text }}>All Agents</p>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: C.muted }}>
              {callsData ? `${callsData.total} total calls` : "—"}
            </p>
          </div>
        </button>

        {activeEmps.map((emp) => (
          <EmployeeChip
            key={emp.id}
            emp={emp}
            onClick={() => router.push(`/dashboard/employees/${emp.id}`)}
          />
        ))}
      </div>

      {/* Always-visible filter bar */}
      <CallFilters filters={filters} onChange={handleFilterChange} />

      {/* Call table */}
      {isLoading && !callsData ? (
        <div style={{ padding: 48, textAlign: "center", color: C.muted, fontSize: 14 }}>
          Loading…
        </div>
      ) : (
        <CallTable
          calls={callsData?.data ?? []}
          total={callsData?.total ?? 0}
          page={page}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          onSelect={handleSelect}
          selectedId={selectedId ?? undefined}
        />
      )}

      <CallPanel callId={selectedId} onClose={() => setSelectedId(null)} />
    </div>
  );
}
