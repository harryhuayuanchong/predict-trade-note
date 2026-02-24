"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { TradeNote } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Props = {
  notes: TradeNote[];
};

export function NotesList({ notes }: Props) {
  const [view, setView] = useState<"grid" | "list">("grid");
  const [status, setStatus] = useState<"all" | "open" | "resolved">("all");
  const [tagQuery, setTagQuery] = useState("");
  const [keyword, setKeyword] = useState("");

  const filtered = useMemo(() => {
    return notes.filter((note) => {
      const statusMatch =
        status === "all" ? true : status === "open" ? note.status === "open" : note.status === "resolved";

      const tagMatch =
        !tagQuery || note.tags.some((tag) => tag.toLowerCase().includes(tagQuery.toLowerCase().trim()));

      const text = `${note.market_title || ""} ${note.thesis}`.toLowerCase();
      const keywordMatch = !keyword || text.includes(keyword.toLowerCase().trim());

      return statusMatch && tagMatch && keywordMatch;
    });
  }, [keyword, notes, status, tagQuery]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-lg border p-4 md:flex-row md:items-center">
        <div className="flex gap-2">
          <Button variant={view === "grid" ? "default" : "outline"} onClick={() => setView("grid")}>Grid</Button>
          <Button variant={view === "list" ? "default" : "outline"} onClick={() => setView("list")}>List</Button>
        </div>
        <select
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          value={status}
          onChange={(e) => setStatus(e.target.value as "all" | "open" | "resolved")}
        >
          <option value="all">All status</option>
          <option value="open">Open</option>
          <option value="resolved">Resolved</option>
        </select>
        <Input placeholder="Filter by tag" value={tagQuery} onChange={(e) => setTagQuery(e.target.value)} />
        <Input
          placeholder="Search title or thesis"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
      </div>

      <div className={cn(view === "grid" ? "grid gap-3 md:grid-cols-2" : "space-y-3")}>
        {filtered.map((note) => {
          const title = note.market_title || note.market_url;
          return (
            <Link key={note.id} href={`/notes/${note.id}`}>
              <Card className="h-full hover:bg-muted/40">
                <CardHeader>
                  <CardTitle className="line-clamp-2">{title}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex flex-wrap gap-2">
                    <Badge>{note.side}</Badge>
                    <Badge>${Number(note.position_usd).toFixed(2)}</Badge>
                    <Badge>Conf {note.confidence}</Badge>
                    <Badge>{note.status}</Badge>
                  </div>
                  <p className="text-muted-foreground">{new Date(note.created_at).toLocaleString()}</p>
                  <p className="line-clamp-2">{note.pre_trade_summary || "No pre-trade summary yet."}</p>
                  <div className="flex flex-wrap gap-1">
                    {note.tags.map((tag) => (
                      <Badge key={`${note.id}-${tag}`} className="bg-secondary">
                        #{tag}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {!filtered.length && <p className="text-sm text-muted-foreground">No notes match your filters.</p>}
    </div>
  );
}
