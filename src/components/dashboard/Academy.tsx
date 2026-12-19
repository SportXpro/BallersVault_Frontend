"use client";

import Link from "next/link";
import { useState } from "react";

import { apiSend, apiUpload } from "../../lib/api";
import { arg } from "../../lib/contract";
import {
  CATEGORY_CODES,
  CATEGORY_LABELS,
  formatUsdc,
  MILESTONE_CODES,
  MILESTONE_LABELS,
  parseUsdc,
} from "../../lib/format";
import { useSession } from "../../lib/session";
import type {
  Category,
  DirectoryEntry,
  DocumentMeta,
  Fund,
  Milestone,
  MilestoneKind,
  PrivatePlayer,
  PurchaseRequest,
} from "../../lib/types";
import { Badge, RequestBadge } from "../ui";
import { commit, INDEXING_NOTE, Section, useAuthed, useRunner } from "./common";

interface Overview {
  players: PrivatePlayer[];
  funds: Fund[];
  requests: PurchaseRequest[];
  milestones: Milestone[];
}

export function AcademyDashboard() {
  const { data, error, reload } = useAuthed<Overview>("/academy/overview");
  if (error !== null)
    return (
      <p className="notice" data-tone="danger">
        {error}
      </p>
    );
  if (data === null) return <p className="muted">Loading…</p>;
  const verified = data.players.filter((p) => p.verified && p.chainPlayerId !== null);
  return (
    <div className="stack">
      <Players players={data.players} reload={reload} />
      <NewFund players={verified} reload={reload} />
      <NewRequest funds={data.funds} reload={reload} />
      <NewMilestone players={verified} reload={reload} />
      <FundsList funds={data.funds} reload={reload} />
      <RequestsList requests={data.requests} reload={reload} />
      <Section title="Milestones">
        {data.milestones.length === 0 ? (
          <p className="muted">None proposed yet.</p>
        ) : (
          <ul>
            {data.milestones.map((m) => (
              <li key={m.id}>
                {MILESTONE_LABELS[m.kind]} (player #{m.chainPlayerId}):{" "}
                <Badge
                  tone={
                    m.status === "verified" ? "green" : m.status === "rejected" ? "danger" : "info"
                  }
                >
                  {m.status}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

function Players({ players, reload }: { players: PrivatePlayer[]; reload: () => Promise<void> }) {
  const s = useSession();
  const { run, running, feedback } = useRunner(reload);
  const [form, setForm] = useState({
    publicName: "",
    legalName: "",
    dateOfBirth: "",
    position: "",
    region: "",
    bio: "",
    guardianName: "",
    guardianContact: "",
    guardianRelationship: "",
  });
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => {
    setForm({ ...form, [k]: e.target.value });
  };

  return (
    <Section title="Players">
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            const guardian =
              form.guardianName === ""
                ? undefined
                : {
                    name: form.guardianName,
                    contact: form.guardianContact,
                    relationship: form.guardianRelationship,
                  };
            const created = await apiSend<{ id: string; profileHash: string; isMinor: boolean }>(
              "POST",
              "/players",
              {
                publicName: form.publicName,
                legalName: form.legalName,
                dateOfBirth: form.dateOfBirth,
                position: form.position,
                region: form.region,
                ...(form.bio === "" ? {} : { bio: form.bio }),
                ...(guardian === undefined ? {} : { guardian }),
              },
              s.token,
            );
            await s.call("register_player", [
              arg.address(s.address ?? ""),
              arg.bytes32(created.profileHash),
              arg.bool(created.isMinor),
            ]);
            return `Player registered on-chain with an identity fingerprint only. A verifier must now confirm their identity${created.isMinor ? " and guardian consent" : ""}. ${INDEXING_NOTE}`;
          });
        }}
      >
        <h3 style={{ margin: 0 }}>Register a player</h3>
        <div className="formRow">
          <label>
            Public name
            <input required minLength={2} value={form.publicName} onChange={set("publicName")} />
          </label>
          <label>
            Legal name (private)
            <input required minLength={2} value={form.legalName} onChange={set("legalName")} />
          </label>
          <label>
            Date of birth (private)
            <input required type="date" value={form.dateOfBirth} onChange={set("dateOfBirth")} />
          </label>
          <label>
            Position
            <input required minLength={2} value={form.position} onChange={set("position")} />
          </label>
          <label>
            Region or state
            <input required minLength={2} value={form.region} onChange={set("region")} />
          </label>
        </div>
        <label>
          Short public bio (no school, address or contact details)
          <textarea rows={2} maxLength={1000} value={form.bio} onChange={set("bio")} />
        </label>
        <p className="small muted" style={{ margin: 0 }}>
          Required for players under 18 (kept private):
        </p>
        <div className="formRow">
          <label>
            Guardian name
            <input value={form.guardianName} onChange={set("guardianName")} />
          </label>
          <label>
            Guardian phone or email
            <input value={form.guardianContact} onChange={set("guardianContact")} />
          </label>
          <label>
            Relationship
            <input value={form.guardianRelationship} onChange={set("guardianRelationship")} />
          </label>
        </div>
        <button className="btn" type="submit" disabled={running}>
          Save privately and register on-chain
        </button>
      </form>
      {feedback}
      <div className="tableWrap">
        <table className="table">
          <thead>
            <tr>
              <th>Player</th>
              <th>Status</th>
              <th>Guardian consent document</th>
            </tr>
          </thead>
          <tbody>
            {players.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link href={`/players/${p.id}`}>{p.publicName}</Link>
                  <div className="small muted">
                    {p.legalName} · {p.dateOfBirth}
                  </div>
                </td>
                <td>
                  {p.verified ? (
                    <Badge>Verified · #{p.chainPlayerId}</Badge>
                  ) : p.registeredOnChain ? (
                    <Badge tone="info">Awaiting verifier</Badge>
                  ) : (
                    <RegisterButton player={p} reload={reload} />
                  )}
                </td>
                <td>{p.isMinor && <ConsentUpload playerId={p.id} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}

function RegisterButton({
  player,
  reload,
}: {
  player: PrivatePlayer;
  reload: () => Promise<void>;
}) {
  const s = useSession();
  const { run, running, feedback } = useRunner(reload);
  return (
    <div className="stack">
      <Badge tone="neutral">Not on-chain</Badge>
      <button
        className="btn"
        data-size="sm"
        disabled={running}
        onClick={() =>
          void run(async () => {
            await s.call("register_player", [
              arg.address(s.address ?? ""),
              arg.bytes32(player.profileHash),
              arg.bool(player.registeredAsMinor),
            ]);
            return INDEXING_NOTE;
          })
        }
      >
        Register on-chain
      </button>
      {feedback}
    </div>
  );
}

function ConsentUpload({ playerId }: { playerId: string }) {
  const s = useSession();
  const { run, running, feedback } = useRunner();
  return (
    <div className="stack">
      <input
        type="file"
        accept="application/pdf,image/*"
        disabled={running}
        aria-label="Upload signed guardian consent"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file === undefined) return;
          void run(async () => {
            const res = await apiUpload<{ document: DocumentMeta }>(
              "/documents",
              { kind: "guardian_consent", playerId },
              file,
              s.token ?? "",
            );
            return `Consent stored privately (fingerprint ${res.document.sha256.slice(0, 10)}…). A verifier will review it.`;
          });
        }}
      />
      {feedback}
    </div>
  );
}

function NewFund({ players, reload }: { players: PrivatePlayer[]; reload: () => Promise<void> }) {
  const s = useSession();
  const { run, running, feedback } = useRunner(reload);
  const [playerId, setPlayerId] = useState("");
  const [category, setCategory] = useState<Category>("equipment");
  const [target, setTarget] = useState("100");
  const [title, setTitle] = useState("");
  const [story, setStory] = useState("");

  return (
    <Section title="Open a purpose-locked fund">
      {players.length === 0 ? (
        <p className="muted">You need a verified player first.</p>
      ) : (
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              const player = players.find((p) => p.id === playerId);
              if (player?.chainPlayerId == null) throw new Error("Choose a verified player.");
              const hash = await commit("fund_metadata", { title, story }, s.token);
              await s.call("create_fund", [
                arg.address(s.address ?? ""),
                arg.u64(player.chainPlayerId),
                arg.enumU32(CATEGORY_CODES[category]),
                arg.i128(parseUsdc(target)),
                arg.bytes32(hash),
              ]);
              return `Fund opened. ${INDEXING_NOTE}`;
            });
          }}
        >
          <div className="formRow">
            <label>
              Player
              <select
                required
                value={playerId}
                onChange={(e) => {
                  setPlayerId(e.target.value);
                }}
              >
                <option value="">Choose…</option>
                {players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.publicName} (#{p.chainPlayerId})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Purpose
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value as Category);
                }}
              >
                {(Object.keys(CATEGORY_LABELS) as Category[]).map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Target (USDC)
              <input
                required
                inputMode="decimal"
                value={target}
                onChange={(e) => {
                  setTarget(e.target.value);
                }}
              />
            </label>
          </div>
          <label>
            Title
            <input
              required
              minLength={3}
              maxLength={100}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
              }}
              placeholder="Boots for the new season"
            />
          </label>
          <label>
            What the money is for (public; no personal details)
            <textarea
              required
              minLength={10}
              maxLength={2000}
              rows={3}
              value={story}
              onChange={(e) => {
                setStory(e.target.value);
              }}
            />
          </label>
          <button className="btn" type="submit" disabled={running}>
            Open fund
          </button>
        </form>
      )}
      {feedback}
    </Section>
  );
}

