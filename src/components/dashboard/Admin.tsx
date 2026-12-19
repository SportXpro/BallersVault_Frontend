"use client";

import { useState } from "react";

import { arg } from "../../lib/contract";
import { CATEGORY_CODES, CATEGORY_LABELS } from "../../lib/format";
import { useSession } from "../../lib/session";
import type { Category, Dispute } from "../../lib/types";
import { Address, Badge } from "../ui";
import { commit, INDEXING_NOTE, Section, useAuthed, useRunner } from "./common";

interface Overview {
  disputes: Dispute[];
  roles: {
    address: string;
    role: string;
    categories: number;
    active: boolean;
    name: string | null;
  }[];
  config: { verifierThreshold: number | null; disputeWindowSecs: number | null; paused: boolean };
}

const ROLE_CODES = { academy: 1, supplier: 2, verifier: 3 } as const;

export function AdminDashboard() {
  const { data, error, reload } = useAuthed<Overview>("/admin/overview");
  if (error !== null)
    return (
      <p className="notice" data-tone="danger">
        {error}
      </p>
    );
  if (data === null) return <p className="muted">Loading…</p>;
  return (
    <div className="stack">
      <Disputes disputes={data.disputes} reload={reload} />
      <RegisterRole reload={reload} />
      <Roles roles={data.roles} reload={reload} />
      <Config config={data.config} reload={reload} />
    </div>
  );
}

function Disputes({ disputes, reload }: { disputes: Dispute[]; reload: () => Promise<void> }) {
  const s = useSession();
  const { run, running, feedback } = useRunner(reload);
  const [decision, setDecision] = useState<Record<string, string>>({});
  const resolve = (d: Dispute, upheld: boolean) =>
    void run(async () => {
      const text = decision[d.id] ?? "";
      const hash = await commit("resolution", { decision: text }, s.token);
      await s.call("resolve_dispute", [arg.u64(d.id), arg.bool(upheld), arg.bytes32(hash)]);
      return upheld
        ? "Dispute upheld; request rejected and funds returned."
        : "Dispute dismissed; payment can be released.";
    });
  return (
    <Section title={`Open disputes (${disputes.length})`}>
      {disputes.length === 0 && <p className="muted">No open disputes.</p>}
      {disputes.map((d) => (
        <div key={d.id} className="card stack">
          <strong>
            Dispute #{d.id} on request #{d.requestId}
          </strong>
          <p className="small" style={{ margin: 0 }}>
            Opened by <Address value={d.openedBy} />: {d.reason ?? "(no published reason)"}
          </p>
          <textarea
            rows={2}
            placeholder="Your decision and why (published)"
            value={decision[d.id] ?? ""}
            onChange={(e) => {
              setDecision({ ...decision, [d.id]: e.target.value });
            }}
          />
          <div className="row">
            <button
              className="btn"
              data-variant="danger"
              data-size="sm"
              disabled={running || (decision[d.id] ?? "").length < 10}
              onClick={() => {
                resolve(d, true);
              }}
            >
              Uphold (reject payment)
            </button>
            <button
              className="btn"
              data-size="sm"
              disabled={running || (decision[d.id] ?? "").length < 10}
              onClick={() => {
                resolve(d, false);
              }}
            >
              Dismiss (allow payment)
            </button>
          </div>
        </div>
      ))}
      {feedback}
    </Section>
  );
}

