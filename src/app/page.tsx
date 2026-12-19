import Link from "next/link";

import { FundCard, Notice, Stat } from "../components/ui";
import { tryGet } from "../lib/api";
import { formatUsdc } from "../lib/format";
import type { Fund, Stats } from "../lib/types";

export default async function Home() {
  const [stats, funds] = await Promise.all([
    tryGet<Stats>("/stats"),
    tryGet<{ funds: Fund[] }>("/funds?status=open"),
  ]);

  return (
    <>
      <section className="hero">
        <p className="tagline">Fund the journey. Verify the progress. Never own the player.</p>
        <h1>Sponsorship for young footballers that proves where every dollar went.</h1>
        <p>
          Sponsor boots, training, or a trip to a trial. Your USDC sits in a Soroban smart contract
          and can only be paid to an approved supplier, after the academy, the supplier and an
          independent verifier have all signed off. You get a verifiable record of your impact. You
          get no stake in the player.
        </p>
        <div className="row">
          <Link className="btn" data-variant="gold" href="/funds">
            Browse open funds
          </Link>
          <Link className="btn" data-variant="ghost" href="/players" style={{ color: "#fff" }}>
            Meet verified players
          </Link>
        </div>
      </section>

      <section className="section card">
        {stats.data === null ? (
          <Notice tone="gold">Live figures are unavailable: {stats.error}</Notice>
        ) : (
          <div className="grid">
            <Stat value={formatUsdc(stats.data.totalRaised)} label="Contributed by sponsors" />
            <Stat value={formatUsdc(stats.data.totalReleased)} label="Paid to verified suppliers" />
            <Stat value={stats.data.verifiedPurchases} label="Purchases independently verified" />
            <Stat value={stats.data.verifiedMilestones} label="Progress milestones attested" />
          </div>
        )}
      </section>

      <section className="section">
        <h2>How a contribution is used</h2>
        <ol className="steps">
          <li className="card">
            <h3>Purpose-locked</h3>
            <p className="small">
              You give to a fund for one player and one purpose, such as football boots. Nobody can
              withdraw it as cash: not the player, the academy or us.
            </p>
          </li>
          <li className="card">
            <h3>Invoice from an approved supplier</h3>
            <p className="small">
              The academy requests a purchase. A registered supplier, approved for that category,
              attaches the invoice. Its fingerprint goes on-chain.
            </p>
          </li>
          <li className="card">
            <h3>Independent approval</h3>
            <p className="small">
              Registered verifiers who are not the academy or the supplier approve. A coach can
              never approve their own request.
            </p>
          </li>
          <li className="card">
            <h3>Dispute window, then payment</h3>
            <p className="small">
              Sponsors and verifiers can dispute before money moves. Then the contract pays the
              supplier directly and your Impact Passport records it.
            </p>
          </li>
        </ol>
      </section>

      <section className="section">
        <div className="spread">
          <h2>Open funds</h2>
          <Link href="/funds">See all</Link>
        </div>
        {funds.data === null ? (
          <Notice tone="gold">{funds.error}</Notice>
        ) : funds.data.funds.length === 0 ? (
          <p className="muted">No funds are open yet.</p>
        ) : (
          <div className="grid">
            {funds.data.funds.slice(0, 6).map((f) => (
              <FundCard key={f.id} fund={f} />
            ))}
          </div>
        )}
      </section>

      <section className="section card">
        <h2>Protecting young players</h2>
        <p>
          Players under 18 need recorded guardian consent before anyone can fund them. Their public
          profile shows a first name, an initial, an age band and a region, never a birth date,
          address, school or document. Identity checks happen privately, and only a fingerprint
          reaches the blockchain.
        </p>
      </section>
    </>
  );
}
