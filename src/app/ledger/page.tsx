import type { Metadata } from "next";

import { PageError, TxLink } from "../../components/ui";
import { tryGet } from "../../lib/api";
import type { ActivityEvent } from "../../lib/types";

export const metadata: Metadata = { title: "Transparent ledger" };

const LABELS: Record<string, string> = {
  init: "Contract initialised",
  config: "Configuration changed",
  paused: "Pause state changed",
  admin: "Admin changed",
  role_set: "Role registered or changed",
  player: "Player registered",
  player_ok: "Player verified",
  fund: "Fund created",
  fund_status: "Fund status changed",
  contribute: "Contribution",
  request: "Purchase requested",
  invoice: "Invoice attached",
  approve: "Verifier approval",
  request_status: "Request status changed",
  dispute: "Dispute opened",
  dispute_resolved: "Dispute resolved",
  released: "Payment released to supplier",
  refund: "Refund claimed",
  milestone: "Milestone proposed",
  milestone_decided: "Milestone decided",
  passport: "Passport synced",
};

export default async function LedgerPage() {
  const res = await tryGet<{ events: ActivityEvent[] }>("/activity");
  if (res.data === null) return <PageError message={res.error} />;
  return (
    <div className="stack">
      <h1>Transparent ledger</h1>
      <p className="muted">
        Every state change of the BallersVault contract, as indexed from the Stellar network.
      </p>
      <div className="card tableWrap">
        <table className="table">
          <thead>
            <tr>
              <th>Ledger</th>
              <th>Event</th>
              <th>Details</th>
              <th>Transaction</th>
            </tr>
          </thead>
          <tbody>
            {res.data.events.map((e) => (
              <tr key={e.id}>
                <td className="mono">{e.ledger}</td>
                <td>{LABELS[e.name] ?? e.name}</td>
                <td className="mono small" style={{ maxWidth: 420, wordBreak: "break-all" }}>
                  {Object.entries(e.data)
                    .filter(([k]) => k !== "kind")
                    .map(([k, v]) => `${k}=${String(v)}`)
                    .join(" ")}
                </td>
                <td>
                  <TxLink hash={e.txHash} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {res.data.events.length === 0 && <p className="muted">No activity indexed yet.</p>}
      </div>
    </div>
  );
}
