"use client";

import { useMemo } from "react";
import type { AuthUser } from "@callflow/shared-types";

function parseToken(cookie: string): AuthUser | null {
  try {
    const token = cookie
      .split("; ")
      .find((r) => r.startsWith("callflow_token="))
      ?.split("=")[1];
    if (!token) return null;
    const b64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(b64));
    return {
      id:          payload.sub,
      name:        payload.name,
      email:       payload.email ?? "",
      role:        payload.role,
      color_index: payload.color_index ?? 0,
    };
  } catch {
    return null;
  }
}

export function useAuth(): AuthUser & { isOwner: boolean } {
  const user = useMemo(() => {
    if (typeof document === "undefined") return null;
    return parseToken(document.cookie);
  }, []);

  return {
    id:          user?.id ?? "",
    name:        user?.name ?? "",
    email:       user?.email ?? "",
    role:        user?.role ?? "employee",
    color_index: user?.color_index ?? 0,
    isOwner:     user?.role === "owner",
  };
}
