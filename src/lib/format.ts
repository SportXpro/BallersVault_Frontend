import { USDC_DECIMALS } from "../config/network";
import type { Category, MilestoneKind, RequestStatus } from "./types";

const SCALE = 10n ** BigInt(USDC_DECIMALS);

/** "123456789" stroops -> "$12.35". Rounds to cents for display only. */
export function formatUsdc(stroops: string | bigint): string {
  const v = typeof stroops === "bigint" ? stroops : BigInt(stroops);
  const negative = v < 0n;
  const abs = negative ? -v : v;
  const cents = (abs * 100n + SCALE / 2n) / SCALE;
  const dollars = cents / 100n;
  const rest = (cents % 100n).toString().padStart(2, "0");
  const grouped = dollars.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${negative ? "-" : ""}$${grouped}.${rest}`;
}

/** "12.5" -> 125000000n stroops. Rejects more than 7 decimals, signs and junk. */
export function parseUsdc(input: string): bigint {
  const s = input.trim();
  if (!/^\d+(\.\d{1,7})?$/.test(s)) throw new Error("Enter an amount like 25 or 25.50.");
  const [whole = "0", frac = ""] = s.split(".");
  return BigInt(whole) * SCALE + BigInt(frac.padEnd(USDC_DECIMALS, "0"));
}

export function percent(part: string, whole: string): number {
  const w = BigInt(whole);
  if (w <= 0n) return 0;
  return Math.min(100, Number((BigInt(part) * 10000n) / w) / 100);
}

export function shortAddress(a: string): string {
  return a.length > 12 ? `${a.slice(0, 4)}…${a.slice(-4)}` : a;
}

export function shortHash(h: string): string {
  return h.length > 16 ? `${h.slice(0, 8)}…${h.slice(-6)}` : h;
}

export const CATEGORY_LABELS: Record<Category, string> = {
  equipment: "Equipment",
  training: "Training",
  travel: "Travel",
  trial: "Trials",
  medical: "Medical",
  education: "Education",
};

/** On-chain discriminants, matching the contract's `Category` enum. */
export const CATEGORY_CODES: Record<Category, number> = {
  equipment: 0,
  training: 1,
  travel: 2,
  trial: 3,
  medical: 4,
  education: 5,
};

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  awaiting_invoice: "Awaiting supplier invoice",
  awaiting_approval: "Awaiting verifier approval",
  approved: "Approved, in dispute window",
  disputed: "Disputed",
  released: "Paid to supplier",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

export const MILESTONE_LABELS: Record<MilestoneKind, string> = {
  training_block: "Completed a training block",
  tournament: "Played in a recognised tournament",
  professional_trial: "Attended a professional trial",
  scouting_assessment: "Received a scouting assessment",
};

export const MILESTONE_CODES: Record<MilestoneKind, number> = {
  training_block: 0,
  tournament: 1,
  professional_trial: 2,
  scouting_assessment: 3,
};

export function sinceUnix(seconds: number, now = Date.now()): string {
  const diff = seconds * 1000 - now;
  const abs = Math.abs(diff);
  const h = Math.round(abs / 3_600_000);
  const text = h >= 48 ? `${Math.round(h / 24)} days` : h >= 1 ? `${h} hours` : "less than an hour";
  return diff > 0 ? `in ${text}` : `${text} ago`;
}