function RegisterRole({ reload }: { reload: () => Promise<void> }) {
  const s = useSession();
  const { run, running, feedback } = useRunner(reload);
  const [address, setAddress] = useState("");
  const [role, setRole] = useState<keyof typeof ROLE_CODES>("academy");
  const [name, setName] = useState("");
  const [country, setCountry] = useState("");
  const [cats, setCats] = useState<Category[]>([]);
  return (
    <Section title="Register an academy, supplier or verifier">
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            const mask =
              role === "supplier" ? cats.reduce((m, c) => m | (1 << CATEGORY_CODES[c]), 0) : 0;
            if (role === "supplier" && mask === 0)
              throw new Error("Choose at least one category for a supplier.");
            const hash = await commit("role_metadata", { name, country }, s.token);
            await s.call("set_role", [
              arg.address(address),
              arg.enumU32(ROLE_CODES[role]),
              arg.u32(mask),
              arg.bytes32(hash),
            ]);
            return `Role registered. ${INDEXING_NOTE}`;
          });
        }}
      >
        <div className="formRow">
          <label>
            Stellar address
            <input
              required
              pattern="G[A-Z2-7]{55}"
              value={address}
              onChange={(e) => {
                setAddress(e.target.value.trim());
              }}
            />
          </label>
          <label>
            Role
            <select
              value={role}
              onChange={(e) => {
                setRole(e.target.value as keyof typeof ROLE_CODES);
              }}
            >
              <option value="academy">Academy</option>
              <option value="supplier">Supplier</option>
              <option value="verifier">Verifier / scout</option>
            </select>
          </label>
          <label>
            Organisation name
            <input
              required
              minLength={2}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
              }}
            />
          </label>
          <label>
            Country
            <input
              required
              minLength={2}
              value={country}
              onChange={(e) => {
                setCountry(e.target.value);
              }}
            />
          </label>
        </div>
        {role === "supplier" && (
          <fieldset className="row">
            <legend className="small">Approved categories</legend>
            {(Object.keys(CATEGORY_LABELS) as Category[]).map((c) => (
              <label key={c} className="row" style={{ flexDirection: "row" }}>
                <input
                  type="checkbox"
                  checked={cats.includes(c)}
                  onChange={(e) => {
                    setCats(e.target.checked ? [...cats, c] : cats.filter((x) => x !== c));
                  }}
                />
                {CATEGORY_LABELS[c]}
              </label>
            ))}
          </fieldset>
        )}
        <button className="btn" type="submit" disabled={running}>
          Register on-chain
        </button>
      </form>
      {feedback}
    </Section>
  );
}

function Roles({ roles, reload }: { roles: Overview["roles"]; reload: () => Promise<void> }) {
  const s = useSession();
  const { run, running, feedback } = useRunner(reload);
  return (
    <Section title="Registered participants">
      <table className="table">
        <tbody>
          {roles.map((r) => (
            <tr key={r.address}>
              <td>{r.name ?? "–"}</td>
              <td>
                <Address value={r.address} />
              </td>
              <td>
                <Badge tone={r.active ? "green" : "neutral"}>
                  {r.role}
                  {r.active ? "" : " (inactive)"}
                </Badge>
              </td>
              <td>
                {r.active && (
                  <button
                    className="btn"
                    data-variant="ghost"
                    data-size="sm"
                    disabled={running}
                    onClick={() =>
                      void run(async () => {
                        await s.call("deactivate_role", [arg.address(r.address)]);
                        return "Role deactivated.";
                      })
                    }
                  >
                    Deactivate
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {feedback}
    </Section>
  );
}

function Config({ config, reload }: { config: Overview["config"]; reload: () => Promise<void> }) {
  const s = useSession();
  const { run, running, feedback } = useRunner(reload);
  const [threshold, setThreshold] = useState(String(config.verifierThreshold ?? 2));
  const [hours, setHours] = useState(
    String(Math.round((config.disputeWindowSecs ?? 86400) / 3600)),
  );
  return (
    <Section title="Protocol settings">
      <div className="formRow">
        <label>
          Independent verifier approvals per payment
          <input
            type="number"
            min={1}
            max={10}
            value={threshold}
            onChange={(e) => {
              setThreshold(e.target.value);
            }}
          />
        </label>
        <label>
          Dispute window (hours)
          <input
            type="number"
            min={0}
            max={720}
            value={hours}
            onChange={(e) => {
              setHours(e.target.value);
            }}
          />
        </label>
      </div>
      <div className="row">
        <button
          className="btn"
          disabled={running}
          onClick={() =>
            void run(async () => {
              await s.call("set_config", [
                arg.u32(Number(threshold)),
                arg.u64(Number(hours) * 3600),
              ]);
              return "Settings updated.";
            })
          }
        >
          Save settings
        </button>
        <button
          className="btn"
          data-variant={config.paused ? undefined : "danger"}
          disabled={running}
          onClick={() =>
            void run(async () => {
              await s.call("set_paused", [arg.bool(!config.paused)]);
              return config.paused ? "Unpaused." : "Paused. Disputes and refunds remain available.";
            })
          }
        >
          {config.paused ? "Unpause protocol" : "Pause protocol"}
        </button>
      </div>
      {feedback}
    </Section>
  );
}
