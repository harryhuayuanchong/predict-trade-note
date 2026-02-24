# Trade Journal MVP

Minimal prediction-market trade journal built with Next.js 14 App Router, TailwindCSS, shadcn-style components, Supabase Auth/DB, and OpenAI API routes.

## Features
- ` /notes `: list notes with Grid/List toggle + status/tag/keyword filters
- ` /notes/new `: create a note and auto-generate `pre_trade_summary`
- ` /notes/[id] `: full detail + resolution fields + generate post-resolution AI coaching summary
- API routes:
  - `POST /api/ai/pre-trade-summary`
  - `POST /api/ai/summary`

## 1) Install

```bash
npm install
```

## 2) Configure env

Copy `.env.example` to `.env.local` and set:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `OPENAI_API_KEY`
- `OPENAI_MODEL` (optional, defaults to `gpt-4o-mini`)

## 3) Run SQL migration in Supabase

Run:

- [`db/migrations/001_create_trade_notes.sql`](/Users/harrychong/Desktop/AnyEx/predict-trade-note/db/migrations/001_create_trade_notes.sql)

in the Supabase SQL editor.

## 4) Start local dev

```bash
npm run dev
```

Open [http://localhost:3000/notes](http://localhost:3000/notes)

## 5) Deploy to Vercel

1. Push repo to Git provider.
2. Import project in Vercel.
3. Set env vars in Vercel Project Settings:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `OPENAI_API_KEY`
   - `OPENAI_MODEL` (optional)
4. Deploy.

## Notes
- Auth uses Supabase email magic link.
- AI generation runs server-side using service role key and OpenAI key.
- `trade_notes` is the only app data table.
