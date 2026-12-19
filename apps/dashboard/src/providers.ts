// Adapters for GitHub (and GitHub Enterprise), GitLab (and self-managed) and
// Forgejo / Gitea. Each turns the host's REST API into one RepoState. All calls
// run in the browser, so a token only ever goes to its own host.
import type { Change, Ci, Deploy, Provider, Repo, RepoState, Review } from "./types";

export class HttpError extends Error {
  /** For a rate limit: when the host allows requests again (ms since epoch). */
  resetAt?: number;
  constructor(public status: number, message: string) {
    super(message);
  }
}

/**
 * Rate-limit buckets: one per API origin and per "with token" / "without token",
 * because a token gets its own (much larger) quota. A bucket that answered
 * "rate limit reached" gets no calls until its reset time.
 */
export const limitKey = (apiOrigin: string, token?: string) => `${apiOrigin}${token ? "#token" : ""}`;
export const limitedUntil = new Map<string, number>();

/** Last quota a host reported for a bucket (GitHub sends it on every response). */
export interface Quota {
  limit: number;
  remaining: number;
  reset: number; // ms since epoch
}
export const quota = new Map<string, Quota>();

function noteQuota(key: string, res: Response) {
  const limit = Number(res.headers.get("x-ratelimit-limit"));
  const remaining = Number(res.headers.get("x-ratelimit-remaining"));
  const reset = Number(res.headers.get("x-ratelimit-reset")) * 1000;
  if (limit && res.headers.get("x-ratelimit-remaining") !== null) quota.set(key, { limit, remaining, reset });
}

type Get = <T>(url: string) => Promise<T>;

function getter(provider: Provider, token?: string): Get {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (token) {
    if (provider === "github") headers.Authorization = `Bearer ${token}`;
    else if (provider === "gitlab") headers["PRIVATE-TOKEN"] = token;
    else headers.Authorization = `token ${token}`;
  }
  if (provider === "github") headers["X-GitHub-Api-Version"] = "2022-11-28";
  return async <T>(url: string) => {
    let res: Response;
    try {
      res = await fetch(url, { headers });
    } catch {
      throw new HttpError(0, "unreachable: offline, blocked by CORS, or http on an https page");
    }
    const key = limitKey(new URL(url).origin, token);
    noteQuota(key, res);
    if (res.ok) return (await res.json()) as T;
    if (res.status === 401) throw new HttpError(401, "token rejected (401)");
    if ((res.status === 403 || res.status === 429) && res.headers.get("x-ratelimit-remaining") === "0") {
      const reset = Number(res.headers.get("x-ratelimit-reset")) * 1000 || Date.now() + 15 * 60_000;
      limitedUntil.set(key, reset);
      const err = new HttpError(429, "rate limit");
      err.resetAt = reset;
      throw err;
    }
    if (res.status === 404) throw new HttpError(404, token ? "not found (404)" : "not found: private? add a token");
    throw new HttpError(res.status, `HTTP ${res.status}`);
  };
}

/** API root for a web origin. */
export function apiBase(provider: Provider, origin: string): string {
  if (provider === "github") return origin === "https://github.com" ? "https://api.github.com" : `${origin}/api/v3`;
  if (provider === "gitlab") return `${origin}/api/v4`;
  return `${origin}/api/v1`;
}

/** Guess the provider from a host name; anything unknown is treated as Forgejo/Gitea. */
export function guessProvider(origin: string): Provider {
  const host = new URL(origin).hostname;
  if (host === "github.com" || host.startsWith("github.")) return "github";
  if (host === "gitlab.com" || host.includes("gitlab")) return "gitlab";
  return "forgejo";
}

