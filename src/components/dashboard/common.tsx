"use client";

import { useCallback, useEffect, useState } from "react";

import { apiGet, apiSend, openDocument } from "../../lib/api";
import { useSession } from "../../lib/session";
import type { DocumentMeta } from "../../lib/types";
import { Notice } from "../ui";

/** Loads an authenticated API resource and exposes a reload. */
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters -- caller states the response shape
export function useAuthed<T>(path: string | null) {
  const { token } = useSession();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (token === null || path === null) return;
    let cancelled = false;
    apiGet<T>(path, token).then(
      (d) => {
        if (cancelled) return;
        setData(d);
        setError(null);
      },
      (e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load.");
      },
    );
    return () => {
      cancelled = true;
    };
  }, [path, token, version]);
  const reload = useCallback(() => {
    setVersion((v) => v + 1);
    return Promise.resolve();
  }, []);
  return { data, error, reload };
}

/** Wraps an async action with status/error reporting and a follow-up refresh. */
export function useRunner(after?: () => Promise<void> | void) {
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const run = async (fn: () => Promise<string>) => {
    setError(null);
    setDone(null);
    setRunning(true);
    try {
      setDone(await fn());
      await after?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setRunning(false);
    }
  };
  const feedback = (
    <>
      {error !== null && <Notice tone="danger">{error}</Notice>}
      {done !== null && <Notice tone="success">{done}</Notice>}
    </>
  );
  return { run, running, feedback };
}

export const INDEXING_NOTE =
  "It appears here once the indexer picks up the transaction (a few seconds).";

/** Writes public text, returning the sha256 the contract stores. */
export async function commit(kind: string, body: unknown, token: string | null): Promise<string> {
  return (await apiSend<{ hash: string }>("POST", `/commitments/${kind}`, body, token)).hash;
}

/** Lists documents matching an on-chain hash that the viewer may open. */
export function DocumentsByHash({ sha256 }: { sha256: string | null }) {
  const { token } = useSession();
  const { data } = useAuthed<{ documents: DocumentMeta[] }>(
    sha256 === null ? null : `/documents?sha256=${sha256}`,
  );
  if (sha256 === null) return <span className="muted small">No document yet</span>;
  if (data === null) return null;
  if (data.documents.length === 0)
    return <span className="muted small">Document not uploaded to BallersVault</span>;
  return (
    <span className="row">
      {data.documents.map((d) => (
        <button
          key={d.id}
          className="btn"
          data-variant="ghost"
          data-size="sm"
          onClick={() => void openDocument(d.id, token ?? "")}
        >
          Open {d.filename}
        </button>
      ))}
    </span>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card stack">
      <h2 style={{ margin: 0 }}>{title}</h2>
      {children}
    </section>
  );
}
