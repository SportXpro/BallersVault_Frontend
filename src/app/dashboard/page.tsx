"use client";

import Link from "next/link";
import { useState } from "react";

import { AcademyDashboard } from "../../components/dashboard/Academy";
import { AdminDashboard } from "../../components/dashboard/Admin";
import { Section, useRunner } from "../../components/dashboard/common";
import { SupplierDashboard } from "../../components/dashboard/Supplier";
import { VerifierDashboard } from "../../components/dashboard/Verifier";
import { Notice } from "../../components/ui";
import { apiSend } from "../../lib/api";
import { useSession } from "../../lib/session";

const ROLE_TITLES = {
  academy: "Academy",
  verifier: "Verifier",
  supplier: "Supplier",
  admin: "Protocol admin",
  sponsor: "Sponsor",
} as const;

export default function DashboardPage() {
  const s = useSession();

  if (s.address === null) {
    return (
      <div className="stack">
        <h1>Dashboard</h1>
        <Notice>Connect your Stellar wallet (top right) to continue.</Notice>
      </div>
    );
  }
  if (s.token === null || s.me === null) {
    return (
      <div className="stack">
        <h1>Dashboard</h1>
        <Notice>
          Sign in by approving a one-time sign-in request in your wallet. It costs nothing and is
          never submitted.
        </Notice>
        <div>
          <button className="btn" onClick={() => void s.signIn()} disabled={s.busy !== null}>
            Sign in with wallet
          </button>
        </div>
      </div>
    );
  }

  const role = s.me.role;
  return (
    <div className="stack">
      <div className="spread">
        <h1 style={{ margin: 0 }}>{ROLE_TITLES[role]} dashboard</h1>
        <Link href={`/passport/${s.me.address}`}>My impact passport →</Link>
      </div>
      {role === "academy" && <AcademyDashboard />}
      {role === "verifier" && <VerifierDashboard />}
      {role === "supplier" && <SupplierDashboard />}
      {role === "admin" && <AdminDashboard />}
      {role === "sponsor" && (
        <Notice>
          As a sponsor you can <Link href="/funds">fund a purpose-locked goal</Link>, dispute a
          suspicious purchase during its dispute window, and follow every verified purchase in your
          passport. Academies, suppliers and verifiers are registered by the protocol admin.
        </Notice>
      )}
      <Profile />
      <PairDevice />
    </div>
  );
}

function Profile() {
  const s = useSession();
  const { run, running, feedback } = useRunner(s.refreshMe);
  const [displayName, setDisplayName] = useState(s.me?.displayName ?? "");
  const [organization, setOrganization] = useState(s.me?.organization ?? "");
  return (
    <Section title="Your public profile">
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            await apiSend("PUT", "/me/profile", { displayName, organization }, s.token);
            return "Saved.";
          });
        }}
      >
        <div className="formRow">
          <label>
            Display name
            <input
              maxLength={80}
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
              }}
            />
          </label>
          <label>
            Organisation
            <input
              maxLength={120}
              value={organization}
              onChange={(e) => {
                setOrganization(e.target.value);
              }}
            />
          </label>
        </div>
        <button className="btn" data-variant="ghost" type="submit" disabled={running}>
          Save
        </button>
      </form>
      {feedback}
    </Section>
  );
}

function PairDevice() {
  const s = useSession();
  const [code, setCode] = useState<{ code: string; expiresAt: string } | null>(null);
  const { run, running, feedback } = useRunner();
  return (
    <Section title="Use BallersVault on your phone">
      <p className="small muted" style={{ margin: 0 }}>
        Generate a one-time code and enter it in the BallersVault mobile app. It expires in 5
        minutes.
      </p>
      {code !== null && (
        <p className="mono" style={{ fontSize: "2rem", letterSpacing: "0.2em", margin: 0 }}>
          {code.code}
        </p>
      )}
      <div>
        <button
          className="btn"
          data-variant="ghost"
          disabled={running}
          onClick={() =>
            void run(async () => {
              setCode(
                await apiSend<{ code: string; expiresAt: string }>(
                  "POST",
                  "/auth/pairing-codes",
                  {},
                  s.token,
                ),
              );
              return "Code created.";
            })
          }
        >
          Create pairing code
        </button>
      </div>
      {feedback}
    </Section>
  );
}
