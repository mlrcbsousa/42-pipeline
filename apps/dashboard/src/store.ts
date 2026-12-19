// Everything the board remembers lives in this browser's localStorage:
// repos you added, seeded repos you hid, and one token per host. Nothing is
// sent anywhere except the host each token belongs to.
import type { Provider, Repo, Result } from "./types";

const K = { repos: "board.repos.v1", hidden: "board.hidden.v1", tokens: "board.tokens.v1", cache: "board.cache.v1", theme: "board.theme", view: "board.view", open: "board.open.v1" };

const read = <T>(key: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, v: unknown) => localStorage.setItem(key, JSON.stringify(v));

export const repoId = (provider: Provider, origin: string, path: string) => `${provider}:${origin}/${path}`.toLowerCase();

/** Normalise a site URL to end with "/" so version.json resolves inside it. */
export const siteUrl = (u?: string) => (u ? (u.endsWith("/") ? u : `${u}/`) : undefined);

export function makeRepo(r: Omit<Repo, "id">): Repo {
  return { ...r, demoUrl: siteUrl(r.demoUrl), docsUrl: siteUrl(r.docsUrl), id: repoId(r.provider, r.origin, r.path) };
}

export const store = {
  added: () => read<Repo[]>(K.repos, []),
  hidden: () => new Set(read<string[]>(K.hidden, [])),
  tokens: () => read<Record<string, string>>(K.tokens, {}),
  cache: () => read<Record<string, Result>>(K.cache, {}),
  theme: () => localStorage.getItem(K.theme) as "light" | "dark" | null,
  view: (): "compact" | "full" => (localStorage.getItem(K.view) === "full" ? "full" : "compact"),
  setView(v: "compact" | "full") {
    localStorage.setItem(K.view, v);
  },
  /** Repos expanded in the compact view. */
  open: () => new Set(read<string[]>(K.open, [])),
  /** Expand (or collapse) these repos in one go. */
  setOpen(ids: string[], open: boolean) {
    const s = this.open();
    for (const id of ids) open ? s.add(id) : s.delete(id);
    write(K.open, [...s]);
  },
  toggleOpen(id: string): boolean {
    const s = this.open();
    const now = !s.delete(id);
    if (now) s.add(id);
    write(K.open, [...s]);
    return now;
  },

  /** Seeds (minus hidden) followed by added repos; an added repo overrides a seed with the same id. */
  repos(seeds: Repo[]): Repo[] {
    const hidden = this.hidden();
    const added = this.added();
    const ids = new Set(added.map((r) => r.id));
    return [...seeds.filter((s) => !hidden.has(s.id) && !ids.has(s.id)), ...added];
  },
  add(repo: Repo) {
    write(K.repos, [...this.added().filter((r) => r.id !== repo.id), repo]);
    const hidden = this.hidden();
    if (hidden.delete(repo.id)) write(K.hidden, [...hidden]);
  },
  remove(repo: Repo) {
    write(K.repos, this.added().filter((r) => r.id !== repo.id));
    if (repo.seeded) write(K.hidden, [...this.hidden(), repo.id]);
    const c = this.cache();
    delete c[repo.id];
    write(K.cache, c);
  },
  restoreSeeds() {
    localStorage.removeItem(K.hidden);
  },
  setToken(origin: string, token: string) {
    const t = this.tokens();
    if (token) t[origin] = token;
    else delete t[origin];
    write(K.tokens, t);
  },
  saveResult(r: Result) {
    const c = this.cache();
    c[r.repo.id] = r;
    write(K.cache, c);
  },
  setTheme(t: "light" | "dark") {
    localStorage.setItem(K.theme, t);
  },

  /** Config to move to another device. Tokens are left out on purpose. */
  exportConfig: () => JSON.stringify({ repos: read<Repo[]>(K.repos, []), hidden: read<string[]>(K.hidden, []) }, null, 2),
  importConfig(text: string): number {
    const data = JSON.parse(text) as { repos?: Repo[]; hidden?: string[] };
    if (!Array.isArray(data.repos)) throw new Error("expected { repos: [...] }");
    const repos = data.repos.filter((r) => r && typeof r.path === "string" && typeof r.origin === "string").map((r) => makeRepo({ ...r }));
    for (const r of repos) this.add(r);
    if (Array.isArray(data.hidden)) write(K.hidden, [...new Set([...this.hidden(), ...data.hidden])]);
    return repos.length;
  },
};
