"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase, type ConsultationAnalysisRow } from "@/lib/supabase";

function scoreColor(score: number): string {
  if (score >= 8) return "text-emerald-600 dark:text-emerald-400";
  if (score >= 5) return "text-amber-600 dark:text-amber-400";
  return "text-red-600 dark:text-red-400";
}

function scoreBg(score: number): string {
  if (score >= 8) return "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800";
  if (score >= 5) return "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800";
  return "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800";
}

function toneBadge(tone: string): string {
  const t = tone.toLowerCase();
  if (t === "professional" || t === "formal") return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300";
  if (t === "supportive") return "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300";
  if (t === "casual" || t === "informal") return "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300";
  if (t === "cold") return "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300";
  return "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300";
}

export default function DashboardPage() {
  const [rows, setRows] = useState<ConsultationAnalysisRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      setError(null);
      try {
        const { data, error: e } = await supabase
          .from("consultation_analyses")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(50);

        if (e) {
          setError(e.message);
          setRows([]);
          return;
        }
        setRows((data as ConsultationAnalysisRow[]) ?? []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load");
        setRows([]);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const avgProf = rows.length
    ? (rows.reduce((s, r) => s + (r.professionalism_score ?? 0), 0) / rows.length).toFixed(1)
    : "—";
  const avgEng = rows.length
    ? (rows.reduce((s, r) => s + (r.engagement_score ?? 0), 0) / rows.length).toFixed(1)
    : "—";
  const flagCount = rows.reduce(
    (s, r) => s + (r.red_flags?.length ?? 0),
    0
  );

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <header className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
              JSO HR Dashboard
            </p>
            <h1 className="text-xl font-semibold">
              Consultation Monitoring
            </h1>
          </div>
          <Link
            href="/"
            className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            ← Analyze new
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        {error && (
          <div className="mb-6 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 px-4 py-3 text-sm">
            Could not load from Supabase: {error}. Ensure the table{" "}
            <code className="bg-amber-100 dark:bg-amber-900/50 px-1 rounded">
              consultation_analyses
            </code>{" "}
            exists and RLS allows read.
          </div>
        )}

        {loading ? (
          <p className="text-zinc-500">Loading…</p>
        ) : (
          <div className="space-y-6">
            {/* Stats cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 mb-1">Total</p>
                <p className="text-2xl font-bold">{rows.length}</p>
              </div>
              <div className={`rounded-xl border p-4 ${rows.length ? scoreBg(parseFloat(avgProf as string)) : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"}`}>
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 mb-1">Avg Professionalism</p>
                <p className={`text-2xl font-bold ${rows.length ? scoreColor(parseFloat(avgProf as string)) : ""}`}>{avgProf}<span className="text-sm font-normal text-zinc-400">/10</span></p>
              </div>
              <div className={`rounded-xl border p-4 ${rows.length ? scoreBg(parseFloat(avgEng as string)) : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"}`}>
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 mb-1">Avg Engagement</p>
                <p className={`text-2xl font-bold ${rows.length ? scoreColor(parseFloat(avgEng as string)) : ""}`}>{avgEng}<span className="text-sm font-normal text-zinc-400">/10</span></p>
              </div>
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 mb-1">Red Flags</p>
                <p className={`text-2xl font-bold ${flagCount > 0 ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400"}`}>
                  {flagCount}
                </p>
              </div>
            </div>

            {/* Table */}
            <section>
              <h2 className="text-lg font-medium mb-4">Recent Analyses</h2>
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
                {rows.length === 0 ? (
                  <p className="px-4 py-8 text-center text-zinc-500 text-sm">
                    No analyses yet. Run an analysis from the home page and
                    check &quot;Save to dashboard&quot;.
                  </p>
                ) : (
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
                        <th className="px-4 py-3 font-medium">Tone</th>
                        <th className="px-4 py-3 font-medium">Prof.</th>
                        <th className="px-4 py-3 font-medium">Eng.</th>
                        <th className="px-4 py-3 font-medium">Summary</th>
                        <th className="px-4 py-3 font-medium">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => {
                        const isExpanded = expandedId === row.id;
                        return (
                          <tr
                            key={row.id}
                            className="border-b border-zinc-100 dark:border-zinc-800 last:border-0 cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/30 transition-colors"
                            onClick={() =>
                              setExpandedId(isExpanded ? null : row.id)
                            }
                          >
                            <td className="px-4 py-3">
                              <span
                                className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${toneBadge(
                                  row.tone
                                )}`}
                              >
                                {row.tone}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`font-semibold ${scoreColor(
                                  row.professionalism_score
                                )}`}
                              >
                                {row.professionalism_score}/10
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`font-semibold ${scoreColor(
                                  row.engagement_score
                                )}`}
                              >
                                {row.engagement_score}/10
                              </span>
                            </td>
                            <td className="px-4 py-3 max-w-sm">
                              <p className={isExpanded ? "" : "truncate"}>
                                {row.summary ?? "—"}
                              </p>
                              {isExpanded && (
                                <div className="mt-3 space-y-3">
                                  {row.suggestions &&
                                    row.suggestions.length > 0 && (
                                      <div>
                                        <p className="text-xs font-semibold text-zinc-500 mb-1">
                                          Suggestions
                                        </p>
                                        <ul className="space-y-1">
                                          {row.suggestions.map((s, i) => (
                                            <li
                                              key={i}
                                              className="flex gap-1.5 text-xs text-zinc-600 dark:text-zinc-400"
                                            >
                                              <span className="text-indigo-500 shrink-0">
                                                &#x2192;
                                              </span>
                                              {s}
                                            </li>
                                          ))}
                                        </ul>
                                      </div>
                                    )}
                                  {row.red_flags &&
                                    row.red_flags.length > 0 && (
                                      <div>
                                        <p className="text-xs font-semibold text-red-600 dark:text-red-400 mb-1">
                                          Red Flags
                                        </p>
                                        <ul className="space-y-1">
                                          {row.red_flags.map((f, i) => (
                                            <li
                                              key={i}
                                              className="flex gap-1.5 text-xs text-red-600 dark:text-red-400"
                                            >
                                              <span className="shrink-0">
                                                &#x26A0;
                                              </span>
                                              {f}
                                            </li>
                                          ))}
                                        </ul>
                                      </div>
                                    )}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3 text-zinc-500 whitespace-nowrap">
                              {row.created_at
                                ? new Date(row.created_at).toLocaleDateString()
                                : "—"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
