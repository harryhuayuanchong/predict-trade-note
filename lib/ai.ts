import OpenAI from "openai";
import { createAdminClient } from "@/lib/supabase/admin";
import { TradeNote } from "@/lib/types";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

function asStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item)).filter(Boolean);
}

function buildFallbackPreTradeSummary(note: TradeNote) {
  const title = (note.market_title || note.market_url).trim();
  const thesis = note.thesis.trim().replace(/\s+/g, " ");
  const invalidation = note.invalidated_if?.trim()
    ? note.invalidated_if.trim().replace(/\s+/g, " ")
    : "No invalidation provided";
  const base = `${title}: ${thesis}. Invalidation: ${invalidation}`;
  return base.length <= 180 ? base : `${base.slice(0, 177)}...`;
}

export async function generatePreTradeSummaryForNote(tradeNoteId: string) {
  const supabase = createAdminClient();

  const { data: note, error } = await supabase
    .from("trade_notes")
    .select("*")
    .eq("id", tradeNoteId)
    .single<TradeNote>();

  if (error || !note) {
    throw new Error(error?.message || "Trade note not found");
  }

  const prompt = `You create ultra-concise pre-trade summaries for skimming.
Return only one plain string, no markdown, no quotes.
Max 180 chars if possible, up to 2 lines.
Must include: (1) core thesis in plain language, (2) invalidation condition or exactly "No invalidation provided".

Data:
Title: ${note.market_title ?? ""}
Market URL: ${note.market_url}
Side: ${note.side}
Position USD: ${note.position_usd}
Confidence: ${note.confidence}
Thesis: ${note.thesis}
Invalidated if: ${note.invalidated_if ?? ""}
References: ${asStringList(note.references).join(", ")}
Tags: ${(note.tags || []).join(", ")}`;

  let summary = "";
  try {
    const response = await client.chat.completions.create({
      model,
      temperature: 0.2,
      messages: [{ role: "user", content: prompt }]
    });
    summary = response.choices[0]?.message?.content?.trim() || "";
  } catch (error) {
    const status = (error as { status?: number })?.status;
    if (status === 429) {
      summary = buildFallbackPreTradeSummary(note);
    } else {
      throw error;
    }
  }

  if (!summary) {
    summary = buildFallbackPreTradeSummary(note);
  }

  const { error: updateError } = await supabase
    .from("trade_notes")
    .update({ pre_trade_summary: summary })
    .eq("id", tradeNoteId);

  if (updateError) {
    throw new Error(updateError.message);
  }

  return summary;
}

type Lessons = {
  summary: string;
  what_was_right: string[];
  what_was_wrong: string[];
  next_time_rules: string[];
  confidence_calibration: string;
  invalidation_check: string;
};

export async function generatePostResolutionSummaryForNote(tradeNoteId: string) {
  const supabase = createAdminClient();

  const { data: note, error } = await supabase
    .from("trade_notes")
    .select("*")
    .eq("id", tradeNoteId)
    .single<TradeNote>();

  if (error || !note) {
    throw new Error(error?.message || "Trade note not found");
  }

  let parsed: Lessons;
  try {
    const completion = await client.chat.completions.create({
      model,
      temperature: 0.3,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "trade_coaching_summary",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            properties: {
              summary: { type: "string" },
              what_was_right: { type: "array", items: { type: "string" } },
              what_was_wrong: { type: "array", items: { type: "string" } },
              next_time_rules: { type: "array", items: { type: "string" } },
              confidence_calibration: { type: "string" },
              invalidation_check: { type: "string" }
            },
            required: [
              "summary",
              "what_was_right",
              "what_was_wrong",
              "next_time_rules",
              "confidence_calibration",
              "invalidation_check"
            ]
          }
        }
      },
      messages: [
        {
          role: "system",
          content:
            "You are a trading coach. Be specific, concrete, and concise. Use only provided data."
        },
        {
          role: "user",
          content: JSON.stringify({
            market_title: note.market_title,
            market_url: note.market_url,
            side: note.side,
            position_usd: note.position_usd,
            confidence: note.confidence,
            thesis: note.thesis,
            invalidated_if: note.invalidated_if,
            references: note.references,
            tags: note.tags,
            outcome: note.outcome,
            pnl_usd: note.pnl_usd,
            after_notes: note.after_notes,
            resolved_at: note.resolved_at
          })
        }
      ]
    });

    const raw = completion.choices[0]?.message?.content;
    if (!raw) {
      throw new Error("Failed to generate AI summary");
    }
    parsed = JSON.parse(raw) as Lessons;
    if (!parsed.summary) {
      throw new Error("Invalid AI summary response");
    }
  } catch (error) {
    const status = (error as { status?: number })?.status;
    if (status !== 429) {
      throw error;
    }
    parsed = {
      summary: "AI summary unavailable due to OpenAI quota limits. Add billing and regenerate.",
      what_was_right: [],
      what_was_wrong: [],
      next_time_rules: [],
      confidence_calibration: "Unavailable (quota exceeded)",
      invalidation_check: "Unavailable (quota exceeded)"
    };
  }

  const { error: updateError } = await supabase
    .from("trade_notes")
    .update({
      ai_summary: parsed.summary,
      ai_lessons: parsed
    })
    .eq("id", tradeNoteId);

  if (updateError) {
    throw new Error(updateError.message);
  }

  return parsed;
}
