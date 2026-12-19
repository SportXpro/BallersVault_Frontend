import Link from "next/link";
import type { ReactNode } from "react";

import { NETWORK } from "../config/network";
import {
  CATEGORY_LABELS,
  formatUsdc,
  percent,
  REQUEST_STATUS_LABELS,
  shortAddress,
  shortHash,
} from "../lib/format";
import type { Fund, PublicPlayer, RequestStatus } from "../lib/types";

export type Tone = "green" | "gold" | "danger" | "info" | "neutral";

export function Badge({ tone = "green", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className="badge" data-tone={tone}>
      {children}
    </span>
  );
}

export function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="stat">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

export function Progress({ part, whole, label }: { part: string; whole: string; label: string }) {
  const p = percent(part, whole);
  return (
    <div
      className="progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(p)}
    >
      <div style={{ width: `${p}%` }} />
    </div>
  );
}

export function Notice({
  tone = "info",
  children,
}: {
  tone?: "info" | "danger" | "success" | "gold";
  children: ReactNode;
}) {
  return (
    <div className="notice" data-tone={tone} role={tone === "danger" ? "alert" : "status"}>
      {children}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="muted">{children}</p>;
}

export function Address({ value, label }: { value: string; label?: string | null }) {
  return (
    <span className="mono" title={value}>
      {label ?? shortAddress(value)}
    </span>
  );
}

export function Hash({ value }: { value: string | null }) {
  if (value === null) return <span className="muted">–</span>;
  return (
    <span className="mono small" title={value}>
      {shortHash(value)}
    </span>
  );
}

export function TxLink({ hash }: { hash: string | null }) {
  if (hash === null) return null;
  return (
    <a
      className="mono small"
      href={`${NETWORK.explorerTx}${hash}`}
      target="_blank"
      rel="noreferrer"
    >
      {shortHash(hash)} ↗
    </a>
  );
}

const STATUS_TONE: Record<RequestStatus, Tone> = {
  awaiting_invoice: "neutral",
  awaiting_approval: "info",
  approved: "gold",
  disputed: "danger",
  released: "green",
  rejected: "danger",
  cancelled: "neutral",
};

export function RequestBadge({ status }: { status: RequestStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{REQUEST_STATUS_LABELS[status]}</Badge>;
}

export function FundCard({ fund }: { fund: Fund }) {
  return (
    <Link href={`/funds/${fund.id}`} className="card cardLink">
      <div className="spread">
        <Badge tone="gold">{CATEGORY_LABELS[fund.category]}</Badge>
        {fund.status !== "open" && <Badge tone="neutral">{fund.status}</Badge>}
      </div>
      <h3 style={{ marginTop: "0.75rem" }}>{fund.title ?? `Fund #${fund.id}`}</h3>
      <Progress part={fund.raised} whole={fund.target} label="Raised toward target" />
      <p className="small" style={{ marginTop: "0.5rem" }}>
        <span className="mono">{formatUsdc(fund.raised)}</span>{" "}
        <span className="muted">of {formatUsdc(fund.target)}</span>
      </p>
      <p className="small muted">
        {fund.sponsorCount} sponsor{fund.sponsorCount === 1 ? "" : "s"} ·{" "}
        <span className="mono">{formatUsdc(fund.released)}</span> paid to verified suppliers
      </p>
    </Link>
  );
}

export function PlayerCard({ player }: { player: PublicPlayer }) {
  return (
    <Link href={`/players/${player.id}`} className="card cardLink">
      <div className="spread">
        <h3 style={{ margin: 0 }}>{player.displayName}</h3>
        {player.verified && <Badge>Verified</Badge>}
      </div>
      <p className="muted small" style={{ marginTop: "0.4rem" }}>
        {player.position} · {player.ageBand} · {player.region}
      </p>
      <p className="small">{player.academy.name ?? shortAddress(player.academy.address)}</p>
      {player.isMinor && <Badge tone="info">Under-18 protected profile</Badge>}
    </Link>
  );
}

export function PageError({ message }: { message: string }) {
  return (
    <div className="stack">
      <h1>Something is unavailable</h1>
      <Notice tone="danger">{message}</Notice>
    </div>
  );
}
