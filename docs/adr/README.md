# Architecture Decision Records

Decisions about how the 42 pipeline works. One file per decision, numbered, never rewritten:
a later ADR supersedes an earlier one.

| # | Decision | Status |
|---|----------|--------|
| [0001](0001-pipeline-plan-for-all-42-repos.md) | Pipeline plan and rollout for all 42 repos | Accepted |
| [0002](0002-vitepress-docs-sites.md) | Docs sites use VitePress (Vue 3, Bun, TypeScript) | Superseded by 0010 |
| [0003](0003-autonomous-draft-prs-and-auto-merge.md) | Agents open draft PRs without waiting; low-impact PRs auto-merge | Accepted |
| [0004](0004-remove-subject-pdfs-from-head.md) | Remove 42 subject PDFs from HEAD only | Accepted |
| [0005](0005-repo-visibility-and-duplicates.md) | All 42 repos public; true duplicates archived, others skipped | Accepted |
| [0006](0006-learning-loop-and-harness-split.md) | Learning loop across repos; 42-pipeline and private harness stay split until the end | Accepted |
| [0007](0007-extract-reusable-libraries.md) | Extract shared code into library repos, tracked in a library map | Proposed |
| [0008](0008-forks-for-team-projects.md) | Fork team projects (webserv, ft_transcendence) | Accepted |
| [0009](0009-self-hosted-docs-later.md) | Move docs and demos to self hosting after Pages is verified | Proposed |
| [0010](0010-fumadocs-docs-sites.md) | Docs sites use Fumadocs with the manuel.software design system and link previews | Accepted |
| [0011](0011-publish-renamed-without-42.md) | Publish submitted projects renamed and without 42 mentions; submission stays private | Accepted |
| [0012](0012-extend-after-the-standard.md) | Extend each project: bonuses, libraries, mobile-first demos, sharing | Accepted |
| [0013](0013-demo-board.md) | One demo board for every site, on any git host | Accepted |
| [0014](0014-blender-assets-and-scene-kit.md) | Blender assets and a shared scene kit for 3D demos | Accepted |

Template: Context, Decision, Consequences. Plans for a project repo go in that repo's
`docs/adr/` as a PR, not in a chat message or a standalone doc.
