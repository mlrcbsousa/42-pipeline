// Demo sites board: every hosted docs/demo site with the version it serves,
// the default branch's CI, the Pages deploy and the open pull/merge requests,
// for repos on GitHub, GitLab and Forgejo/Gitea (public, private, self-hosted).
import { apiOrigin, detectProvider, HttpError, limitKey, loadRepo, parseRepoUrl, quota, summarize, whoami, type Who } from "./providers";
import { makeRepo, siteUrl, store } from "./store";
import type { Change, Ci, Live, Provider, Repo, Result, Stamp } from "./types";
import { renderUpdates } from "./updates";

declare const __SEEDS__: Omit<Repo, "id">[];
const SEEDS: Repo[] = __SEEDS__.map((s) => makeRepo({ ...s, seeded: true }));
const REFRESH_MS = 120_000;

const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const short = (sha?: string) => (sha ? sha.slice(0, 7) : "");
const safeUrl = (u?: string) => (u && /^https?:\/\//i.test(u) ? u : "#");

const clock = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const hostName = (repo: Repo) => (repo.provider === "github" && repo.origin === "https://github.com" ? "GitHub" : new URL(repo.origin).host);

export function age(iso?: string, now = Date.now()): string {
  if (!iso) return "";
  const s = Math.max(0, (now - Date.parse(iso)) / 1000);
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

/* ------------------------------------ data ----------------------------------- */

const results = new Map<string, Result>(Object.entries(store.cache()));
const loading = new Set<string>();
let filter: "all" | "attention" = "all";
let view: "compact" | "full" = "compact";
let query = "";
/** Token check per host origin: who it belongs to, or why it failed. */
const auth = new Map<string, Who>();

const nameOf = (repo: Repo) => repo.name ?? repo.path.split("/").pop()!;
const matches = (repo: Repo) => {
  if (!query) return true;
  const hay = `${nameOf(repo)} ${repo.path} ${new URL(repo.origin).host}`.toLowerCase();
  return query.toLowerCase().split(/\s+/).every((w) => hay.includes(w));
};
const shown = (repo: Repo) => matches(repo) && (filter === "all" || needsAttention(results.get(repo.id)));
const hosts = () => [...new Set(store.repos(SEEDS).map((r) => r.origin))];
const providerOf = (origin: string) => store.repos(SEEDS).find((r) => r.origin === origin)!.provider;
const hostLabel = (origin: string) => (origin === "https://github.com" ? "GitHub" : origin === "https://gitlab.com" ? "GitLab" : new URL(origin).host);
const num = (n: number) => n.toLocaleString("en-US");

/** Ask each host with a token who it belongs to. Runs on load and whenever tokens change. */
async function checkTokens() {
  const tokens = store.tokens();
  auth.clear();
  await Promise.all(
    hosts()
      .filter((h) => tokens[h])
      .map(async (h) => auth.set(h, await whoami(providerOf(h), h, tokens[h]))),
  );
  renderSummary();
  if ($<HTMLDialogElement>("#settings").open) renderTokens();
}

/** Quota for a host as the board uses it now: with its token if it has one. */
function quotaFor(origin: string) {
  const token = store.tokens()[origin];
  const key = limitKey(apiOrigin({ provider: providerOf(origin), origin }), token);
  return quota.get(key) ?? auth.get(origin)?.quota;
}

function authText(origin: string): { tone: string; text: string } {
  const token = store.tokens()[origin];
  const q = quotaFor(origin);
  const left = q ? ` · ${num(q.remaining)}/${num(q.limit)} left` : "";
  if (!token) return { tone: "muted", text: `${hostLabel(origin)}: no token${left}` };
  const who = auth.get(origin);
  if (!who) return { tone: "muted", text: `${hostLabel(origin)}: checking token…` };
  if (who.error?.startsWith("token rejected")) return { tone: "bad", text: `${hostLabel(origin)}: ${who.error}` };
  return { tone: "ok", text: `${hostLabel(origin)}: token${who.login ? ` of ${who.login}` : ""}${left}` };
}

async function fetchStamp(url?: string): Promise<Live> {
  if (!url) return { kind: "none" };
  try {
    const res = await fetch(new URL("version.json", url), { cache: "no-store" });
    if (!res.ok) return { kind: "down", error: `version.json: HTTP ${res.status}` };
    const stamp = (await res.json()) as Stamp;
    if (!stamp?.sha) return { kind: "down", error: "version.json has no sha" };
    return { kind: "ok", stamp };
  } catch {
    return { kind: "down", error: "site unreachable" };
  }
}

async function refresh(repo: Repo) {
  loading.add(repo.id);
  renderRepo(repo);
  const token = store.tokens()[repo.origin];
  const [state, live] = await Promise.all([
    loadRepo(repo, token).catch((e: unknown) => (e instanceof HttpError ? e : new HttpError(0, String(e)))),
    fetchStamp(repo.demoUrl),
  ]);
  const result: Result =
    state instanceof HttpError
      ? state.resetAt
        ? { repo, limitedUntil: state.resetAt, live, checkedAt: new Date().toISOString() }
        : { repo, error: state.message, live, checkedAt: new Date().toISOString() }
      : { repo, state, live, checkedAt: new Date().toISOString() };
  // Rate limited: keep the last state we had (marked stale by the banner) rather than blanking it.
  const prev = results.get(repo.id);
  if (result.limitedUntil && prev?.state) result.state = prev.state;
  results.set(repo.id, result);
  store.saveResult(result);
  loading.delete(repo.id);
  renderRepo(repo);
  renderSummary();
}

async function refreshAll() {
  const queue = [...store.repos(SEEDS)];
  const worker = async () => {
    for (let r = queue.shift(); r; r = queue.shift()) await refresh(r);
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  $("#updated").textContent = `Updated ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
}

/* ------------------------------------ status ---------------------------------- */

type Site = { tone: "ok" | "up" | "warn" | "bad" | "muted"; label: string; detail: string };

export function siteStatus(r?: Result): Site {
  if (!r) return { tone: "muted", label: "checking", detail: "" };
  const live = r.live;
  if (live.kind === "none") return { tone: "muted", label: "no site", detail: "add a demo URL to track it" };
  if (live.kind === "down") return { tone: "bad", label: "down", detail: live.error };
  const { stamp } = live;
  const head = r.state?.headSha;
  const v = `${stamp.version}${stamp.built ? ` · built ${age(stamp.built)} ago` : ""}`;
  // The site answers but main is unknown (rate limit or API error): it is up, not "live = head".
  if (!head) return { tone: "up", label: "up", detail: `${v} · ${short(stamp.sha)}` };
  if (head.startsWith(stamp.sha) || stamp.sha.startsWith(head)) return { tone: "ok", label: "live = head", detail: v };
  if (r.limitedUntil) return { tone: "up", label: "up", detail: `${v} · ${short(stamp.sha)}` }; // head may be stale
  const deploying = r.state?.deploy?.state === "pending" || summarize(r.state?.headCi ?? []) === "pending";
  return { tone: "warn", label: deploying ? "deploying" : "behind", detail: `${v} · head ${short(head)}` };
}

const needsAttention = (r?: Result) =>
  !!r && (!!r.error || ["bad", "warn"].includes(siteStatus(r).tone) || summarize(r.state?.headCi ?? []) === "failure" || r.state?.deploy?.state === "failure");

/* ------------------------------------ render ---------------------------------- */

const ICON: Record<Ci, string> = {
  success: '<circle cx="8" cy="8" r="6.5"/><path d="M5 8.2l2 2 4-4.2"/>',
  failure: '<circle cx="8" cy="8" r="6.5"/><path d="M5.8 5.8l4.4 4.4M10.2 5.8l-4.4 4.4"/>',
  pending: '<circle cx="8" cy="8" r="6.5" stroke-dasharray="3 2.2"/>',
  skipped: '<circle cx="8" cy="8" r="6.5"/><path d="M5.2 8h5.6"/>',
  none: '<circle cx="8" cy="8" r="6.5"/>',
};
const dot = (c: Ci) => `<svg class="ci ci-${c}" viewBox="0 0 16 16" role="img" aria-label="${c}"><title>${c}</title>${ICON[c]}</svg>`;
const dots = (cs: Ci[], max = 8) =>
  cs.length ? `${cs.slice(0, max).map(dot).join("")}${cs.length > max ? `<span class="more">+${cs.length - max}</span>` : ""}` : `<span class="faint">no CI</span>`;

const PROVIDER: Record<Provider, string> = { github: "GitHub", gitlab: "GitLab", forgejo: "Forgejo" };
const prefix = (p: Provider) => (p === "gitlab" ? "!" : "#");

function changeRow(c: Change, p: Provider): string {
  const overall = summarize(c.checks);
  return `<li class="change" data-review="${c.review}">
    <span class="mark">${c.review === "approved" ? dot("success") : overall === "failure" ? dot("failure") : ""}</span>
    <a class="num mono" href="${esc(safeUrl(c.url))}" target="_blank" rel="noopener">${prefix(p)}${c.number}</a>
    <span class="review">${c.review}</span>
    <span class="checks">${dots(c.checks)}</span>
    <span class="age mono" title="updated ${esc(c.updatedAt)}">${age(c.updatedAt)}</span>
    <span class="comments mono">${c.comments ? `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z"/></svg>${c.comments}` : ""}</span>
    <a class="title" href="${esc(safeUrl(c.url))}" target="_blank" rel="noopener">${esc(c.title)}</a>
    <span class="author mono">${esc(c.author)}</span>
  </li>`;
}

const BOOK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3c2-.8 3.8-.6 5.5.6v9.6c-1.7-1.2-3.5-1.4-5.5-.6zM13.5 3c-2-.8-3.8-.6-5.5.6v9.6c1.7-1.2 3.5-1.4 5.5-.6z"/></svg>';
const PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="2.5" width="13" height="11" rx="1.5"/><path d="M6.5 5.6v4.8l4-2.4z"/></svg>';
/** Docs and demo as icon buttons, the same on compact and expanded rows. */
function quick(repo: Repo): string {
  const name = nameOf(repo);
  const a = (url: string | undefined, label: string, title: string, icon: string) =>
    url ? `<a class="quick" href="${esc(safeUrl(url))}" target="_blank" rel="noopener" aria-label="${label}" title="${esc(title)}">${icon}</a>` : `<span class="quick" aria-hidden="true"></span>`;
  return `<span class="quicks">${a(repo.docsUrl, "Docs", `Docs of ${name}`, BOOK)}${a(repo.demoUrl, "Demo", `Demo of ${name}`, PLAY)}</span>`;
}

/** One circle for a repo's overall state: worst of site, CI on the default branch and the last deploy. */
function overall(r?: Result): Ci {
  if (!r) return "none";
  const site = siteStatus(r).tone;
  const ci = summarize(r.state?.headCi ?? []);
  if (r.error || site === "bad" || ci === "failure" || r.state?.deploy?.state === "failure") return "failure";
  if (site === "warn" || ci === "pending") return "pending";
  if (site === "ok" || site === "up") return "success";
  return ci === "success" ? "success" : "none";
}

/** One line per repo: name, site state, CI, PR count. Tap to expand. */
function compactHtml(repo: Repo): string {
  const r = results.get(repo.id);
  const s = r?.state;
  const site = siteStatus(r);
  const name = repo.name ?? repo.path.split("/").pop();
  const ci = s ? summarize(s.headCi) : "none";
  const prs = s?.changes.length ?? 0;
  return `<div class="lines"><button class="line" data-act="expand" aria-expanded="false" aria-label="${esc(name)}: ${esc(site.label)}, ${prs} open PRs. Expand">
      <span class="chev" aria-hidden="true">›</span>
      <h2>${esc(name)}</h2>
      <span class="site tone-${site.tone}"><b>${esc(site.label)}</b></span>
      <span class="ci-one">${s ? dot(ci) : ""}</span>
      <span class="prs mono">${r?.error ? `<span class="tone-bad">error</span>` : prs ? `${prs} PR${prs === 1 ? "" : "s"}` : ""}</span>
    </button>${quick(repo)}</div>`;
}

function repoHtml(repo: Repo): string {
  if (view === "compact" && !store.open().has(repo.id)) return compactHtml(repo);
  const r = results.get(repo.id);
  const s = r?.state;
  const site = siteStatus(r);
  const busy = loading.has(repo.id);
  const name = repo.name ?? repo.path.split("/").pop();
  const web = s?.webUrl ?? `${repo.origin}/${repo.path}`;
  const deploy = s?.deploy
    ? `<span class="pill" title="Pages deploy of ${short(s.deploy.sha)}">${dot(s.deploy.state)}<span class="mono">Pages ${short(s.deploy.sha)}</span></span>`
    : "";
  const links = quick(repo);
  const body = r?.limitedUntil && !s
    ? `<p class="faint">CI and PRs paused: ${esc(hostName(repo))} limit resets at ${esc(clock(r.limitedUntil))}.</p>`
    : r?.error
    ? `<p class="error">${esc(r.error)}</p>`
    : !s
      ? `<p class="faint">${busy ? "Loading…" : "Not loaded yet"}</p>`
      : s.changes.length
        ? `<ul class="changes">${s.changes.map((c) => changeRow(c, repo.provider)).join("")}</ul>`
        : `<p class="faint">No open ${repo.provider === "gitlab" ? "merge" : "pull"} requests</p>`;
  return `<header>
      <div class="id">
        ${view === "compact" ? `<button class="ghost icon collapse" data-act="expand" aria-expanded="true" aria-label="Collapse ${esc(name)}">⌄</button>` : ""}
        <h2><a href="${esc(safeUrl(web))}" target="_blank" rel="noopener">${esc(name)}</a></h2>
        <span class="mono faint">${esc(PROVIDER[repo.provider])}${repo.origin === "https://github.com" || repo.origin === "https://gitlab.com" ? "" : ` · ${esc(new URL(repo.origin).host)}`}${s?.private ? " · private" : ""}</span>
      </div>
      <div class="state">
        <span class="site tone-${site.tone}" title="${esc(site.detail)}"><b>${esc(site.label)}</b>${site.detail ? `<span class="mono">${esc(site.detail)}</span>` : ""}</span>
        ${s ? `<span class="pill" title="CI on ${esc(s.branch)} @ ${short(s.headSha)}">${dots(s.headCi, 5)}<span class="mono">${esc(s.branch)}@${short(s.headSha)}</span></span>` : ""}
        ${deploy}
      </div>
      <div class="actions">${links}<button class="ghost icon" data-act="refresh" aria-label="Refresh ${esc(name)}" ${busy ? "disabled" : ""}>↻</button><button class="ghost icon" data-act="remove" aria-label="Remove ${esc(name)}">×</button></div>
    </header>${body}`;
}

function renderRepo(repo: Repo) {
  let el = document.getElementById(`r-${repo.id}`);
  if (!el) {
    el = document.createElement("section");
    el.className = "repo";
    el.id = `r-${repo.id}`;
    el.dataset.id = repo.id;
    $("#repos").append(el);
  }
  el.innerHTML = repoHtml(repo);
  el.classList.toggle("compact", view === "compact" && !store.open().has(repo.id));
  el.toggleAttribute("aria-busy", loading.has(repo.id));
  el.hidden = !shown(repo);
}

function renderAll() {
  const repos = store.repos(SEEDS);
  const keep = new Set(repos.map((r) => `r-${r.id}`));
  for (const el of [...$("#repos").children]) if (!keep.has(el.id)) el.remove();
  for (const r of repos) renderRepo(r);
  // Keep DOM order equal to list order.
  for (const r of repos) $("#repos").append(document.getElementById(`r-${r.id}`)!);
  $("#empty").hidden = repos.length > 0;
  renderSummary();
}

function renderSummary() {
  const repos = store.repos(SEEDS);
  const rs = repos.map((r) => results.get(r.id));
  const tones = rs.map((r) => siteStatus(r).tone);
  const n = (t: string) => tones.filter((x) => x === t).length;
  const prs = rs.reduce((a, r) => a + (r?.state?.changes.length ?? 0), 0);
  const attention = rs.filter(needsAttention).length;
  $("#summary").innerHTML = [
    `<span><b>${repos.length}</b> repos</span>`,
    `<span class="tone-ok"><b>${n("ok")}</b> live</span>`,
    ...(n("up") ? [`<span class="tone-up"><b>${n("up")}</b> up</span>`] : []),
    `<span class="tone-warn"><b>${n("warn")}</b> behind</span>`,
    `<span class="tone-bad"><b>${n("bad")}</b> down</span>`,
    `<span><b>${prs}</b> open PRs</span>`,
  ].join("");
  $("#attention-count").textContent = String(attention);
  $("#auth").innerHTML = hosts()
    .filter((h) => store.tokens()[h] || providerOf(h) === "github")
    .map((h) => {
      const a = authText(h);
      return `<button type="button" class="auth tone-${a.tone}" data-settings>${a.tone === "ok" ? "🔑 " : ""}${esc(a.text)}</button>`;
    })
    .join("");
  $("#dots").innerHTML = repos
    .map((repo, i) => {
      const o = overall(rs[i]);
      const label = `${nameOf(repo)}: ${siteStatus(rs[i]).label}, CI ${rs[i]?.state ? summarize(rs[i]!.state!.headCi) : "unknown"}`;
      return `<button type="button" class="dotbtn" data-jump="${esc(repo.id)}" aria-label="${esc(label)}" title="${esc(label)}">${dot(o)}</button>`;
    })
    .join("");
  const visible = store.repos(SEEDS).filter(shown);
  const open = store.open();
  const allOpen = visible.length > 0 && visible.every((r) => open.has(r.id));
  $("#expand-all").hidden = view !== "compact";
  $("#expand-all").textContent = allOpen ? "Collapse all" : "Expand all";
  $("#expand-all").dataset.all = allOpen ? "open" : "closed";
  $("#no-match").hidden = !(store.repos(SEEDS).length && !visible.length);

  // One banner per rate-limited host, with when it resets and a way to add a token.
  const limited = new Map<string, number>();
  for (const r of rs) if (r?.limitedUntil && r.limitedUntil > Date.now()) limited.set(r.repo.origin, r.limitedUntil);
  const tokens = store.tokens();
  $("#limit").hidden = !limited.size;
  $("#limit-token").hidden = [...limited.keys()].every((h) => tokens[h]);
  $("#limit-text").textContent = [...limited]
    .map(([h, t]) =>
      tokens[h]
        ? `${hostLabel(h)}: your token's hourly limit is used up. CI and PRs are paused until ${clock(t)}; sites are still checked.`
        : `${hostLabel(h)} allows 60 lookups an hour without a token. CI and PRs are paused until ${clock(t)}; sites are still checked.`,
    )
    .join(" ");
}

/* ------------------------------------ dialogs --------------------------------- */

function openAdd(prefill?: { url?: string; demo?: string; docs?: string }) {
  const f = $<HTMLFormElement>("#add-form");
  f.reset();
  $("#add-error").textContent = "";
  if (prefill?.url) (f.elements.namedItem("url") as HTMLInputElement).value = prefill.url;
  if (prefill?.demo) (f.elements.namedItem("demo") as HTMLInputElement).value = prefill.demo;
  if (prefill?.docs) (f.elements.namedItem("docs") as HTMLInputElement).value = prefill.docs;
  $<HTMLDialogElement>("#add").showModal();
}

async function submitAdd(e: SubmitEvent) {
  e.preventDefault();
  const f = e.target as HTMLFormElement;
  const val = (n: string) => (f.elements.namedItem(n) as HTMLInputElement).value.trim();
  const parsed = parseRepoUrl(val("url"));
  if (!parsed) {
    $("#add-error").textContent = "Paste a repo URL like https://git.example.com/owner/name";
    return;
  }
  for (const n of ["demo", "docs"]) {
    const v = val(n);
    if (v && !/^https?:\/\//i.test(v)) {
      $("#add-error").textContent = `${n === "demo" ? "Demo" : "Docs"} URL must start with https://`;
      return;
    }
  }
  const btn = f.querySelector<HTMLButtonElement>("button[type=submit]")!;
  btn.disabled = true;
  try {
    const choice = val("provider") as Provider | "auto";
    const provider = choice === "auto" ? await detectProvider(parsed.origin) : choice;
    if (val("token")) store.setToken(parsed.origin, val("token"));
    const repo = makeRepo({ provider, origin: parsed.origin, path: parsed.path, demoUrl: val("demo") || undefined, docsUrl: val("docs") || undefined, name: val("name") || undefined });
    store.add(repo);
    $<HTMLDialogElement>("#add").close();
    renderAll();
    document.getElementById(`r-${repo.id}`)?.scrollIntoView({ block: "nearest" });
    await refresh(repo);
  } finally {
    btn.disabled = false;
  }
}

function renderTokens() {
  const tokens = store.tokens();
  $("#tokens").innerHTML = hosts()
    .map(
      (h) => `<li><span class="mono">${esc(new URL(h).host)}</span>
      <input type="password" autocomplete="off" spellcheck="false" aria-label="Token for ${esc(new URL(h).host)}" data-origin="${esc(h)}" placeholder="${tokens[h] ? "saved: ••••" + esc(tokens[h].slice(-4)) : "no token"}">
      ${tokens[h] ? `<button type="button" class="ghost" data-forget="${esc(h)}">Forget</button>` : ""}
      <span class="who tone-${authText(h).tone}" data-who="${esc(h)}">${esc(authText(h).text)}</span></li>`,
    )
    .join("");
}

function openSettings() {
  renderTokens();
  $<HTMLTextAreaElement>("#config").value = store.exportConfig();
  $("#settings-msg").textContent = "";
  $<HTMLDialogElement>("#settings").showModal();
}

/* ------------------------------------ wiring ---------------------------------- */

function applyTheme(t: "light" | "dark") {
  document.documentElement.classList.toggle("dark", t === "dark");
  $("#theme").setAttribute("aria-pressed", String(t === "dark"));
}

function init() {
  applyTheme(store.theme() ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  $("#theme").addEventListener("click", () => {
    const t = document.documentElement.classList.contains("dark") ? "light" : "dark";
    store.setTheme(t);
    applyTheme(t);
  });
  $("#refresh").addEventListener("click", () => void refreshAll());
  $("#add-open").addEventListener("click", () => openAdd());
  $("#settings-open").addEventListener("click", openSettings);
  $("#limit-token").addEventListener("click", openSettings);
  // Status circles: one per repo; tapping one opens that repo and scrolls to it.
  $("#dots").addEventListener("click", (e) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>("[data-jump]")?.dataset.jump;
    if (!id) return;
    if (view === "compact" && !store.open().has(id)) store.toggleOpen(id);
    query = "";
    $<HTMLInputElement>("#q").value = "";
    if (filter !== "all") $<HTMLButtonElement>('[data-filter="all"]').click();
    renderAll();
    document.getElementById(`r-${id}`)?.scrollIntoView({ block: "start", behavior: "smooth" });
  });
  $("#auth").addEventListener("click", (e) => {
    if ((e.target as HTMLElement).closest("[data-settings]")) openSettings();
  });
  $("#expand-all").addEventListener("click", () => {
    const ids = store.repos(SEEDS).filter(shown).map((r) => r.id);
    store.setOpen(ids, $("#expand-all").dataset.all !== "open");
    renderAll();
  });
  const q0 = new URLSearchParams(location.search).get("q");
  const qEl = $<HTMLInputElement>("#q");
  if (q0) qEl.value = query = q0;
  qEl.addEventListener("input", () => {
    query = qEl.value.trim();
    const u = new URL(location.href);
    if (query) u.searchParams.set("q", query);
    else u.searchParams.delete("q");
    history.replaceState(null, "", u);
    renderAll();
  });
  // "/" jumps to the filter, Escape clears it.
  document.addEventListener("keydown", (e) => {
    const t = e.target as HTMLElement;
    if (e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !document.querySelector("dialog[open]")) {
      e.preventDefault();
      qEl.focus();
    }
    if (e.key === "Escape" && t === qEl && qEl.value) {
      qEl.value = "";
      qEl.dispatchEvent(new Event("input"));
    }
  });
  $<HTMLFormElement>("#add-form").addEventListener("submit", (e) => void submitAdd(e));
  for (const d of document.querySelectorAll<HTMLDialogElement>("dialog"))
    d.addEventListener("click", (e) => {
      if ((e.target as HTMLElement).closest("[data-close]")) d.close();
    });

  for (const b of document.querySelectorAll<HTMLButtonElement>("[data-filter]"))
    b.addEventListener("click", () => {
      filter = b.dataset.filter as typeof filter;
      for (const x of document.querySelectorAll("[data-filter]")) x.setAttribute("aria-pressed", String(x === b));
      renderAll();
    });

  $("#repos").addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-act]");
    if (!btn) return;
    const id = btn.closest<HTMLElement>(".repo")!.dataset.id!;
    const repo = store.repos(SEEDS).find((r) => r.id === id);
    if (!repo) return;
    if (btn.dataset.act === "expand") {
      store.toggleOpen(repo.id);
      renderRepo(repo);
      document.getElementById(`r-${repo.id}`)?.querySelector<HTMLButtonElement>("[data-act=expand]")?.focus();
    }
    if (btn.dataset.act === "refresh") void refresh(repo);
    if (btn.dataset.act === "remove") {
      store.remove(repo);
      results.delete(repo.id);
      renderAll();
    }
  });

  $("#settings").addEventListener("click", (e) => {
    const h = (e.target as HTMLElement).closest<HTMLElement>("[data-forget]")?.dataset.forget;
    if (h) {
      store.setToken(h, "");
      auth.delete(h);
      renderTokens();
      void checkTokens().then(() => refreshAll());
    }
  });
  $("#save-tokens").addEventListener("click", () => {
    for (const i of document.querySelectorAll<HTMLInputElement>("#tokens input[data-origin]")) if (i.value.trim()) store.setToken(i.dataset.origin!, i.value.trim());
    // Results that were rate limited without a token are stale now: drop the flag so the banner goes.
    const tokens = store.tokens();
    for (const r of results.values()) if (r.limitedUntil && tokens[r.repo.origin]) delete r.limitedUntil;
    auth.clear();
    renderTokens();
    renderSummary();
    $("#settings-msg").textContent = "Tokens saved in this browser. Checking them and refreshing…";
    void checkTokens();
    void refreshAll();
  });
  $("#import").addEventListener("click", () => {
    try {
      const n = store.importConfig($<HTMLTextAreaElement>("#config").value);
      $("#settings-msg").textContent = `Imported ${n} repos.`;
      renderAll();
      void refreshAll();
    } catch (err) {
      $("#settings-msg").textContent = `Import failed: ${(err as Error).message}`;
    }
  });
  $("#copy").addEventListener("click", () => {
    void navigator.clipboard?.writeText($<HTMLTextAreaElement>("#config").value);
    $("#settings-msg").textContent = "Copied. Tokens are not included.";
  });
  $("#restore").addEventListener("click", () => {
    store.restoreSeeds();
    renderAll();
    void refreshAll();
    $("#settings-msg").textContent = "Default repos restored.";
  });

  // Deep link: ?add=<repo url>&demo=<site url>&docs=<site url> opens the add form filled in.
  const q = new URLSearchParams(location.search);
  if (q.get("add")) openAdd({ url: q.get("add")!, demo: siteUrl(q.get("demo") ?? undefined), docs: siteUrl(q.get("docs") ?? undefined) });

  // Compact (one line per repo, default) or full; ?view=compact|full sets it and is remembered.
  const setView = (v: typeof view) => {
    view = v;
    store.setView(v);
    for (const b of document.querySelectorAll("[data-view]")) b.setAttribute("aria-pressed", String((b as HTMLElement).dataset.view === v));
    renderAll();
  };
  const qv = new URLSearchParams(location.search).get("view");
  view = qv === "full" || qv === "compact" ? qv : store.view();
  store.setView(view);
  for (const b of document.querySelectorAll<HTMLButtonElement>("[data-view]")) {
    b.setAttribute("aria-pressed", String(b.dataset.view === view));
    b.addEventListener("click", () => setView(b.dataset.view as typeof view));
  }

  // Views: #updates (or a #u-<id> entry link) shows the feed, anything else the status board.
  const route = () => {
    const updates = location.hash === "#updates" || location.hash.startsWith("#u-");
    $("#view-status").hidden = updates;
    $("#summary").hidden = updates;
    $("#view-updates").hidden = !updates;
    $("#tab-status").toggleAttribute("aria-current", !updates);
    $("#tab-updates").toggleAttribute("aria-current", updates);
    if (updates) $("#tab-updates").setAttribute("aria-current", "page");
    else $("#tab-status").setAttribute("aria-current", "page");
    if (updates && !$("#view-updates").childElementCount) renderUpdates($("#view-updates"));
    if (location.hash.startsWith("#u-")) document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start" });
  };
  window.addEventListener("hashchange", route);
  route();

  renderAll();
  void checkTokens();
  void refreshAll();
  setInterval(() => {
    if (document.visibilityState === "visible") void refreshAll();
  }, REFRESH_MS);
  document.addEventListener("visibilitychange", () => {
    const last = Math.max(0, ...[...results.values()].map((r) => Date.parse(r.checkedAt)));
    if (document.visibilityState === "visible" && Date.now() - last > REFRESH_MS) void refreshAll();
  });
}

init();
