import type { Metadata } from "next";

import { PageError, PlayerCard } from "../../components/ui";
import { tryGet } from "../../lib/api";
import type { PublicPlayer } from "../../lib/types";

export const metadata: Metadata = { title: "Verified players" };

export default async function PlayersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; region?: string; position?: string }>;
}) {
  const sp = await searchParams;
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && v !== "") qs.set(k, v);
  const res = await tryGet<{ players: PublicPlayer[] }>(`/players?${qs.toString()}`);
  if (res.data === null) return <PageError message={res.error} />;

  return (
    <div className="stack">
      <h1>Verified players</h1>
      <p className="muted">
        Every player here was registered by an academy and verified by an independent verifier.
      </p>
      <form className="formRow card" method="get">
        <label>
          Name
          <input name="q" defaultValue={sp.q ?? ""} placeholder="Search by name" />
        </label>
        <label>
          Region
          <input name="region" defaultValue={sp.region ?? ""} placeholder="e.g. Plateau" />
        </label>
        <label>
          Position
          <input name="position" defaultValue={sp.position ?? ""} placeholder="e.g. Striker" />
        </label>
        <div style={{ alignSelf: "end" }}>
          <button className="btn" type="submit">
            Filter
          </button>
        </div>
      </form>
      {res.data.players.length === 0 ? (
        <p className="muted">No verified players match.</p>
      ) : (
        <div className="grid">
          {res.data.players.map((p) => (
            <PlayerCard key={p.id} player={p} />
          ))}
        </div>
      )}
    </div>
  );
}
