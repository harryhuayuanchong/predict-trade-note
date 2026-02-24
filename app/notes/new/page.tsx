import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { generatePreTradeSummaryForNote } from "@/lib/ai";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

function splitLines(input: string) {
  return input
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function splitComma(input: string) {
  return input
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export default async function NewNotePage() {
  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/notes");
  }

  async function createNote(formData: FormData) {
    "use server";

    const supabaseServer = createClient();

    const {
      data: { user: currentUser }
    } = await supabaseServer.auth.getUser();

    if (!currentUser) {
      redirect("/notes");
    }

    const market_url = String(formData.get("market_url") || "").trim();
    const market_title = String(formData.get("market_title") || "").trim();
    const side = String(formData.get("side") || "YES") as "YES" | "NO";
    const position_usd = Number(formData.get("position_usd") || 0);
    const confidence = Number(formData.get("confidence") || 50);
    const thesis = String(formData.get("thesis") || "").trim();
    const invalidated_if = String(formData.get("invalidated_if") || "").trim();
    const references = splitLines(String(formData.get("references") || ""));
    const tags = splitComma(String(formData.get("tags") || ""));

    const { data, error } = await supabaseServer
      .from("trade_notes")
      .insert({
        market_url,
        market_title: market_title || null,
        side,
        position_usd,
        confidence,
        thesis,
        invalidated_if: invalidated_if || null,
        references,
        tags
      })
      .select("id")
      .single();

    if (error || !data) {
      throw new Error(error?.message || "Failed to create note");
    }

    await generatePreTradeSummaryForNote(data.id);
    revalidatePath("/notes");
    redirect(`/notes/${data.id}`);
  }

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">New Trade Note</h1>
        <Link href="/notes">
          <Button variant="outline">Back</Button>
        </Link>
      </div>

      <form action={createNote} className="space-y-4 rounded-lg border p-4">
        <div>
          <Label htmlFor="market_url">Market URL</Label>
          <Input id="market_url" name="market_url" required placeholder="https://..." />
        </div>

        <div>
          <Label htmlFor="market_title">Market title</Label>
          <Input id="market_title" name="market_title" placeholder="Optional" />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="side">Side</Label>
            <select id="side" name="side" className="h-10 w-full rounded-md border border-input bg-background px-3">
              <option value="YES">YES</option>
              <option value="NO">NO</option>
            </select>
          </div>
          <div>
            <Label htmlFor="position_usd">Position USD</Label>
            <Input id="position_usd" name="position_usd" required type="number" step="0.01" min="0" />
          </div>
        </div>

        <div>
          <Label htmlFor="confidence">Confidence (0-100)</Label>
          <input
            id="confidence"
            name="confidence"
            type="range"
            min="0"
            max="100"
            defaultValue="50"
            className="w-full"
          />
        </div>

        <div>
          <Label htmlFor="thesis">Thesis</Label>
          <Textarea id="thesis" name="thesis" required />
        </div>

        <div>
          <Label htmlFor="invalidated_if">Invalidated if</Label>
          <Textarea id="invalidated_if" name="invalidated_if" placeholder="Optional invalidation condition" />
        </div>

        <div>
          <Label htmlFor="references">References (one URL per line)</Label>
          <Textarea id="references" name="references" placeholder="https://x.com/..." />
        </div>

        <div>
          <Label htmlFor="tags">Tags (comma-separated)</Label>
          <Input id="tags" name="tags" placeholder="macro,election,ai" />
        </div>

        <Button type="submit">Save note</Button>
      </form>
    </main>
  );
}