/** Parse "https://host/owner/name(.git)(/-/tree/...)" or "owner/name" (GitHub). */
export function parseRepoUrl(input: string): { origin: string; path: string } | null {
  const s = input.trim().replace(/\.git$/, "").replace(/\/+$/, "");
  if (/^[\w.-]+\/[\w.-]+$/.test(s)) return { origin: "https://github.com", path: s };
  let u: URL;
  try {
    u = new URL(/^[a-z]+:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    return null;
  }
  // Drop GitLab "/-/..." and GitHub/Forgejo "/tree|/pulls|/src/..." suffixes.
  const parts = u.pathname.split("/").filter(Boolean);
  const cut = parts.findIndex((p, i) => p === "-" || (i >= 2 && ["tree", "blob", "src", "pulls", "pull", "issues", "actions", "commits"].includes(p)));
  const segs = cut === -1 ? parts : parts.slice(0, cut);
  if (segs.length < 2) return null;
  // A path below the site root (e.g. https://host/gitea/owner/name) is not supported: keep the last 2+ segments.
  return { origin: u.origin, path: segs.join("/") };
}

const worst = (cis: Ci[]): Ci =>
  cis.includes("failure") ? "failure" : cis.includes("pending") ? "pending" : cis.some((c) => c === "success") ? "success" : "none";
export const summarize = worst;

/* ---------------------------------- GitHub --------------------------------- */

function ghRun(r: { status: string; conclusion: string | null }): Ci {
  if (r.status !== "completed") return "pending";
  if (r.conclusion === "success" || r.conclusion === "neutral") return "success";
  if (r.conclusion === "skipped") return "skipped";
  return "failure";
}

async function github(repo: Repo, get: Get, lite: boolean): Promise<RepoState> {
  const api = `${apiBase("github", repo.origin)}/repos/${repo.path}`;
  type GhRepo = { default_branch: string; private: boolean; html_url: string };
  type GhBranch = { commit: { sha: string } };
  type GhRuns = { check_runs: { name: string; status: string; conclusion: string | null }[] };
  type GhPull = { number: number; title: string; html_url: string; draft: boolean; updated_at: string; user: { login: string }; head: { sha: string } };
  type GhIssue = { number: number; comments: number; pull_request?: unknown };
  type GhReview = { state: string; user: { login: string } };
  type GhDeploy = { id: number; sha: string };
  type GhDeployStatus = { state: string; environment_url?: string };

  const meta = await get<GhRepo>(api);
  const [branch, pulls, issues, deploys] = await Promise.all([
    get<GhBranch>(`${api}/branches/${encodeURIComponent(meta.default_branch)}`),
    get<GhPull[]>(`${api}/pulls?state=open&per_page=50`),
    // Without a token GitHub allows 60 calls an hour, so skip comment counts and the Pages deploy.
    lite ? ([] as GhIssue[]) : get<GhIssue[]>(`${api}/issues?state=open&per_page=100`).catch(() => [] as GhIssue[]),
    lite ? ([] as GhDeploy[]) : get<GhDeploy[]>(`${api}/deployments?environment=github-pages&per_page=1`).catch(() => [] as GhDeploy[]),
  ]);
  const runs = (sha: string) => get<GhRuns>(`${api}/commits/${sha}/check-runs?per_page=100`).then((r) => r.check_runs.map(ghRun)).catch(() => [] as Ci[]);
  const comments = new Map(issues.filter((i) => i.pull_request).map((i) => [i.number, i.comments]));

  let deploy: Deploy | undefined;
  if (deploys[0]) {
    const statuses = await get<GhDeployStatus[]>(`${api}/deployments/${deploys[0].id}/statuses?per_page=1`).catch(() => []);
    const s = statuses[0]?.state;
    deploy = {
      sha: deploys[0].sha,
      url: statuses[0]?.environment_url,
      state: s === "success" ? "success" : s === "failure" || s === "error" ? "failure" : s ? "pending" : "none",
    };
  }

  const changes = await Promise.all(
    pulls.slice(0, 25).map(async (p): Promise<Change> => {
      const [checks, reviews] = await Promise.all([runs(p.head.sha), get<GhReview[]>(`${api}/pulls/${p.number}/reviews?per_page=100`).catch(() => [])]);
      // Latest decisive review per reviewer wins.
      const last = new Map<string, string>();
      for (const r of reviews) if (r.state === "APPROVED" || r.state === "CHANGES_REQUESTED") last.set(r.user.login, r.state);
      const states = [...last.values()];
      const review: Review = p.draft ? "draft" : states.includes("CHANGES_REQUESTED") ? "changes" : states.includes("APPROVED") ? "approved" : "needs-review";
      return { number: p.number, url: p.html_url, title: p.title, author: p.user.login, review, checks, updatedAt: p.updated_at, comments: comments.get(p.number) ?? 0 };
    }),
  );

  return {
    webUrl: meta.html_url,
    private: meta.private,
    branch: meta.default_branch,
    headSha: branch.commit.sha,
    headCi: await runs(branch.commit.sha),
    deploy,
    changes,
  };
}

/* ---------------------------------- GitLab --------------------------------- */

function glStatus(s: string | undefined): Ci {
  if (!s) return "none";
  if (s === "success") return "success";
  if (s === "failed" || s === "canceled") return "failure";
  if (s === "skipped" || s === "manual") return "skipped";
  return "pending";
}

async function gitlab(repo: Repo, get: Get): Promise<RepoState> {
  const api = `${apiBase("gitlab", repo.origin)}/projects/${encodeURIComponent(repo.path)}`;
  type GlProject = { default_branch: string; visibility: string; web_url: string };
  type GlBranch = { commit: { id: string } };
  type GlPipeline = { id: number; status: string };
  type GlJob = { status: string };
  type GlMr = { iid: number; title: string; web_url: string; draft?: boolean; work_in_progress?: boolean; updated_at: string; author: { username: string }; user_notes_count: number; sha: string };
  type GlApprovals = { approved?: boolean; approved_by?: unknown[] };

  const meta = await get<GlProject>(api);
  const [branch, mrs] = await Promise.all([
    get<GlBranch>(`${api}/repository/branches/${encodeURIComponent(meta.default_branch)}`),
    get<GlMr[]>(`${api}/merge_requests?state=opened&per_page=50`),
  ]);
  // One dot per job of the latest pipeline, like GitLab's own MR list.
  const jobs = async (pipes: GlPipeline[]): Promise<Ci[]> => {
    if (!pipes[0]) return [];
    const list = await get<GlJob[]>(`${api}/pipelines/${pipes[0].id}/jobs?per_page=100`).catch(() => null);
    return list ? list.map((j) => glStatus(j.status)) : [glStatus(pipes[0].status)];
  };
  const headPipes = await get<GlPipeline[]>(`${api}/pipelines?sha=${branch.commit.id}&per_page=1`).catch(() => []);

  const changes = await Promise.all(
    mrs.slice(0, 25).map(async (m): Promise<Change> => {
      const [pipes, appr] = await Promise.all([
        get<GlPipeline[]>(`${api}/merge_requests/${m.iid}/pipelines?per_page=1`).catch(() => []),
        get<GlApprovals>(`${api}/merge_requests/${m.iid}/approvals`).catch(() => ({}) as GlApprovals),
      ]);
      const draft = m.draft ?? m.work_in_progress ?? false;
      const approved = appr.approved === true && (appr.approved_by?.length ?? 0) > 0;
      return {
        number: m.iid,
        url: m.web_url,
        title: m.title,
        author: m.author.username,
        review: draft ? "draft" : approved ? "approved" : "needs-review",
        checks: await jobs(pipes),
        updatedAt: m.updated_at,
        comments: m.user_notes_count,
      };
    }),
  );

  return {
    webUrl: meta.web_url,
    private: meta.visibility !== "public",
    branch: meta.default_branch,
    headSha: branch.commit.id,
    headCi: await jobs(headPipes),
    changes,
  };
}

/* ------------------------------ Forgejo / Gitea ----------------------------- */

function fgStatus(s: string | undefined): Ci {
  if (!s) return "none";
  if (s === "success") return "success";
  if (s === "failure" || s === "error") return "failure";
  if (s === "warning") return "success";
  return "pending";
}

async function forgejo(repo: Repo, get: Get): Promise<RepoState> {
  const api = `${apiBase("forgejo", repo.origin)}/repos/${repo.path}`;
  type FgRepo = { default_branch: string; private: boolean; html_url: string };
  type FgBranch = { commit: { id: string } };
  type FgStatus = { state: string; statuses: { status?: string; state?: string }[] | null };
  type FgPull = { number: number; title: string; html_url: string; draft?: boolean; updated_at: string; user: { login: string }; head: { sha: string }; comments: number };
  type FgReview = { state: string; user: { login: string } | null; stale?: boolean; dismissed?: boolean };

  const meta = await get<FgRepo>(api);
  const [branch, pulls] = await Promise.all([
    get<FgBranch>(`${api}/branches/${encodeURIComponent(meta.default_branch)}`),
    get<FgPull[]>(`${api}/pulls?state=open&limit=50`),
  ]);
  const status = (sha: string) =>
    get<FgStatus>(`${api}/commits/${sha}/status`)
      .then((s) => (s.statuses?.length ? s.statuses.map((x) => fgStatus(x.status ?? x.state)) : []))
      .catch(() => [] as Ci[]);

  const changes = await Promise.all(
    pulls.slice(0, 25).map(async (p): Promise<Change> => {
      const [checks, reviews] = await Promise.all([status(p.head.sha), get<FgReview[]>(`${api}/pulls/${p.number}/reviews`).catch(() => [])]);
      const live = reviews.filter((r) => !r.stale && !r.dismissed);
      const draft = p.draft ?? /^(draft|wip)\b|^\[(draft|wip)\]/i.test(p.title);
      const review: Review = draft
        ? "draft"
        : live.some((r) => r.state === "REQUEST_CHANGES")
          ? "changes"
          : live.some((r) => r.state === "APPROVED")
            ? "approved"
            : "needs-review";
      return { number: p.number, url: p.html_url, title: p.title, author: p.user.login, review, checks, updatedAt: p.updated_at, comments: p.comments };
    }),
  );

  return {
    webUrl: meta.html_url,
    private: meta.private,
    branch: meta.default_branch,
    headSha: branch.commit.id,
    headCi: await status(branch.commit.id),
    changes,
  };
}

const adapters = { gitlab, forgejo } as const;

export function loadRepo(repo: Repo, token?: string): Promise<RepoState> {
  const until = limitedUntil.get(limitKey(apiOrigin(repo), token));
  if (until && until > Date.now()) {
    const err = new HttpError(429, "rate limit");
    err.resetAt = until;
    return Promise.reject(err);
  }
  const get = getter(repo.provider, token);
  return repo.provider === "github" ? github(repo, get, !token) : adapters[repo.provider](repo, get);
}

export const apiOrigin = (repo: Pick<Repo, "provider" | "origin">) => new URL(apiBase(repo.provider, repo.origin)).origin;

/** Who a token belongs to on its host, and (GitHub) how much quota it has left. */
export interface Who {
  login?: string;
  error?: string;
  quota?: Quota;
}

export async function whoami(provider: Provider, origin: string, token: string): Promise<Who> {
  const base = apiBase(provider, origin);
  const get = getter(provider, token);
  try {
    const user = await get<{ login?: string; username?: string }>(`${base}/user`);
    const who: Who = { login: user.login ?? user.username };
    if (provider === "github") {
      // /rate_limit does not count against the quota.
      const rl = await get<{ resources: { core: { limit: number; remaining: number; reset: number } } }>(`${base}/rate_limit`).catch(() => undefined);
      if (rl) who.quota = { ...rl.resources.core, reset: rl.resources.core.reset * 1000 };
    }
    return who;
  } catch (e) {
    const err = e as HttpError;
    // Fine-grained GitHub tokens without the user scope still work for repos.
    if (err.status === 403 || err.status === 404) return { error: "token works, but cannot read its user" };
    return { error: err.status === 401 ? "token rejected (401): expired or mistyped" : err.message };
  }
}

/** Ask an unknown host which API it speaks: Forgejo/Gitea answer /api/v1/version, GitLab /api/v4/version (401 without a token). */
export async function detectProvider(origin: string): Promise<Provider> {
  const guess = guessProvider(origin);
  if (guess !== "forgejo") return guess;
  const ok = async (url: string, codes: number[]) => {
    try {
      const r = await fetch(url);
      return r.ok || codes.includes(r.status);
    } catch {
      return false;
    }
  };
  if (await ok(`${origin}/api/v1/version`, [])) return "forgejo";
  if (await ok(`${origin}/api/v4/version`, [401])) return "gitlab";
  return "forgejo";
}
