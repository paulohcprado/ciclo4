"use client";

import { useEffect, useState } from "react";
import { Activity } from "lucide-react";
import { apiUrl } from "@/lib/api-url";

interface AnalyticsStats {
  totalUniqueVisitors: number;
  todayUniqueVisitors: number;
  totalPageViews: number;
}

const VISITOR_ID_KEY = "ciclo4_visitor_id";
const SESSION_LOGGED_KEY = "ciclo4_visit_logged";

function getOrCreateVisitorId(): string {
  if (typeof window === "undefined") return "";
  let id = window.localStorage.getItem(VISITOR_ID_KEY);
  if (!id) {
    id =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `v-${Date.now().toString(36)}-${Math.random()
            .toString(36)
            .slice(2, 8)}`;
    window.localStorage.setItem(VISITOR_ID_KEY, id);
  }
  return id;
}

export function VisitorMonitor({ compact = false }: { compact?: boolean }) {
  const [stats, setStats] = useState<AnalyticsStats | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const visitorId = getOrCreateVisitorId();
    const alreadyLogged = window.sessionStorage.getItem(SESSION_LOGGED_KEY);

    if (!alreadyLogged) {
      window.sessionStorage.setItem(SESSION_LOGGED_KEY, "1");
      fetch(apiUrl("/api/analytics"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visitorId }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data && typeof data.totalUniqueVisitors === "number") {
            setStats(data);
          }
        })
        .catch(() => {});
    } else {
      fetch(apiUrl("/api/analytics"))
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data && typeof data.totalUniqueVisitors === "number") {
            setStats(data);
          }
        })
        .catch(() => {});
    }
  }, []);

  if (!stats) return null;

  if (compact) {
    return (
      <span
        title={`Acessos únicos totais: ${stats.totalUniqueVisitors} | Hoje: ${stats.todayUniqueVisitors} | Visualizações: ${stats.totalPageViews}`}
        className="hidden items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 font-mono text-[11px] font-medium text-zinc-600 lg:inline-flex"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        <span className="tabular-nums">{stats.totalUniqueVisitors}</span>
        <span className="text-zinc-400">únicos</span>
      </span>
    );
  }

  return (
    <div className="inline-flex flex-wrap items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 py-1.5 font-mono text-xs text-zinc-600">
      <Activity className="h-3.5 w-3.5 text-emerald-600" />
      <span>
        <strong className="tabular-nums text-zinc-950">
          {stats.totalUniqueVisitors}
        </strong>{" "}
        acessos únicos
      </span>
      <span className="text-zinc-300">•</span>
      <span>
        <strong className="tabular-nums text-zinc-950">
          {stats.todayUniqueVisitors}
        </strong>{" "}
        hoje
      </span>
      <span className="text-zinc-300">•</span>
      <span className="text-zinc-400">Privacy by Design</span>
    </div>
  );
}
