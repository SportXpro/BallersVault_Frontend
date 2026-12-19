"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { apiSend } from "../lib/api";
import { arg, contractConfigured } from "../lib/contract";
import { formatUsdc, parseUsdc, sinceUnix } from "../lib/format";
import { useSession } from "../lib/session";
import type { Fund, PurchaseRequest } from "../lib/types";
import { Notice } from "./ui";

function useAction() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const run = async (fn: () => Promise<string>) => {
    setError(null);
    setDone(null);
    try {
      setDone(await fn());
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    }
  };
  return { error, done, run };
}

export function FundActions({ fund }: { fund: Fund }) {
  const s = useSession();
  const [amount, setAmount] = useState("10");
  const { error, done, run } = useAction();

  if (!contractConfigured()) {
    return (
      <div className="card">
        <Notice tone="gold">
          Contributions open once the contract is deployed and configured.
        </Notice>
      </div>
    );
  }

  return (
    <div className="card stack">
      {fund.status === "open" ? (
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              const stroops = parseUsdc(amount);
              const remaining = BigInt(fund.target) - BigInt(fund.raised);
              if (stroops > remaining)
                throw new Error(`At most ${formatUsdc(remaining)} is still needed.`);
              const res = await s.call("contribute", [
                arg.address(s.address ?? ""),
                arg.u64(fund.id),
                arg.i128(stroops),
              ]);
              return `Thank you. Your ${formatUsdc(stroops)} is locked for this purpose. Transaction ${res.txHash.slice(0, 10)}…`;
            });
          }}
        >
          <h2 style={{ margin: 0 }}>Sponsor this fund</h2>
          <label>
            Amount (USDC)
            <input
              inputMode="decimal"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
              }}
            />
          </label>
          <p className="small muted" style={{ margin: 0 }}>
            Purpose-locked: it can only pay approved suppliers for this fund&apos;s purpose, or be
            refunded to you if the fund is cancelled. It is a gift, not an investment.
          </p>
          {s.address === null ? (
            <Notice>Connect a Stellar wallet holding USDC to contribute.</Notice>
          ) : (
            <button className="btn" data-variant="gold" type="submit" disabled={s.busy !== null}>
              Contribute
            </button>
          )}
        </form>
      ) : fund.status === "cancelled" ? (
        <div className="stack">
          <h2 style={{ margin: 0 }}>Fund cancelled</h2>
          <p className="small">Sponsors can reclaim their share of the unspent balance.</p>
          <button
            className="btn"
            disabled={s.address === null || s.busy !== null}
            onClick={() =>
              void run(async () => {
                const r = await s.call("claim_refund", [
                  arg.address(s.address ?? ""),
                  arg.u64(fund.id),
                ]);
                return `Refund of ${formatUsdc(BigInt(String(r.value)))} sent to your wallet.`;
              })
            }
          >
            Claim my refund
          </button>
        </div>
      ) : (
        <Notice>This fund has reached its goal and is closed to new contributions.</Notice>
      )}
      {s.address !== null && (
        <button
          className="btn"
          data-variant="ghost"
          data-size="sm"
          disabled={s.busy !== null}
          onClick={() =>
            void run(async () => {
              const r = await s.call("sync_passport", [
                arg.address(s.address ?? ""),
                arg.u64(fund.id),
              ]);
              return `Recorded ${String(r.value)} new verified purchase(s) on your on-chain passport.`;
            })
          }
        >
          Record this fund&apos;s impact on my on-chain passport
        </button>
      )}
      {error !== null && <Notice tone="danger">{error}</Notice>}
      {done !== null && <Notice tone="success">{done}</Notice>}
    </div>
  );
}

/** Dispute (sponsors/verifiers/admin, inside the window) or release (anyone, after it). */
export function RequestActions({ request }: { fundId: string; request: PurchaseRequest }) {
  const s = useSession();
  const { error, done, run } = useAction();
  const [reason, setReason] = useState("");
  const [open, setOpen] = useState(false);
  const [mountedAt] = useState(() => Math.floor(Date.now() / 1000));
  if (request.status !== "approved" || !contractConfigured()) return null;
  const now = mountedAt;
  const inWindow = now < request.releasableAt;

  return (
    <div className="stack" style={{ minWidth: 180 }}>
      {inWindow ? (
        <>
          <span className="small muted">Releasable {sinceUnix(request.releasableAt)}</span>
          {s.token !== null && !open && (
            <button
              className="btn"
              data-variant="danger"
              data-size="sm"
              onClick={() => {
                setOpen(true);
              }}
            >
              Dispute
            </button>
          )}
          {open && (
            <form
              className="form"
              onSubmit={(e) => {
                e.preventDefault();
                void run(async () => {
                  const { hash } = await apiSend<{ hash: string }>(
                    "POST",
                    "/commitments/dispute_reason",
                    { reason },
                    s.token,
                  );
                  await s.call("open_dispute", [
                    arg.address(s.address ?? ""),
                    arg.u64(request.id),
                    arg.bytes32(hash),
                  ]);
                  setOpen(false);
                  return "Dispute opened. Payment is frozen until the arbiter decides.";
                });
              }}
            >
              <textarea
                required
                minLength={10}
                rows={3}
                placeholder="What is wrong with this purchase?"
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                }}
              />
              <button className="btn" data-variant="danger" data-size="sm" type="submit">
                Open dispute
              </button>
            </form>
          )}
        </>
      ) : (
        <button
          className="btn"
          data-size="sm"
          disabled={s.address === null || s.busy !== null}
          onClick={() =>
            void run(async () => {
              await s.call("release", [arg.u64(request.id)]);
              return "Payment released to the supplier.";
            })
          }
        >
          Release payment
        </button>
      )}
      {error !== null && (
        <span className="small" style={{ color: "var(--danger)" }}>
          {error}
        </span>
      )}
      {done !== null && (
        <span className="small" style={{ color: "var(--pitch)" }}>
          {done}
        </span>
      )}
    </div>
  );
}
