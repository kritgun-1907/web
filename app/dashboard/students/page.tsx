"use client";

import { useState } from "react";
import useSWR, { mutate } from "swr";
import { C } from "@/lib/colors";
import { api, fetcher } from "@/lib/api";
import type { Student } from "@callflow/shared-types";

export default function StudentsPage() {
  const { data: students, isLoading } = useSWR<Student[]>("/students", fetcher);
  const [search, setSearch] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState("");

  const filtered = (students ?? []).filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.phone.includes(search)
  );

  async function handleSyncTrigger() {
    setSyncing(true);
    setSyncMsg("");
    try {
      await api.post("/students/sync-trigger");
      setSyncMsg("Sync requested. Contacts will update shortly.");
      await mutate("/students");
    } catch (e: any) {
      setSyncMsg(e.message ?? "Sync failed.");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: C.text }}>Students</h2>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: C.muted }}>
            Student contact list synced from Android phones — {(students ?? []).length} entries
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {syncMsg && (
            <span style={{ fontSize: 12, color: C.muted }}>{syncMsg}</span>
          )}
          <button
            onClick={handleSyncTrigger}
            disabled={syncing}
            style={{
              padding: "9px 18px", border: "none", borderRadius: 10,
              background: syncing ? C.dim : C.teal,
              color: "#fff", fontWeight: 700, fontSize: 13,
              cursor: syncing ? "not-allowed" : "pointer",
            }}
          >
            {syncing ? "Syncing…" : "↺ Sync Contacts"}
          </button>
        </div>
      </div>

      {/* Search */}
      <input
        type="text"
        placeholder="Search by name or phone…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{
          padding: "10px 16px", width: "100%", boxSizing: "border-box",
          background: C.card, border: `1px solid ${C.border}`,
          borderRadius: 12, fontSize: 14, color: C.text, outline: "none",
        }}
      />

      {/* Table */}
      {isLoading ? (
        <p style={{ color: C.muted, fontSize: 14 }}>Loading…</p>
      ) : filtered.length === 0 ? (
        <div style={{
          padding: 48, textAlign: "center",
          color: C.muted, fontSize: 14,
          background: C.card, border: `1px solid ${C.border}`, borderRadius: 16,
        }}>
          {search ? "No students match your search." : "No students yet. Sync contacts from the Android app."}
        </div>
      ) : (
        <div style={{
          background: C.card, border: `1px solid ${C.border}`,
          borderRadius: 16, overflow: "hidden",
        }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                {["Name", "Phone", "Notes", "Added"].map((h) => (
                  <th key={h} style={{
                    padding: "10px 16px",
                    fontSize: 11, fontWeight: 700, color: C.muted,
                    textTransform: "uppercase", letterSpacing: 0.8,
                    textAlign: "left", borderBottom: `1px solid ${C.border}`,
                    background: C.bgDeep,
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id} style={{ borderBottom: `1px solid ${C.borderLight}` }}>
                  <td style={{ padding: "12px 16px", fontSize: 13, fontWeight: 600, color: C.text }}>
                    {s.name}
                  </td>
                  <td style={{ padding: "12px 16px", fontSize: 13, color: C.textSub, fontFamily: "monospace" }}>
                    {s.phone}
                  </td>
                  <td style={{ padding: "12px 16px", fontSize: 13, color: C.muted }}>
                    {s.notes ?? <span style={{ color: C.dim }}>—</span>}
                  </td>
                  <td style={{ padding: "12px 16px", fontSize: 12, color: C.muted }}>
                    {new Date(s.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
