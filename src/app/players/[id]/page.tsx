import { Badge, FundCard, PageError } from "../../../components/ui";
import { tryGet } from "../../../lib/api";
import { MILESTONE_LABELS, shortAddress } from "../../../lib/format";
import type { Fund, Milestone, PublicPlayer } from "../../../lib/types";

export default async function PlayerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const res = await tryGet<{ player: PublicPlayer; funds: Fund[]; milestones: Milestone[] }>(
    `/players/${encodeURIComponent(id)}`,
  );
  if (res.data === null) return <PageError message={res.error} />;
  const { player, funds, milestones } = res.data;

  return (
    <div className="stack">
      <div className="card">
        <div className="spread">
          <h1 style={{ margin: 0 }}>{player.displayName}</h1>
          <div className="row">
            {player.verified ? (
              <Badge>Identity verified</Badge>
            ) : (
              <Badge tone="neutral">Not yet verified</Badge>
            )}
            {player.isMinor && <Badge tone="info">Under-18 protected profile</Badge>}
          </div>
        </div>
        <p className="muted">
          {player.position} · {player.ageBand} · {player.region} ·{" "}
          {player.academy.name ?? shortAddress(player.academy.address)}
        </p>
        {player.bio !== "" && <p>{player.bio}</p>}
        {player.isMinor && (
          <p className="small muted">
            Guardian consent {player.guardianConsentRecorded ? "is recorded" : "is pending"}.
            Personal details of under-18 players are never published.
          </p>
        )}
      </div>

      <section>
        <h2>Funds</h2>
        {funds.length === 0 ? (
          <p className="muted">No funds yet.</p>
        ) : (
          <div className="grid">
            {funds.map((f) => (
              <FundCard key={f.id} fund={f} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2>Verified progress</h2>
        {milestones.length === 0 ? (
          <p className="muted">No verified milestones yet.</p>
        ) : (
          <ul className="stack" style={{ listStyle: "none", padding: 0 }}>
            {milestones.map((m) => (
              <li key={m.id} className="card spread">
                <strong>{MILESTONE_LABELS[m.kind]}</strong>
                <span className="small muted">
                  Attested by verifier{" "}
                  <span className="mono">{shortAddress(m.verifier ?? "")}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
