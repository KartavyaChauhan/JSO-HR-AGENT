import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";
import { analysisUserPrompt, ANALYSIS_SYSTEM_PROMPT } from "@/lib/prompts";
import { supabase } from "@/lib/supabase";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const MAX_TRANSCRIPT_LENGTH = 50_000;

const CANDIDATE_MODELS = [
  "gemini-2.0-flash-lite",
  "gemini-2.5-flash",
  "gemini-2.5-pro",
  "gemini-2.0-flash",
];

function isRateLimitError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message;
  return (
    msg.includes("429") ||
    msg.includes("quota") ||
    msg.includes("Too Many Requests") ||
    msg.includes("RESOURCE_EXHAUSTED")
  );
}

function isNotFoundError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return err.message.includes("404") || err.message.includes("not found");
}

export async function POST(request: Request) {
  if (!GEMINI_API_KEY) {
    return NextResponse.json(
      { error: "Server configuration error: API key not set" },
      { status: 500 }
    );
  }

  let body: { transcript?: string; save?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const rawTranscript =
    typeof body?.transcript === "string" ? body.transcript.trim() : "";
  if (!rawTranscript) {
    return NextResponse.json(
      { error: "Missing or empty 'transcript' in body" },
      { status: 400 }
    );
  }

  if (rawTranscript.length > MAX_TRANSCRIPT_LENGTH) {
    return NextResponse.json(
      { error: `Transcript exceeds maximum length of ${MAX_TRANSCRIPT_LENGTH} characters` },
      { status: 400 }
    );
  }

  const saveToDb = Boolean(body?.save);

  const preferred = process.env.GEMINI_MODEL || CANDIDATE_MODELS[0];
  const modelsToTry = [
    preferred,
    ...CANDIDATE_MODELS.filter((m) => m !== preferred),
  ];

  const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
  const errors: string[] = [];

  for (const modelName of modelsToTry) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction: ANALYSIS_SYSTEM_PROMPT,
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.3,
        },
      });

      const result = await model.generateContent(
        analysisUserPrompt(rawTranscript)
      );
      const text = result.response.text();
      if (!text) {
        errors.push(`${modelName}: empty response`);
        continue;
      }

      const raw = text
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```\s*$/i, "")
        .trim();
      let analysis: {
        tone?: string;
        professionalismScore?: number;
        engagementScore?: number;
        summary?: string;
        suggestions?: string[];
        redFlags?: string[];
      };
      try {
        analysis = JSON.parse(raw) as typeof analysis;
      } catch {
        errors.push(`${modelName}: invalid JSON in response`);
        continue;
      }

      const normalized = {
        tone: String(analysis.tone ?? "neutral"),
        professionalismScore: Number(analysis.professionalismScore) || 0,
        engagementScore: Number(analysis.engagementScore) || 0,
        summary: String(analysis.summary ?? ""),
        suggestions: Array.isArray(analysis.suggestions)
          ? analysis.suggestions
          : [],
        redFlags: Array.isArray(analysis.redFlags) ? analysis.redFlags : [],
        model: modelName,
      };

      if (saveToDb && process.env.NEXT_PUBLIC_SUPABASE_URL) {
        const { error: insertError } = await supabase
          .from("consultation_analyses")
          .insert({
            tone: normalized.tone,
            professionalism_score: normalized.professionalismScore,
            engagement_score: normalized.engagementScore,
            summary: normalized.summary || null,
            suggestions: normalized.suggestions.length
              ? normalized.suggestions
              : null,
            red_flags: normalized.redFlags.length
              ? normalized.redFlags
              : null,
          });

        if (insertError) {
          return NextResponse.json(
            {
              ...normalized,
              saveError:
                "Analysis complete but could not persist to dashboard. Check Supabase table and RLS.",
            },
            { status: 200 }
          );
        }
      }

      return NextResponse.json(normalized);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);

      if (isRateLimitError(err) || isNotFoundError(err)) {
        errors.push(`${modelName}: ${isRateLimitError(err) ? "quota exceeded" : "not found"}`);
        continue;
      }

      return NextResponse.json({ error: msg }, { status: 502 });
    }
  }

  return NextResponse.json(
    {
      error: `All models exhausted. Tried: ${modelsToTry.join(", ")}. Errors: ${errors.join("; ")}. Create a new API key at https://aistudio.google.com/app/apikey or wait for quota to reset.`,
    },
    { status: 429 }
  );
}
