"use client";

import { useState, use } from "react";
import useSWR from "swr";
import { C, eClr, init, fmtS } from "@/lib/colors";
import { fetcher } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import CallTable from "@/components/calls/CallTable";
import CallPanel from "@/components/calls/CallPanel";
import type { Employee, EmployeeAnalytics, Call, Paginated } from "@callflow/shared-types";

type Period = "today" | "yesterday" | "week" | "month" | "last_month" | "all";

const PERIODS: { key: Period; label: string }[] = [
  { key: "today",      label: "Today" },
  { key: "yesterday",  label: "Yesterday" },
  { key: "week",       label: "Last 7 Days" },
  { key: "month",      label: "This Month" },
  { key: "last_month", label: "Last Month" },
  { key: "all",        label: "All Time" },
];

const PAGE_SIZE = 25;

function BarChart({ data, name }: {
  data: { day: string; inbound: number; outbound: number }[];
  name: string;
}) {
  const max   = Math.max(...data.flatMap(d => [d.inbound, d.outbound]), 1);
  const H     = 150;
  const barW  = 14;
  const gap   = 6;
  const groupW = 2 * barW + gap;
  const colW   = groupW + 18;
  const svgW   = data.length * colW;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
        <div>
          <p style={{ margin: "0 0 3px", fontSize: 15, fontWeight: 700, color: C.text }}>Daily Breakdown</p>
          <p style={{ margin: 0, fontSize: 13, color: C.muted }}>Weekly call distribution for {name}</p>
        </div>
        <div style={{ display: "flex", gap: 14 }}>
          {[{ label: "Inbound", color: C.orange }, { label: "Outbound", color: C.green }].map(l => (
            <div key={l.label} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div style={{ width: 10, height: 10, borderRadius: 2, background: l.color }} />
              <span style={{ fontSize: 13, color: C.muted, fontWeight: 500 }}>{l.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ overflowX: "auto" }}>
        <svg width={svgW} height={H + 32} style={{ display: "block", minWidth: "100%" }}>
          {[0.25, 0.5, 0.75, 1].map(f => (
            <g key={f}>
              <line x1={0} y1={(1 - f) * H} x2={svgW} y2={(1 - f) * H} stroke={C.border} strokeWidth={0.5} strokeDasharray="3,3" />
              <text x={0} y={(1 - f) * H - 3} fontSize={9} fill={C.muted}>{Math.round(max * f)}</text>
            </g>
          ))}
          {data.map((d, i) => {
            const gx = i * colW + 9;
            return (
              <g key={i}>
                <rect x={gx} y={H - (d.inbound / max) * H} width={barW} height={(d.inbound / max) * H} rx={4} fill={C.orange} opacity={0.85} />
                <rect x={gx + barW + gap} y={H - (d.outbound / max) * H} width={barW} height={(d.outbound / max) * H} rx={4} fill={C.green} opacity={0.85} />
                <text x={gx + groupW / 2} y={H + 18} fontSize={11} fill={C.muted} textAnchor="middle">{d.day}</text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export default function EmployeePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { id: myId, isOwner } = useAuth();
  const effectiveId = isOwner ? id : myId;

  const [period,         setPeriod]         = useState<Period>("today");
  const [page,           setPage]           = useState(1);
  const [selectedCallId, setSelectedCallId] = useState<string | null>(null);

  const { data: employee } = useSWR<Employee>(`/employees/${effectiveId}`, fetcher);
  const { data: analytics } = useSWR<EmployeeAnalytics>(
    `/employees/${effectiveId}/analytics?period=${period}`,
    fetcher
  );

  const callQuery = (() => {
    const p = new URLSearchParams();
    p.set("limit",       String(PAGE_SIZE));
    p.set("offset",      String((page - 1) * PAGE_SIZE));
    p.set("employee_id", effectiveId);
    p.set("is_misc",     "false");
    return `/calls?${p.toString()}`;
  })();

  const { data: callsData, isLoading } = useSWR<Paginated<Call>>(callQuery, fetcher, { keepPreviousData: true });

  if (!employee) return <p style={{ color: C.muted, fontSize: 14 }}>Loading…</p>;

  const clr = eClr(employee.color_index);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>

      {/* Header */}
      <div style={{
        display: "flex", alignItems: "flex-end", justifyContent: "space-between",
        flexWrap: "wrap", gap: 12,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{
            width: 52, height: 52, borderRadius: 16, flexShrink: 0,
            background: clr.bg, border: `2px solid ${clr.br}`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 20, fontWeight: 800, color: clr.t,
          }}>
            {init(employee.name)}
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700, color: C.text, letterSpacing: -0.5 }}>
              {employee.name}
            </h1>
            <p style={{ margin: "3px 0 0", fontSize: 14, color: C.muted }}>Agent Dashboard</p>
          </div>
        </div>

        {/* Period picker */}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {PERIODS.map((p) => {
            const isA = p.key === period;
            return (
              <button key={p.key} onClick={() => setPeriod(p.key)} style={{
                padding: "8px 16px", borderRadius: 20, border: `1px solid ${isA ? C.orange : C.border}`,
                background: isA ? C.orange : "transparent", color: isA ? "#fff" : C.muted,
                fontWeight: isA ? 700 : 500, fontSize: 14, cursor: "pointer", transition: "all 0.15s",
              }}>{p.label}</button>
            );
          })}
        </div>
      </div>

      {/* Stat cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12 }}>
        {[
          { label: "Total Calls",  value: analytics?.total_calls ?? "—",                       sub: "In selected range", icon: "📞", accent: C.orange },
          { label: "Inbound",      value: analytics?.inbound ?? "—",                            sub: "Answered",          icon: "📥", accent: C.green },
          { label: "Outbound",     value: analytics?.outbound ?? "—",                           sub: "Dialed",            icon: "📤", accent: C.teal },
          { label: "Avg Duration", value: analytics ? fmtS(analytics.avg_duration_secs) : "—", sub: "Per call",          icon: "⏱", accent: C.blue },
        ].map((s) => (
          <div key={s.label} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: "18px 20px", boxShadow: C.shadow }}>
            <p style={{ margin: "0 0 8px", fontSize: 11, color: C.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.8 }}>{s.label}</p>
            <p style={{ margin: 0, fontSize: 30, fontWeight: 700, color: s.accent, letterSpacing: -0.5, lineHeight: 1 }}>{s.value}</p>
            <p style={{ margin: "6px 0 0", fontSize: 12, color: C.muted }}>{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Daily breakdown */}
      {analytics?.daily_breakdown && analytics.daily_breakdown.length > 0 && (
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, padding: "24px 28px", boxShadow: C.shadow }}>
          <BarChart data={analytics.daily_breakdown} name={employee.name.split(" ")[0]} />
        </div>
      )}

      {/* Call history */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 4px", marginBottom: 14 }}>
          <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: C.text }}>
            {employee.name.split(" ")[0]}&apos;s Call History
          </p>
          <span style={{ fontSize: 13, color: C.muted }}>{callsData?.total ?? "—"} calls</span>
        </div>

        {isLoading && !callsData ? (
          <p style={{ color: C.muted, fontSize: 14 }}>Loading…</p>
        ) : (
          <CallTable
            calls={callsData?.data ?? []}
            total={callsData?.total ?? 0}
            page={page}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            onSelect={(call) => setSelectedCallId(id => id === call.id ? null : call.id)}
            selectedId={selectedCallId ?? undefined}
          />
        )}
      </div>

      <CallPanel callId={selectedCallId} onClose={() => setSelectedCallId(null)} />
    </div>
  );
}
