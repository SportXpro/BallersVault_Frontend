import Link from "next/link";

import { FundActions, RequestActions } from "../../../components/FundActions";
import {
  Address,
  Badge,
  Hash,
  PageError,
  Progress,
  RequestBadge,
  Stat,
  TxLink,
} from "../../../components/ui";
import { tryGet } from "../../../lib/api";
import { CATEGORY_LABELS, formatUsdc } from "../../../lib/format";
import type { Fund, PublicPlayer, PurchaseRequest } from "../../../lib/types";

interface FundDetail {
  fund: Fund;
  player: PublicPlayer | null;
  contributions: {
    sponsor: string;
    displayName: string | null;
    amount: string;
    refunded: string;
  }[];
  requests: PurchaseRequest[];
}

export default async function FundPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const res = await tryGet<FundDetail>(`/funds/${encodeURIComponent(id)}`);
  if (res.data === null) return <PageError message={res.error} />;
  const { fund, player, contributions, requests } = res.data;

  return (
    <div className="stack">
      <div className="grid2">
        <div className="card stack">
          <div className="row">
            <Badge tone="gold">{CATEGORY_LABELS[fund.category]}</Badge>
            <Badge tone={fund.status === "open" ? "green" : "neutral"}>{fund.status}</Badge>
          </div>
          <h1 style={{ margin: 0 }}>{fund.title ?? `Fund #${fund.id}`}</h1>
          {player !== null && (
            <p className="muted" style={{ margin: 0 }}>
              For <Link href={`/players/${player.id}`}>{player.displayName}</Link> ·{" "}
              {player.position} · {player.region}
            </p>
          )}
          {fund.story !== null && <p>{fund.story}</p>}
          <Progress part={fund.raised} whole={fund.target} label="Raised toward target" />
          <div className="grid">
            <Stat value={formatUsdc(fund.raised)} label={`raised of ${formatUsdc(fund.target)}`} />
            <Stat value={formatUsdc(fund.released)} label="paid to verified suppliers" />
            <Stat value={formatUsdc(fund.committed)} label="reserved by open requests" />
            <Stat value={formatUsdc(fund.available)} label="available to spend" />
          </div>
          <p className="small muted">
            On-chain fund #{fund.id} · description fingerprint <Hash value={fund.metadataHash} />
          </p>
        </div>
        <FundActions fund={fund} />
      </div>

      <section className="card">
        <h2>Where the money goes</h2>
        <p className="small muted">
          Every payment below went to a registered supplier, against an invoice, after independent
          approval and a dispute window.
        </p>
        {requests.length === 0 ? (
          <p className="muted">No purchase requests yet.</p>
        ) : (
          <div className="tableWrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Request</th>
                  <th>Supplier</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Invoice</th>
                  <th>Proof</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td>
                      #{r.id}
                      {r.description !== null && <div className="small muted">{r.description}</div>}
                    </td>
                    <td>
                      <Address value={r.supplier} label={r.supplierName} />
                    </td>
                    <td className="mono">{formatUsdc(r.amount)}</td>
                    <td>
                      <RequestBadge status={r.status} />
                      <div className="small muted">{r.approvals} verifier approval(s)</div>
                    </td>
                    <td>
                      <Hash value={r.invoiceHash} />
                    </td>
                    <td>
                      <TxLink hash={r.releasedTx} />
                    </td>
                    <td>
                      <RequestActions fundId={fund.id} request={r} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <h2>Sponsors</h2>
        {contributions.length === 0 ? (
          <p className="muted">Be the first sponsor.</p>
        ) : (
          <table className="table">
            <tbody>
              {contributions.map((c) => (
                <tr key={c.sponsor}>
                  <td>
                    <Link href={`/passport/${c.sponsor}`}>
                      <Address value={c.sponsor} label={c.displayName} />
                    </Link>
                  </td>
                  <td className="mono">{formatUsdc(c.amount)}</td>
                  <td className="small muted">
                    {c.refunded !== "0" && `refunded ${formatUsdc(c.refunded)}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
