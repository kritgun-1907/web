import { C } from "./colors";

export type SentimentResult = {
  e: string;
  label: string;
  color: string;
};

const MAP: Record<string, SentimentResult> = {
  positive: { e: "😊", label: "Positive", color: C.green },
  neutral:  { e: "😐", label: "Neutral",  color: C.orange },
  negative: { e: "😞", label: "Negative", color: C.red },
};

const PENDING: SentimentResult = { e: "—", label: "Pending", color: C.muted };

export function getSentiment(sentiment: string | null): SentimentResult {
  if (!sentiment) return PENDING;
  return MAP[sentiment] ?? PENDING;
}
