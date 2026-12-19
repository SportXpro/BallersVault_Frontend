import Link from "next/link";

import { Address, Hash, PageError, Stat, TxLink } from "../../../components/ui";
import { tryGet } from "../../../lib/api";
import { CATEGORY_LABELS, formatUsdc } from "../../../lib/format";
import type { Passport } from "../../../lib/types";

export default async function PassportPage({ params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  const res = await tryGet<Passport>(`/passports/${encodeURIComponent(address)}`);
  if (res.data === null) return <PageError message={res.error} />;
  const p = res.data;

  return (
    <div className="stack">
      <div className="passport stack">
        <div className="spread">
          <div>
            <p className="tagline" style={{ margin: 0 }}>
              Sponsor Impact Passport
            </p>
            <h1 style={{ margin: 0 }}>{p.displayName ?? <Address value={p.sponsor} />}</h1>
          </div>
          <span className="mono small" title={p.sponsor}>
            Non-transferable
          </span>
        </div>
        <div className="grid">
          <Stat value={p.playersSupported} label="Players supported" />
          <Stat value={p.trainingSessionsFunded} label="Training sessions funded" />
          <Stat value={p.trialJourneysFunded} label="Trial journeys funded" />
          <Stat value={p.equipmentPurchasesVerified} label="Equipment purchases verified" />
          <Stat value={formatUsdc(p.totalContributed)} label="Contributed" />
          {p.otherPurchasesVerified > 0 && (
            <Stat value={p.otherPurchasesVerified} label="Other purchases verified" />
          )}
        </div>
        <p className="small" style={{ margin: 0, color: "#b9d3c4" }}>
          This is a record of impact, not an ownership interest in any athlete.
        </p>
      </div>

      <section className="card">
        <h2>Verified receipts</h2>
        <p className="small muted">
          Purchases released after this sponsor joined each fund. Each line is an on-chain payment
          to an approved supplier against a committed invoice.
        </p>
        {p.receipts.length === 0 ? (
          <p className="muted">No verified purchases yet.</p>
        ) : (
          <div className="tableWrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Fund</th>
                  <th>Purpose</th>
                  <th>Paid to</th>
                  <th>Amount</th>
                  <th>Invoice</th>
                  <th>Transaction</th>
                </tr>
              </thead>
              <tbody>
                {p.receipts.map((r) => (
                  <tr key={r.requestId}>
                    <td>
                      <Link href={`/funds/${r.fundId}`}>{r.fundTitle ?? `Fund #${r.fundId}`}</Link>
                    </td>
                    <td>
                      {CATEGORY_LABELS[r.category]}
                      {r.category === "training" && (
                        <span className="muted small"> · {r.units} sessions</span>
                      )}
                    </td>
                    <td>
                      <Address value={r.supplier} label={r.supplierName} />
                    </td>
                    <td className="mono">{formatUsdc(r.amount)}</td>
                    <td>
                      <Hash value={r.invoiceHash} />
                    </td>
                    <td>
                      <TxLink hash={r.releasedTx} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
