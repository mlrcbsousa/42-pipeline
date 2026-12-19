// One tracked repository, on any git host.
export type Provider = "github" | "gitlab" | "forgejo"; // forgejo also covers Gitea

export interface Repo {
  id: string; // `${provider}:${origin}/${path}`, stable key
  provider: Provider;
  origin: string; // web origin, e.g. https://github.com or https://git.example.com
  path: string; // owner/name (GitLab: group/sub/name)
  name?: string; // display name
  demoUrl?: string; // site that serves version.json (demo or docs root)
  docsUrl?: string;
  seeded?: boolean; // came from the registry at build time
}

// CI result of one check, pipeline or commit status.
export type Ci = "success" | "failure" | "pending" | "skipped" | "none";

export type Review = "draft" | "needs-review" | "approved" | "changes";

export interface Change {
  number: number;
  url: string;
  title: string;
  author: string;
  review: Review;
  checks: Ci[];
  updatedAt: string;
  comments: number;
}

// What a demo site says it is running (written by every build as version.json).
export interface Stamp {
  version: string;
  sha: string;
  built?: string;
}

export type Live =
  | { kind: "none" } // no demo URL configured
  | { kind: "ok"; stamp: Stamp }
  | { kind: "down"; error: string };

export interface Deploy {
  state: Ci; // last deployment to Pages (GitHub only)
  sha?: string;
  url?: string;
}

export interface RepoState {
  webUrl: string;
  private: boolean;
  branch: string;
  headSha: string;
  headCi: Ci[];
  deploy?: Deploy;
  changes: Change[];
}

export interface Result {
  repo: Repo;
  state?: RepoState;
  error?: string;
  /** The host's API rate limit was hit; the API part is unknown until this time (ms). */
  limitedUntil?: number;
  live: Live;
  checkedAt: string;
}