function NewRequest({ funds, reload }: { funds: Fund[]; reload: () => Promise<void> }) {
  const s = useSession();
  const { run, running, feedback } = useRunner(reload);
  const { data: dir } = useAuthed<{ entries: DirectoryEntry[] }>("/directory?role=supplier");
  const spendable = funds.filter((f) => f.status !== "cancelled" && BigInt(f.available) > 0n);
  const [fundId, setFundId] = useState("");
  const [supplier, setSupplier] = useState("");
  const [amount, setAmount] = useState("");
  const [units, setUnits] = useState("1");
  const [description, setDescription] = useState("");
  const [item, setItem] = useState("");
  const fund = spendable.find((f) => f.id === fundId);
  const suppliers = (dir?.entries ?? []).filter(
    (e) => fund === undefined || e.categories.includes(fund.category),
  );

  return (
    <Section title="Request a purchase from an approved supplier">
      {spendable.length === 0 ? (
        <p className="muted">No fund has money available yet.</p>
      ) : (
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              const hash = await commit(
                "request_details",
                { description, items: [{ name: item, quantity: Number(units) }] },
                s.token,
              );
              await s.call("submit_request", [
                arg.address(s.address ?? ""),
                arg.u64(fundId),
                arg.address(supplier),
                arg.i128(parseUsdc(amount)),
                arg.u32(Number(units)),
                arg.bytes32(hash),
              ]);
              return `Request submitted and the amount reserved. The supplier must now attach the invoice. ${INDEXING_NOTE}`;
            });
          }}
        >
          <div className="formRow">
            <label>
              Fund
              <select
                required
                value={fundId}
                onChange={(e) => {
                  setFundId(e.target.value);
                  setSupplier("");
                }}
              >
                <option value="">Choose…</option>
                {spendable.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.title ?? `#${f.id}`} · {formatUsdc(f.available)} available
                  </option>
                ))}
              </select>
            </label>
            <label>
              Supplier
              <select
                required
                value={supplier}
                onChange={(e) => {
                  setSupplier(e.target.value);
                }}
              >
                <option value="">Choose…</option>
                {suppliers.map((d) => (
                  <option key={d.address} value={d.address}>
                    {d.name ?? d.address}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Amount (USDC)
              <input
                required
                inputMode="decimal"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                }}
              />
            </label>
            <label>
              Units (pairs, sessions, trips)
              <input
                required
                type="number"
                min={1}
                value={units}
                onChange={(e) => {
                  setUnits(e.target.value);
                }}
              />
            </label>
          </div>
          <div className="formRow">
            <label>
              Item
              <input
                required
                value={item}
                onChange={(e) => {
                  setItem(e.target.value);
                }}
                placeholder="Firm-ground boots, size 42"
              />
            </label>
            <label>
              Description (public)
              <input
                required
                minLength={3}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                }}
              />
            </label>
          </div>
          <button className="btn" type="submit" disabled={running}>
            Submit request
          </button>
        </form>
      )}
      {feedback}
    </Section>
  );
}

