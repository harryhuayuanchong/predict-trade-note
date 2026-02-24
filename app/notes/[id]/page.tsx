import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { generatePostResolutionSummaryForNote, generatePreTradeSummaryForNote } from "@/lib/ai";
import { TradeNote } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

export default async function NoteDetailPage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/notes");
  }

  const { data: note, error } = await supabase
    .from("trade_notes")
    .select("*")
    .eq("id", params.id)
    .single<TradeNote>();

  if (error || !note) {
    notFound();
  }

  async function updateResolution(formData: FormData) {
    "use server";

    const supabaseServer = createClient();

    const status = String(formData.get("status") || "open");
    const outcomeValue = String(formData.get("outcome") || "").trim();
    const pnlValue = String(formData.get("pnl_usd") || "").trim();
    const afterNotes = String(formData.get("after_notes") || "").trim();
    const resolvedAt = String(formData.get("resolved_at") || "").trim();

    const { error: updateError } = await supabaseServer
      .from("trade_notes")
      .update({
        status,
        outcome: outcomeValue || null,
        pnl_usd: pnlValue ? Number(pnlValue) : null,
        after_notes: afterNotes || null,
        resolved_at: resolvedAt || null
      })
      .eq("id", params.id);

    if (updateError) {
      throw new Error(updateError.message);
    }

    revalidatePath("/notes");
    revalidatePath(`/notes/${params.id}`);
  }

  async function generateAISummary() {
    "use server";
    await generatePostResolutionSummaryForNote(params.id);
    revalidatePath("/notes");
    revalidatePath(`/notes/${params.id}`);
  }

  async function regeneratePreTrade() {
    "use server";
    await generatePreTradeSummaryForNote(params.id);
    revalidatePath("/notes");
    revalidatePath(`/notes/${params.id}`);
  }

  return (
    <main className="mx-auto max-w-4xl space-y-4 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Trade Note Detail</h1>
        <Link href="/notes">
          <Button variant="outline">Back</Button>
        </Link>
      </div>

      <section className="space-y-2 rounded-lg border p-4">
        <h2 className="text-lg font-semibold">Before Trade</h2>
        <p>
          <span className="font-medium">Market:</span> {note.market_title || note.market_url}
        </p>
        <p>
          <span className="font-medium">URL:</span>{" "}
          <a href={note.market_url} className="text-blue-600 underline" target="_blank" rel="noreferrer">
            {note.market_url}
          </a>
        </p>
        <div className="flex flex-wrap gap-2">
          <Badge>{note.side}</Badge>
          <Badge>${Number(note.position_usd).toFixed(2)}</Badge>
          <Badge>Conf {note.confidence}</Badge>
          <Badge>{note.status}</Badge>
          <Badge>{new Date(note.created_at).toLocaleString()}</Badge>
        </div>
        <p>
          <span className="font-medium">Thesis:</span> {note.thesis}
        </p>
        <p>
          <span className="font-medium">Invalidated if:</span> {note.invalidated_if || "Not provided"}
        </p>
        <div>
          <p className="font-medium">References:</p>
          <ul className="list-disc pl-5">
            {note.references?.length ? (
              note.references.map((ref) => (
                <li key={ref}>
                  <a href={ref} className="text-blue-600 underline" target="_blank" rel="noreferrer">
                    {ref}
                  </a>
                </li>
              ))
            ) : (
              <li>None</li>
            )}
          </ul>
        </div>
        <div className="flex flex-wrap gap-1">
          {note.tags.map((tag) => (
            <Badge key={tag}>#{tag}</Badge>
          ))}
        </div>
        <p>
          <span className="font-medium">Pre-Trade Summary:</span> {note.pre_trade_summary || "Not generated yet"}
        </p>
        <form action={regeneratePreTrade}>
          <Button type="submit" variant="outline">
            Regenerate Pre-Trade Summary
          </Button>
        </form>
      </section>

      <section className="space-y-3 rounded-lg border p-4">
        <h2 className="text-lg font-semibold">Resolution</h2>
        <form action={updateResolution} className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <Label htmlFor="status">Status</Label>
              <select
                id="status"
                name="status"
                defaultValue={note.status}
                className="h-10 w-full rounded-md border border-input bg-background px-3"
              >
                <option value="open">open</option>
                <option value="closed">closed</option>
                <option value="resolved">resolved</option>
              </select>
            </div>
            <div>
              <Label htmlFor="outcome">Outcome</Label>
              <select
                id="outcome"
                name="outcome"
                defaultValue={note.outcome || ""}
                className="h-10 w-full rounded-md border border-input bg-background px-3"
              >
                <option value="">None</option>
                <option value="win">win</option>
                <option value="loss">loss</option>
                <option value="void">void</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <Label htmlFor="pnl_usd">PnL USD</Label>
              <Input id="pnl_usd" name="pnl_usd" type="number" step="0.01" defaultValue={note.pnl_usd ?? ""} />
            </div>
            <div>
              <Label htmlFor="resolved_at">Resolved at</Label>
              <Input
                id="resolved_at"
                name="resolved_at"
                type="datetime-local"
                defaultValue={
                  note.resolved_at
                    ? new Date(note.resolved_at).toISOString().slice(0, 16)
                    : ""
                }
              />
            </div>
          </div>

          <div>
            <Label htmlFor="after_notes">After notes</Label>
            <Textarea id="after_notes" name="after_notes" defaultValue={note.after_notes || ""} />
          </div>

          <Button type="submit">Save resolution</Button>
        </form>
      </section>

      <section className="space-y-3 rounded-lg border p-4">
        <h2 className="text-lg font-semibold">AI Coaching</h2>
        <form action={generateAISummary}>
          <Button type="submit">Generate AI Summary</Button>
        </form>

        <p>
          <span className="font-medium">Summary:</span> {note.ai_summary || "No AI summary yet."}
        </p>

        {note.ai_lessons && (
          <div className="space-y-2 text-sm">
            <p>
              <span className="font-medium">What was right:</span> {note.ai_lessons.what_was_right.join("; ")}
            </p>
            <p>
              <span className="font-medium">What was wrong:</span> {note.ai_lessons.what_was_wrong.join("; ")}
            </p>
            <p>
              <span className="font-medium">Next time rules:</span> {note.ai_lessons.next_time_rules.join("; ")}
            </p>
            <p>
              <span className="font-medium">Confidence calibration:</span> {note.ai_lessons.confidence_calibration}
            </p>
            <p>
              <span className="font-medium">Invalidation check:</span> {note.ai_lessons.invalidation_check}
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
