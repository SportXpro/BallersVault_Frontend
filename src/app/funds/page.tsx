import type { Metadata } from "next";
import Link from "next/link";

import { FundCard, PageError } from "../../components/ui";
import { tryGet } from "../../lib/api";
import { CATEGORY_LABELS } from "../../lib/format";
import type { Category, Fund } from "../../lib/types";

export const metadata: Metadata = { title: "Funds" };

export default async function FundsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; status?: string }>;
}) {
  const sp = await searchParams;
  const qs = new URLSearchParams({ status: sp.status ?? "open" });
  if (sp.category !== undefined && sp.category !== "") qs.set("category", sp.category);
  const res = await tryGet<{ funds: Fund[] }>(`/funds?${qs.toString()}`);
  if (res.data === null) return <PageError message={res.error} />;

  return (
    <div className="stack">
      <h1>Purpose-locked funds</h1>
      <p className="muted">Each fund can only pay approved suppliers for its stated purpose.</p>
      <div className="row">
        <Link
          className="btn"
          data-variant={sp.category === undefined ? undefined : "ghost"}
          href="/funds"
        >
          All
        </Link>
        {(Object.keys(CATEGORY_LABELS) as Category[]).map((c) => (
          <Link
            key={c}
            className="btn"
            data-variant={sp.category === c ? undefined : "ghost"}
            href={`/funds?category=${c}`}
          >
            {CATEGORY_LABELS[c]}
          </Link>
        ))}
      </div>
      {res.data.funds.length === 0 ? (
        <p className="muted">No open funds in this category.</p>
      ) : (
        <div className="grid">
          {res.data.funds.map((f) => (
            <FundCard key={f.id} fund={f} />
          ))}
        </div>
      )}
    </div>
  );
}
