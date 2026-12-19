"use client";

import { apiUpload } from "../../lib/api";
import { arg } from "../../lib/contract";
import { formatUsdc } from "../../lib/format";
import { useSession } from "../../lib/session";
import type { DocumentMeta, PurchaseRequest } from "../../lib/types";
import { Hash, RequestBadge, TxLink } from "../ui";
import { INDEXING_NOTE, Section, useAuthed, useRunner } from "./common";

export function SupplierDashboard() {
  const { data, error, reload } = useAuthed<{ requests: PurchaseRequest[] }>("/supplier/requests");
  if (error !== null)
    return (
      <p className="notice" data-tone="danger">
        {error}
      </p>
    );
  if (data === null) return <p className="muted">Loading…</p>;
  const waiting = data.requests.filter((r) => r.status === "awaiting_invoice");
  return (
    <div className="stack">
      <Section title={`Requests waiting for your invoice (${waiting.length})`}>
        {waiting.length === 0 && <p className="muted">Nothing waiting.</p>}
        {waiting.map((r) => (
          <AttachInvoice key={r.id} request={r} reload={reload} />
        ))}
      </Section>
      <Section title="All requests naming you">
        <table className="table">
          <tbody>
            {data.requests.map((r) => (
              <tr key={r.id}>
                <td>
                  #{r.id} · {r.description ?? "–"}
                </td>
                <td className="mono">{formatUsdc(r.amount)}</td>
                <td>
                  <RequestBadge status={r.status} />
                </td>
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
      </Section>
    </div>
  );
}

function AttachInvoice({
  request,
  reload,
}: {
  request: PurchaseRequest;
  reload: () => Promise<void>;
}) {
  const s = useSession();
  const { run, running, feedback } = useRunner(reload);
  return (
    <div className="card stack">
      <div className="spread">
        <strong>Request #{request.id}</strong>
        <span className="mono">{formatUsdc(request.amount)}</span>
      </div>
      <p className="small" style={{ margin: 0 }}>
        {request.description} · {request.units} unit(s)
        {request.items?.map((i) => ` · ${i.name} × ${i.quantity}`)}
      </p>
      <label>
        Upload your invoice (PDF or image)
        <input
          type="file"
          accept="application/pdf,image/*"
          disabled={running}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file === undefined) return;
            void run(async () => {
              const up = await apiUpload<{ document: DocumentMeta }>(
                "/documents",
                { kind: "invoice" },
                file,
                s.token ?? "",
              );
              await s.call("attach_invoice", [
                arg.address(s.address ?? ""),
                arg.u64(request.id),
                arg.bytes32(up.document.sha256),
              ]);
              return `Invoice committed on-chain. Verifiers can now review it. ${INDEXING_NOTE}`;
            });
          }}
        />
      </label>
      {feedback}
    </div>
  );
}