function NewMilestone({
  players,
  reload,
}: {
  players: PrivatePlayer[];
  reload: () => Promise<void>;
}) {
  const s = useSession();
  const { run, running, feedback } = useRunner(reload);
  const [playerId, setPlayerId] = useState("");
  const [kind, setKind] = useState<MilestoneKind>("training_block");
  const [file, setFile] = useState<File | null>(null);

  return (
    <Section title="Record proof of progress">
      {players.length === 0 ? (
        <p className="muted">You need a verified player first.</p>
      ) : (
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              const player = players.find((p) => p.id === playerId);
              if (player?.chainPlayerId == null || file === null)
                throw new Error("Choose a player and evidence file.");
              const up = await apiUpload<{ document: DocumentMeta }>(
                "/documents",
                { kind: "milestone_evidence", playerId: player.id },
                file,
                s.token ?? "",
              );
              await s.call("propose_milestone", [
                arg.address(s.address ?? ""),
                arg.u64(player.chainPlayerId),
                arg.enumU32(MILESTONE_CODES[kind]),
                arg.bytes32(up.document.sha256),
              ]);
              return `Milestone proposed. An independent verifier will review the evidence. ${INDEXING_NOTE}`;
            });
          }}
        >
          <div className="formRow">
            <label>
              Player
              <select
                required
                value={playerId}
                onChange={(e) => {
                  setPlayerId(e.target.value);
                }}
              >
                <option value="">Choose…</option>
                {players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.publicName}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Milestone
              <select
                value={kind}
                onChange={(e) => {
                  setKind(e.target.value as MilestoneKind);
                }}
              >
                {(Object.keys(MILESTONE_LABELS) as MilestoneKind[]).map((k) => (
                  <option key={k} value={k}>
                    {MILESTONE_LABELS[k]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Evidence (kept private)
              <input
                required
                type="file"
                accept="application/pdf,image/*"
                onChange={(e) => {
                  setFile(e.target.files?.[0] ?? null);
                }}
              />
            </label>
          </div>
          <button className="btn" type="submit" disabled={running}>
            Propose milestone
          </button>
        </form>
      )}
      {feedback}
    </Section>
  );
}

