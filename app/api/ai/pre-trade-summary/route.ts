import { generatePreTradeSummaryForNote } from "@/lib/ai";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { trade_note_id?: string };

    if (!body.trade_note_id) {
      return NextResponse.json({ error: "trade_note_id is required" }, { status: 400 });
    }

    const summary = await generatePreTradeSummaryForNote(body.trade_note_id);
    return NextResponse.json({ summary });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
