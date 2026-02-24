export type TradeNote = {
  id: string;
  created_at: string;
  market_url: string;
  market_title: string | null;
  platform: string;
  side: "YES" | "NO";
  position_usd: number;
  confidence: number;
  thesis: string;
  invalidated_if: string | null;
  references: string[];
  tags: string[];
  status: "open" | "closed" | "resolved";
  resolved_at: string | null;
  outcome: "win" | "loss" | "void" | null;
  pnl_usd: number | null;
  after_notes: string | null;
  pre_trade_summary: string | null;
  ai_summary: string | null;
  ai_lessons: {
    summary: string;
    what_was_right: string[];
    what_was_wrong: string[];
    next_time_rules: string[];
    confidence_calibration: string;
    invalidation_check: string;
  } | null;
};
