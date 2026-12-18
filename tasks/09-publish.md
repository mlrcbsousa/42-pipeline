# Task 09: Publish under a new name

Run only for a project that has been submitted. Decision: `docs/adr/0011-publish-renamed-without-42.md`.
The new name comes from the private harness name map. If the project has no entry, stop and ask.

## Steps

1. **Scrub** on a branch, in one PR: remove every mention of 42, 42 School, the school project
   name, campus, student login and intra links from README, `docs/`, code comments, Makefile
   comments, file headers (the 42 header block counts), workflow names, `package.json`/`Cargo.toml`
   metadata and Pages config (`basePath`, site title). Use "school" or "personal learning project"
   where a school is needed. Keep the README "AI usage" section.
   Check: `git grep -niE '42|ecole|école|intra|norminette|<old-name>|<login>'` returns only false
   positives you can name (e.g. a number 42 in code).
2. **Already public repo**: rename it (`gh repo edit --name <new-name>`), set description and
   topics, update Pages basePath and every link to the old URL. Merge the scrub PR first.
3. **Private repo**: rename it to `<new-name>-submission` (stays private). Create public
   `<new-name>`, push the scrubbed tree as one initial commit, then run tasks 02 to 08 on it.
4. Update the private name map (status: published) and the portfolio entry.

Repo renames, visibility and creating repos are repo settings: leave the PR open and list the
`gh` commands for Manuel when the token can't run them (ADR 0003).
