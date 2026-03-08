"use client";

import { useState } from "react";
import Link from "next/link";

const SAMPLE_TRANSCRIPT = `Consultant: Hello, thanks for joining. Can you tell me a bit about your current role?
Candidate: Sure, I've been in marketing for about 5 years.
Consultant: Great. What are you looking for in your next move?
Candidate: I want to move into a leadership role, maybe product marketing.
Consultant: That makes sense. Have you had any experience leading projects?
Candidate: Yes, I led a few campaigns last year.
Consultant: Perfect. We'll match you with roles that fit that profile. Any questions?
Candidate: Just wondering about the timeline.
Consultant: We usually have feedback within a week. Good luck!`;

type AnalysisResult = {
  tone: string;
  professionalismScore: number;
  engagementScore: number;
  summary: string;
  suggestions: string[];
  redFlags: string[];
  model?: string;
  saveError?: string;
};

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

function toneBadgeColor(tone: string): string {
  const t = tone.toLowerCase();
  if (t === "professional" || t === "formal") return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300";
  if (t === "supportive") return "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300";
  if (t === "casual" || t === "informal") return "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300";
  if (t === "cold") return "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300";
  return "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300";
}

export default function Home() {
  const [transcript, setTranscript] = useState(SAMPLE_TRANSCRIPT);
  const [saveToDashboard, setSaveToDashboard] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runAnalysis() {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript, save: saveToDashboard }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? `HTTP ${res.status}`);
        return;
      }
      setResult(data as AnalysisResult);
      if (data.saveError) setError(data.saveError);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 font-sans">
      <main className="max-w-2xl mx-auto px-6 py-16">
        <div className="mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 mb-2">
            JSO Agentic Phase-2
          </p>
          <h1 className="text-3xl font-semibold tracking-tight mb-2">
            HR Consultation Monitoring Agent
          </h1>
          <p className="text-zinc-600 dark:text-zinc-400">
            AI-powered analysis of consultation transcripts for tone,
            professionalism, and candidate engagement.
          </p>
        </div>

        <div className="space-y-4 mb-8">
          <label className="block text-sm font-medium">
            Paste a consultation transcript
          </label>
          <textarea
            className="w-full h-44 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-3 text-sm resize-y focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Paste an HR consultation transcript…"
          />
          <div className="flex flex-wrap gap-4 items-center">
            <button
              type="button"
              onClick={runAnalysis}
              disabled={loading}
              className="rounded-full bg-indigo-600 text-white px-6 py-2.5 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors"
            >
              {loading ? "Analyzing…" : "Run analysis"}
            </button>
            <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
              <input
                type="checkbox"
                checked={saveToDashboard}
                onChange={(e) => setSaveToDashboard(e.target.checked)}
                className="rounded border-zinc-300 accent-indigo-600"
              />
              Save to dashboard
            </label>
            <Link
              href="/dashboard"
              className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              View dashboard →
            </Link>
          </div>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 px-4 py-3 text-sm mb-6">
            {error}
          </div>
        )}

        {result && (
          <section className="space-y-4">
            <h2 className="text-lg font-medium">Analysis Result</h2>

            {/* Score cards */}
            <div className="grid grid-cols-3 gap-3">
              <div className={`rounded-xl border p-4 text-center ${scoreBg(result.professionalismScore)}`}>
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-1">Professionalism</p>
                <p className={`text-3xl font-bold ${scoreColor(result.professionalismScore)}`}>
                  {result.professionalismScore}<span className="text-base font-normal text-zinc-400">/10</span>
                </p>
              </div>
              <div className={`rounded-xl border p-4 text-center ${scoreBg(result.engagementScore)}`}>
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-1">Engagement</p>
                <p className={`text-3xl font-bold ${scoreColor(result.engagementScore)}`}>
                  {result.engagementScore}<span className="text-base font-normal text-zinc-400">/10</span>
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 text-center">
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-1">Tone</p>
                <span className={`inline-block mt-1 px-3 py-1 rounded-full text-sm font-medium capitalize ${toneBadgeColor(result.tone)}`}>
                  {result.tone}
                </span>
              </div>
            </div>

            {/* Summary */}
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
              <h3 className="text-sm font-semibold mb-2">Summary</h3>
              <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                {result.summary}
              </p>
            </div>

            {/* Suggestions */}
            {result.suggestions.length > 0 && (
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
                <h3 className="text-sm font-semibold mb-2">Suggestions for Improvement</h3>
                <ul className="space-y-2">
                  {result.suggestions.map((s, i) => (
                    <li key={i} className="flex gap-2 text-sm text-zinc-700 dark:text-zinc-300">
                      <span className="text-indigo-500 mt-0.5 shrink-0">&#x2192;</span>
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Red flags */}
            {result.redFlags.length > 0 && (
              <div className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-5">
                <h3 className="text-sm font-semibold text-red-800 dark:text-red-200 mb-2">Red Flags</h3>
                <ul className="space-y-2">
                  {result.redFlags.map((f, i) => (
                    <li key={i} className="flex gap-2 text-sm text-red-700 dark:text-red-300">
                      <span className="shrink-0">&#x26A0;</span>
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result.model && (
              <p className="text-xs text-zinc-400 text-right">
                Analyzed by {result.model}
              </p>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
