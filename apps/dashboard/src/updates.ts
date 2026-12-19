// "Updates" view: a product-update feed of every pipeline iteration, from
// context/updates.yaml (validated and sorted at build time).
declare const __UPDATES__: Update[];
declare const __OWNER__: string;

export interface Update {
  id: string;
  date: string;
  repos: string[];
  kind: "standard" | "extend" | "fix" | "library" | "pipeline" | "housekeeping";
  title: string;
  summary: string;
  shipped: string[];
  proposed: string[];
  learnings: string[];
  prs: string[];
}

export const UPDATES: Update[] = __UPDATES__;

const KIND_LABEL: Record<Update["kind"], string> = {
  standard: "Pipeline run",
  extend: "Extension",
  fix: "Fix",
  library: "Library",
  pipeline: "Pipeline",
  housekeeping: "Housekeeping",
};

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const repoName = (r: string) => r.split("/").pop()!;

function prLink(pr: string): string {
  const m = pr.match(/^([\w.-]+)#(\d+)( \(open\))?$/)!;
  const open = !!m[3];
  return `<a class="pr mono${open ? " open" : ""}" href="https://github.com/${esc(__OWNER__)}/${esc(m[1])}/pull/${m[2]}" target="_blank" rel="noopener" title="${open ? "open" : "merged"}">${esc(m[1])}#${m[2]}${open ? " open" : ""}</a>`;
}

const when = (iso: string) => {
  const d = new Date(iso);
  return `${d.toLocaleDateString([], { month: "short", day: "numeric" })} · ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
};

const list = (cls: string, label: string, items: string[]) =>
  items.length ? `<div class="list ${cls}"><h4>${label}</h4><ul>${items.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></div>` : "";

function entry(u: Update): string {
  return `<article class="update" id="u-${esc(u.id)}" data-kind="${u.kind}">
    <div class="when"><time class="mono" datetime="${esc(u.date)}">${esc(when(u.date))}</time><span class="kind">${KIND_LABEL[u.kind]}</span></div>
    <div class="what">
      <h3><a href="#u-${esc(u.id)}">${esc(u.title)}</a></h3>
      <p class="summary">${esc(u.summary)}</p>
      <div class="repos">${u.repos.map((r) => `<span class="chip mono">${esc(repoName(r))}</span>`).join("")}</div>
      <div class="lists">${list("shipped", "Shipped", u.shipped)}${list("proposed", "Next", u.proposed)}${list("learned", "Learned", u.learnings)}</div>
      ${u.prs.length ? `<div class="prs">${u.prs.map(prLink).join("")}</div>` : ""}
    </div>
  </article>`;
}

/** Everything proposed and not done, grouped by repo, newest first. */
function backlog(): string {
  const byRepo = new Map<string, { text: string; from: Update }[]>();
  for (const u of UPDATES)
    for (const p of u.proposed) {
      const key = repoName(u.repos[0] ?? "general");
      byRepo.set(key, [...(byRepo.get(key) ?? []), { text: p, from: u }]);
    }
  if (!byRepo.size) return `<p class="faint">Nothing proposed right now.</p>`;
  return [...byRepo]
    .map(
      ([repo, items]) => `<section class="backlog-repo"><h3 class="mono">${esc(repo)}</h3><ul>${items
        .map((i) => `<li>${esc(i.text)} <a class="from" href="#u-${esc(i.from.id)}" data-goto="${esc(i.from.id)}">${esc(i.from.title)}</a></li>`)
        .join("")}</ul></section>`,
    )
    .join("");
}

let mode: "feed" | "next" = "feed";
let kind: Update["kind"] | "all" = "all";

export function renderUpdates(root: HTMLElement) {
  const count = (k: keyof Pick<Update, "shipped" | "proposed" | "learnings">) => UPDATES.reduce((a, u) => a + u[k].length, 0);
  const kinds = [...new Set(UPDATES.map((u) => u.kind))];
  const shown = UPDATES.filter((u) => kind === "all" || u.kind === kind);
  root.innerHTML = `
    <div class="rollup">
      <span><b>${UPDATES.length}</b> iterations</span>
      <span><b>${count("shipped")}</b> shipped</span>
      <span><b>${count("proposed")}</b> next</span>
      <span><b>${count("learnings")}</b> learnings absorbed</span>
      <a class="feed mono" href="updates.xml">Atom feed</a>
    </div>
    <div class="bar">
      <button data-mode="feed" aria-pressed="${mode === "feed"}">Feed</button>
      <button data-mode="next" aria-pressed="${mode === "next"}">Next up<span class="count">${count("proposed")}</span></button>
      ${
        mode === "feed"
          ? `<span class="spacer"></span><label class="kind-filter">Show<select id="kind"><option value="all">Everything</option>${kinds
              .map((k) => `<option value="${k}" ${k === kind ? "selected" : ""}>${KIND_LABEL[k]}</option>`)
              .join("")}</select></label>`
          : ""
      }
    </div>
    ${mode === "feed" ? `<div class="feed-list">${shown.map(entry).join("")}</div>` : `<div class="backlog">${backlog()}</div>`}`;

  for (const b of root.querySelectorAll<HTMLButtonElement>("[data-mode]"))
    b.onclick = () => {
      mode = b.dataset.mode as typeof mode;
      renderUpdates(root);
    };
  const sel = root.querySelector<HTMLSelectElement>("#kind");
  if (sel)
    sel.onchange = () => {
      kind = sel.value as typeof kind;
      renderUpdates(root);
    };
  for (const a of root.querySelectorAll<HTMLAnchorElement>("[data-goto]"))
    a.onclick = (e) => {
      e.preventDefault();
      mode = "feed";
      kind = "all";
      renderUpdates(root);
      history.replaceState(null, "", `#u-${a.dataset.goto}`);
      document.getElementById(`u-${a.dataset.goto}`)?.scrollIntoView({ block: "start" });
    };
}
