# 0012. Extend each project after the standard: libraries, bonuses, mobile-first demos, sharing

- Status: Accepted
- Date: 2026-12-18
- Deciders: Manuel

## Context

Tasks 01 to 09 bring a repo to the standard (docs, CI, demo, publish). Manuel wants every repo that
has been through the pipeline to keep growing, and every addition to go into the pipeline first
so the next repo gets it for free.

## Decision

1. **Task 10 (extend)** runs after 01 to 08 on a repo that already meets the standard. It:
   - implements every bonus the subject lists that the repo does not have yet, in the C/C++
     source and in the web demo;
   - adds extensions that turn the demo into a product (for a graphics project, the beginning
     of a game or an editor), listed first as a short plan in `docs/adr/` of that repo;
   - extracts code the repo shares with another repo into a library (ADR 0007), or vendors an
     existing library from the map instead of keeping a private copy.
2. **Mobile first.** Every demo and docs page is designed for a phone first: touch controls for
   every keyboard action (an on-screen button per key), no hover-only UI, safe-area insets, and
   Playwright runs a phone profile (Pixel 7 and iPhone 14) next to desktop.
3. **Share.** Every demo can capture a sharp PNG (re-rendered at up to 4K, not a screen grab),
   record a video (MP4 where the browser can, else WebM) and share either to social apps with
   the Web Share API, falling back to download plus share links. This lives in one library,
   `canvas-capture-share`, vendored into each demo.
4. **Link previews** (learnings): every page and demo ships OG/Twitter tags, a 1200x630 JPEG card
   under 600 KB and favicons, checked by `e2e/meta.spec.ts`.
5. **Pipeline first.** A change found while extending a repo goes into the owning task or
   template in this repo in the same run, then the repo is re-run from the pipeline.

## Consequences

- Extensions touch source files, so those PRs follow ADR 0003 and the "merge own PRs unless a new
  concept" rule: a new concept (new library, new game mode) is listed in the PR for Manuel.
- Graded behaviour stays reachable: the C binary still accepts the subject's arguments.
