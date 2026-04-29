"use client";

import { C } from "@/lib/colors";
import { useAuth } from "@/hooks/useAuth";
import useSWR from "swr";
import { fetcher } from "@/lib/api";
import type { Employee, Line, Intercom } from "@callflow/shared-types";

export interface CallFilterState {
  search:     string;
  direction:  "inbound" | "outbound" | "";
  employeeId: string;
  dateFrom:   string;
  dateTo:     string;
  lineOrIc:   string;   // "L:Line 1" | "I:IC-01" | ""
}

interface Props {
  filters: CallFilterState;
  onChange: (f: Partial<CallFilterState>) => void;
}

const inputStyle: React.CSSProperties = {
  padding: "8px 12px",
  background: C.card,
  border: `1px solid ${C.border}`,
  borderRadius: 10,
  fontSize: 13,
  color: C.text,
  outline: "none",
};

const labelStyle: React.CSSProperties = {
  fontSize: 11, fontWeight: 700,
  color: C.muted, textTransform: "uppercase",
  letterSpacing: 0.8, marginBottom: 4, display: "block",
};

export function buildLineIcParam(lineOrIc: string): { line_number?: string; intercom_code?: string } {
  if (!lineOrIc) return {};
  if (lineOrIc.startsWith("L:")) return { line_number: lineOrIc.slice(2) };
  if (lineOrIc.startsWith("I:")) return { intercom_code: lineOrIc.slice(2) };
  return {};
}

export default function CallFilters({ filters, onChange }: Props) {
  const { isOwner } = useAuth();
  const { data: employees } = useSWR<Employee[]>(isOwner ? "/employees" : null, fetcher);
  const { data: lines }     = useSWR<Line[]>("/lines", fetcher);
  const { data: intercoms } = useSWR<Intercom[]>("/intercoms", fetcher);

  const hasFilter = filters.search || filters.direction || filters.employeeId ||
                    filters.dateFrom || filters.dateTo || filters.lineOrIc;

  return (
    <div style={{
      display: "flex", alignItems: "flex-end", gap: 12, flexWrap: "wrap",
      padding: "16px 20px",
      background: C.card,
      border: `1px solid ${C.border}`,
      borderRadius: 16,
    }}>

      {/* Search */}
      <div style={{ flex: "1 1 200px" }}>
        <label style={labelStyle}>Search</label>
        <input
          type="text"
          placeholder="Name, phone…"
          value={filters.search}
          onChange={(e) => onChange({ search: e.target.value })}
          style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
        />
      </div>

      {/* Date from */}
      <div>
        <label style={labelStyle}>From</label>
        <input
          type="date"
          value={filters.dateFrom}
          onChange={(e) => onChange({ dateFrom: e.target.value })}
          style={inputStyle}
        />
      </div>

      {/* Date to */}
      <div>
        <label style={labelStyle}>To</label>
        <input
          type="date"
          value={filters.dateTo}
          onChange={(e) => onChange({ dateTo: e.target.value })}
          style={inputStyle}
        />
      </div>

      {/* Direction */}
      <div>
        <label style={labelStyle}>Direction</label>
        <select
          value={filters.direction}
          onChange={(e) => onChange({ direction: e.target.value as CallFilterState["direction"] })}
          style={inputStyle}
        >
          <option value="">All</option>
          <option value="inbound">Inbound</option>
          <option value="outbound">Outbound</option>
        </select>
      </div>

      {/* Combined Line / IC */}
      <div>
        <label style={labelStyle}>Line / IC</label>
        <select
          value={filters.lineOrIc}
          onChange={(e) => onChange({ lineOrIc: e.target.value })}
          style={inputStyle}
        >
          <option value="">All Lines & ICs</option>
          {(lines ?? []).length > 0 && (
            <optgroup label="── Lines">
              {(lines ?? []).map((l) => (
                <option key={l.id} value={`L:${l.line_number}`}>{l.line_number}</option>
              ))}
            </optgroup>
          )}
          {(intercoms ?? []).filter(ic => ic.phone_number).length > 0 && (
            <optgroup label="── Intercoms">
              {(intercoms ?? []).filter(ic => ic.phone_number).map((ic) => (
                <option key={ic.id} value={`I:${ic.intercom_code}`}>{ic.intercom_code}</option>
              ))}
            </optgroup>
          )}
        </select>
      </div>

      {/* Agent — owner only */}
      {isOwner && (
        <div>
          <label style={labelStyle}>Agent</label>
          <select
            value={filters.employeeId}
            onChange={(e) => onChange({ employeeId: e.target.value })}
            style={inputStyle}
          >
            <option value="">All agents</option>
            {(employees ?? []).map((e) => (
              <option key={e.id} value={e.id}>{e.name}</option>
            ))}
          </select>
        </div>
      )}

      {/* Clear */}
      {hasFilter && (
        <button
          onClick={() => onChange({ search: "", direction: "", employeeId: "", dateFrom: "", dateTo: "", lineOrIc: "" })}
          style={{
            padding: "8px 14px",
            border: `1px solid ${C.border}`,
            borderRadius: 10, background: C.bgDeep,
            color: C.muted, fontSize: 13, fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Clear
        </button>
      )}
    </div>
  );
}
