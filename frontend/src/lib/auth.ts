import { apiFetch } from "./api";

export type User = { id: string; name: string; email: string };

/** Where to go after login. Only same-site paths are allowed. */
function nextPath(): string {
  const next = new URLSearchParams(window.location.search).get("next");
  if (!next) return "/";
  try {
    const url = new URL(next, window.location.origin);
    return url.origin === window.location.origin ? url.pathname + url.search : "/";
  } catch {
    return "/";
  }
}

// Login and logout do full page loads to drop redirects the router prefetched
// under the previous login state.
export async function authenticate(
  action: "login" | "signup",
  fields: Record<string, string>,
): Promise<void> {
  await apiFetch<User>(`/auth/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(fields),
  });
  window.location.replace(nextPath());
}

export async function logout(): Promise<void> {
  await apiFetch("/auth/logout", { method: "POST" });
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full load intended
  window.location.assign("/");
}
