import type { Metadata } from "next";

import { Address, Badge, PageError } from "../../components/ui";
import { tryGet } from "../../lib/api";
import { CATEGORY_LABELS } from "../../lib/format";
import type { DirectoryEntry } from "../../lib/types";

export const metadata: Metadata = { title: "Directory" };

const TITLES = {
  academy: "Academies",
  verifier: "Independent verifiers and scouts",
  supplier: "Approved suppliers",
} as const;

export default async function DirectoryPage() {
  const res = await tryGet<{ entries: DirectoryEntry[] }>("/directory");
  if (res.data === null) return <PageError message={res.error} />;
  const entries = res.data.entries;
  return (
    <div className="stack">
      <h1>Directory</h1>
      <p className="muted">
        Every participant is registered on-chain by the protocol admin. One address holds one role,
        so nobody can approve their own payment.
      </p>
      {(["academy", "verifier", "supplier"] as const).map((role) => (
        <section key={role} className="card">
          <h2>{TITLES[role]}</h2>
          <table className="table">
            <tbody>
              {entries
                .filter((e) => e.role === role)
                .map((e) => (
                  <tr key={e.address}>
                    <td>
                      <strong>{e.name ?? "Unnamed"}</strong>
                      {e.country !== null && <span className="muted small"> · {e.country}</span>}
                    </td>
                    <td>
                      <Address value={e.address} />
                    </td>
                    <td>
                      <div className="row">
                        {e.categories.map((c) => (
                          <Badge key={c} tone="gold">
                            {CATEGORY_LABELS[c]}
                          </Badge>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          {!entries.some((e) => e.role === role) && <p className="muted">None registered yet.</p>}
        </section>
      ))}
    </div>
  );
}
