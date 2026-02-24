import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TradeNote } from "@/lib/types";
import { NotesList } from "@/components/notes-list";
import { NotesAuthForm } from "@/components/notes-auth-form";
import { Button } from "@/components/ui/button";

export default async function NotesPage() {
  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <main className="mx-auto max-w-6xl p-6">
        <h1 className="text-2xl font-bold">Trade Journal MVP</h1>
        <p className="mt-2 text-sm text-muted-foreground">Sign in with magic link to manage notes.</p>
        <NotesAuthForm />
      </main>
    );
  }

  const { data, error } = await supabase
    .from("trade_notes")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <main className="mx-auto max-w-6xl p-6">
        <p className="text-sm text-red-600">Failed to load notes: {error.message}</p>
      </main>
    );
  }

  async function signOut() {
    "use server";
    const supabaseServer = createClient();
    await supabaseServer.auth.signOut();
    redirect("/notes");
  }

  return (
    <main className="mx-auto max-w-6xl space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Trade Notes</h1>
          <p className="text-sm text-muted-foreground">Single-user journal with pre-trade summaries.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/notes/new">
            <Button>New note</Button>
          </Link>
          <form action={signOut}>
            <Button variant="outline" type="submit">
              Sign out
            </Button>
          </form>
        </div>
      </div>

      <NotesList notes={(data || []) as TradeNote[]} />
    </main>
  );
}