function FundsList({ funds, reload }: { funds: Fund[]; reload: () => Promise<void> }) {
  const s = useSession();
  const { run, running, feedback } = useRunner(reload);
  return (
    <Section title="Your funds">
      {funds.length === 0 ? (
        <p className="muted">No funds yet.</p>
      ) : (
        <table className="table">
          <tbody>
            {funds.map((f) => (
              <tr key={f.id}>
                <td>
                  <Link href={`/funds/${f.id}`}>{f.title ?? `#${f.id}`}</Link>
                  <div className="small muted">
                    {CATEGORY_LABELS[f.category]} · {f.status}
                  </div>
                </td>
                <td className="mono">
                  {formatUsdc(f.raised)} / {formatUsdc(f.target)}
                </td>
                <td className="row">
                  {f.status === "open" && (
                    <button
                      className="btn"
                      data-variant="ghost"
                      data-size="sm"
                      disabled={running}
                      onClick={() =>
                        void run(async () => {
                          await s.call("close_fund", [arg.address(s.address ?? ""), arg.u64(f.id)]);
                          return "Fund closed to new contributions.";
                        })
                      }
                    >
                      Close
                    </button>
                  )}
                  {f.status !== "cancelled" && (
                    <button
                      className="btn"
                      data-variant="danger"
                      data-size="sm"
                      disabled={running}
                      onClick={() =>
                        void run(async () => {
                          await s.call("cancel_fund", [
                            arg.address(s.address ?? ""),
                            arg.u64(f.id),
                          ]);
                          return "Fund cancelled. Sponsors can now claim refunds.";
                        })
                      }
                    >
                      Cancel and refund
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {feedback}
    </Section>
  );
}

function RequestsList({
  requests,
  reload,
}: {
  requests: PurchaseRequest[];
  reload: () => Promise<void>;
}) {
  const s = useSession();
  const { run, running, feedback } = useRunner(reload);
  return (
    <Section title="Your purchase requests">
      {requests.length === 0 ? (
        <p className="muted">No requests yet.</p>
      ) : (
        <table className="table">
          <tbody>
            {requests.map((r) => (
              <tr key={r.id}>
                <td>
                  #{r.id} · {r.description ?? "–"}
                </td>
                <td className="mono">{formatUsdc(r.amount)}</td>
                <td>
                  <RequestBadge status={r.status} />
                </td>
                <td>
                  {["awaiting_invoice", "awaiting_approval", "approved"].includes(r.status) && (
                    <button
                      className="btn"
                      data-variant="ghost"
                      data-size="sm"
                      disabled={running}
                      onClick={() =>
                        void run(async () => {
                          await s.call("cancel_request", [
                            arg.address(s.address ?? ""),
                            arg.u64(r.id),
                          ]);
                          return "Request cancelled; the money is back in the fund.";
                        })
                      }
                    >
                      Cancel
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {feedback}
    </Section>
  );
}
