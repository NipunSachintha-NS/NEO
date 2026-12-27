// Same-origin path, forwarded to the backend by the rewrite in next.config.ts,
// so the session cookie works whichever port the frontend runs on.
const API_URL = "/api";

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, init);
  if (!res.ok) {
    // Backend errors are JSON with a message; anything else means it's unreachable.
    const body = (await res.json().catch(() => null)) as { message?: string } | null;
    throw new Error(body?.message ?? "Could not reach the server. Please try again.");
  }
  return res.json() as Promise<T>;
}
