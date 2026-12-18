# 0011. Publish submitted projects renamed and without 42 mentions

- Status: Accepted (amends 0005)
- Date: 2026-12-18
- Deciders: Manuel

## Context

ADR 0005 held back current solutions from going public. The goal is narrower: subjects and
evaluation sheets stay private, while a submitted solution may be public as long as it is not
obviously a school exercise.

## Decision

After a project is submitted, I will publish it under a name that says what it does, with every
mention of the school, the project's school name, campus and login removed ("school" or "personal
learning project" where one is needed). The submitted state stays private:

- Not yet public: the existing repo is renamed `<new-name>-submission` and stays private. A new
  public repo `<new-name>` starts from the scrubbed tree.
- Already public: renamed to `<new-name>` and scrubbed at HEAD. History is not rewritten.

The public `main` keeps growing after that: extracted libraries (ADR 0007), ports to other
languages, extended features. Task `tasks/09-publish.md` does the work. The mapping from old to new
names lives only in the private harness, never in a public repo.

## Consequences

- This repo's own name and prose still say 42, and its registry maps school names to repos. Until
  it is renamed or made private, publishing a renamed repo leaves a public trail here.
- Pages URLs, demo URLs and portfolio links change with each rename; GitHub redirects the repo URL
  but not Pages.
