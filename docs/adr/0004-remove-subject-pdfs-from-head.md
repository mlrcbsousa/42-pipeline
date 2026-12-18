# 0004. Remove 42 subject PDFs from HEAD only

- Status: Accepted
- Date: 2026-12-18
- Deciders: Manuel

## Context

Committing 42 subjects and correction sheets is against the school's terms. The audit found 36
PDFs across 21 public repos, including a correction sheet (`Philosophers_Correction.pdf`) and an
intra export (`minishell/Intra_Projects_minishell_Edit.pdf`).

## Decision

Delete the PDFs from HEAD with a normal commit per repo and add `*.pdf` to `.gitignore`. Do not
rewrite git history. The audit (task 01) fails any repo with a committed PDF.

## Consequences

- PDFs remain reachable in old commits. A history rewrite stays possible later as a separate
  decision.
- READMEs that linked a PDF point to the 42 intranet instead.
