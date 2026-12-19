import { PUBLIC_API_URL } from "../config/network";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function base(): string {
  // Server components may reach the API on a private address.
  if (typeof window === "undefined") {
    const internal = process.env.API_URL;
    if (internal !== undefined && internal.trim() !== "") return internal.trim();
  }
  return PUBLIC_API_URL;
}

async function parse<T>(res: Response): Promise<T> {
  const text = await res.text();
  const body: unknown = text === "" ? {} : JSON.parse(text);
  if (!res.ok) {
    const b = body as { error?: string; message?: string };
    throw new ApiError(
      res.status,
      b.error ?? "error",
      b.message ?? `Request failed (${res.status}).`,
    );
  }
  return body as T;
}

function headers(token: string | null | undefined, json: boolean): HeadersInit {
  const h: Record<string, string> = {};
  if (json) h["content-type"] = "application/json";
  if (token) h.authorization = `Bearer ${token}`;
  return h;
}

 
export async function apiGet<T>(path: string, token?: string | null): Promise<T> {
  const res = await fetch(`${base()}${path}`, {
    headers: headers(token, false),
    cache: "no-store",
  });
  return parse<T>(res);
}

export async function apiSend<T>(
  method: "POST" | "PUT" | "PATCH",
  path: string,
  body: unknown,
  token?: string | null,
): Promise<T> {
  const res = await fetch(`${base()}${path}`, {
    method,
    headers: headers(token, true),
    body: JSON.stringify(body ?? {}),
  });
  return parse<T>(res);
}

export async function apiUpload<T>(
  path: string,
  fields: Record<string, string>,
  file: File,
  token: string,
): Promise<T> {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.append(k, v);
  form.append("file", file); // last, so the server reads fields first
  const res = await fetch(`${base()}${path}`, {
    method: "POST",
    headers: headers(token, false),
    body: form,
  });
  return parse<T>(res);
}

/** Downloads a protected document with the session token and opens it. */
export async function openDocument(id: string, token: string): Promise<void> {
  const res = await fetch(`${base()}/documents/${id}/file`, { headers: headers(token, false) });
  if (!res.ok) throw new ApiError(res.status, "download", "You cannot open this document.");
  const url = URL.createObjectURL(await res.blob());
  window.open(url, "_blank", "noopener");
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 60_000);
}

/** For server components: returns null instead of throwing so pages can render an error state. */
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters -- caller states the response shape
export async function tryGet<T>(
  path: string,
): Promise<{ data: T; error: null } | { data: null; error: string }> {
  try {
    return { data: await apiGet<T>(path), error: null };
  } catch (e) {
    return {
      data: null,
      error: e instanceof ApiError ? e.message : "The BallersVault API is unreachable right now.",
    };
  }
}
