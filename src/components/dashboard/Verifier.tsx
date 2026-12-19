"use client";

import { useState } from "react";

import { apiGet, openDocument } from "../../lib/api";
import { arg } from "../../lib/contract";
import { formatUsdc, MILESTONE_LABELS } from "../../lib/format";
import { useSession } from "../../lib/session";
import type {
  Dispute,
  DocumentMeta,
  Milestone,
  PrivatePlayer,
  PurchaseRequest,
} from "../../lib/types";
import { Badge } from "../ui";
import { commit, DocumentsByHash, INDEXING_NOTE, Section, useAuthed, useRunner } from "./common";

interface Queue {
  players: PrivatePlayer[];
  requests: PurchaseRequest[];
  milestones: Milestone[];
  disputes: Dispute[];
}

export function VerifierDashboard() {
  const { data, error, reload } = useAuthed<Queue>("/verifier/queue");
  if (error !== null)
    return (
      <p className="notice" data-tone="danger">
        {error}
      </p>
    );
  if (data === null) return <p className="muted">Loading…</p>;
  return (
    <div className="stack">
      <p className="notice">
        You are an independent check. Never approve for an academy or supplier you are connected to;
        the contract already stops an address approving its own request.
      </p>
      <Section title={`Players awaiting identity verification (${data.players.length})`}>
        {data.players.length === 0 && <p className="muted">Nothing to verify.</p>}
        {data.players.map((p) => (
          <VerifyPlayer key={p.id} player={p} reload={reload} />
        ))}
      </Section>
      <Section title={`Purchase requests awaiting approval (${data.requests.length})`}>
        {data.requests.length === 0 && <p className="muted">Nothing to review.</p>}
        {data.requests.map((r) => (
          <ReviewRequest key={r.id} request={r} reload={reload} />
        ))}
      </Section>
      <Section title={`Milestones awaiting attestation (${data.milestones.length})`}>
        {data.milestones.length === 0 && <p className="muted">Nothing to attest.</p>}
        {data.milestones.map((m) => (
          <ReviewMilestone key={m.id} milestone={m} reload={reload} />
        ))}
      </Section>
      <Section title="Open disputes">
        {data.disputes.length === 0 ? (
          <p className="muted">None.</p>
        ) : (
          <ul>
            {data.disputes.map((d) => (
              <li key={d.id}>
                Request #{d.requestId}: {d.reason ?? "(reason not published)"}
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

function VerifyPlayer({ player, reload }: { player: PrivatePlayer; reload: () => Promise<void> }) {
  const s = useSession();
  const { run, running, feedback } = useRunner(reload);
  const [docs, setDocs] = useState<DocumentMeta[] | null>(null);
  const [consent, setConsent] = useState("");

  return (
    <div className="card stack">
      <div className="spread">
        <strong>
          {player.legalName} <span className="muted">({player.publicName})</span>
        </strong>
        <span className="row">
          <Badge tone="neutral">#{player.chainPlayerId}</Badge>
          {player.registeredAsMinor && <Badge tone="info">Minor</Badge>}
        </span>
      </div>
      <p className="small" style={{ margin: 0 }}>
        Born {player.dateOfBirth} · {player.position} · {player.region}
        {player.guardian !== null && (
          <>
            {" "}
            · Guardian: {player.guardian.name} ({player.guardian.relationship}),{" "}
            {player.guardian.contact}
          </>
        )}
      </p>
      {docs === null ? (
        <button
          className="btn"
          data-variant="ghost"
          data-size="sm"
          onClick={() =>
            void apiGet<{ documents: DocumentMeta[] }>(
              `/players/${player.id}/private`,
              s.token,
            ).then((r) => {
              setDocs(r.documents);
            })
          }
        >
          Show documents
        </button>
      ) : (
        <div className="stack">
          {docs.length === 0 && <span className="muted small">No documents uploaded.</span>}
          {docs.map((d) => (
            <div key={d.id} className="row small">
              <button
                className="btn"
                data-variant="ghost"
                data-size="sm"
                onClick={() => void openDocument(d.id, s.token ?? "")}
              >
                Open {d.kind}: {d.filename}
              </button>
              {d.kind === "guardian_consent" && (
                <label className="row" style={{ flexDirection: "row" }}>
                  <input
                    type="radio"
                    name={`consent-${player.id}`}
                    value={d.sha256}
                    onChange={() => {
                      setConsent(d.sha256);
                    }}
                  />
                  Use as consent record
                </label>
              )}
            </div>
          ))}
        </div>
      )}
      <button
        className="btn"
        data-size="sm"
        disabled={running || (player.registeredAsMinor && consent === "")}
        onClick={() =>
          void run(async () => {
            await s.call("verify_player", [
              arg.address(s.address ?? ""),
              arg.u64(player.chainPlayerId ?? "0"),
              consent === "" ? arg.none() : arg.bytes32(consent),
            ]);
            return `Player verified. ${INDEXING_NOTE}`;
          })
        }
      >
        {player.registeredAsMinor ? "Verify identity and guardian consent" : "Verify identity"}
      </button>
      {feedback}
    </div>
  );
}

function ReviewRequest({
  request,
  reload,
}: {
  request: PurchaseRequest;
  reload: () => Promise<void>;
}) {
  const s = useSession();
  const { run, running, feedback } = useRunner(reload);
  const [reason, setReason] = useState("");
  return (
    <div className="card stack">
      <div className="spread">
        <strong>
          Request #{request.id} · fund #{request.fundId}
        </strong>
        <span className="mono">{formatUsdc(request.amount)}</span>
      </div>
      <p className="small" style={{ margin: 0 }}>
        {request.description} · {request.units} unit(s) · supplier{" "}
        {request.supplierName ?? request.supplier} · {request.approvals} approval(s) so far
      </p>
      <DocumentsByHash sha256={request.invoiceHash} />
      <div className="row">
        <button
          className="btn"
          data-size="sm"
          disabled={running || request.approvedByMe === true}
          onClick={() =>
            void run(async () => {
              await s.call("approve_request", [arg.address(s.address ?? ""), arg.u64(request.id)]);
              return "Approval recorded.";
            })
          }
        >
          {request.approvedByMe === true ? "You approved" : "Approve"}
        </button>
        <input
          placeholder="Reason for rejection"
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
          }}
        />
        <button
          className="btn"
          data-variant="danger"
          data-size="sm"
          disabled={running || reason.length < 10}
          onClick={() =>
            void run(async () => {
              const hash = await commit("dispute_reason", { reason }, s.token);
              await s.call("reject_request", [
                arg.address(s.address ?? ""),
                arg.u64(request.id),
                arg.bytes32(hash),
              ]);
              return "Request rejected; the money returns to the fund.";
            })
          }
        >
          Reject
        </button>
      </div>
      {feedback}
    </div>
  );
}

function ReviewMilestone({
  milestone,
  reload,
}: {
  milestone: Milestone;
  reload: () => Promise<void>;
}) {
  const s = useSession();
  const { run, running, feedback } = useRunner(reload);
  const decide = (approve: boolean) =>
    void run(async () => {
      await s.call("decide_milestone", [
        arg.address(s.address ?? ""),
        arg.u64(milestone.id),
        arg.bool(approve),
        arg.none(),
      ]);
      return approve ? "Milestone attested." : "Milestone rejected.";
    });
  return (
    <div className="card stack">
      <strong>
        {MILESTONE_LABELS[milestone.kind]} · player #{milestone.chainPlayerId}
      </strong>
      <DocumentsByHash sha256={milestone.evidenceHash} />
      <div className="row">
        <button
          className="btn"
          data-size="sm"
          disabled={running}
          onClick={() => {
            decide(true);
          }}
        >
          Attest
        </button>
        <button
          className="btn"
          data-variant="danger"
          data-size="sm"
          disabled={running}
          onClick={() => {
            decide(false);
          }}
        >
          Reject
        </button>
      </div>
      {feedback}
    </div>
  );
}
