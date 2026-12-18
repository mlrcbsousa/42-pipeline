# 0005. All 42 repos public; true duplicates archived, others skipped

- Status: Accepted, amended by 0011 (current solutions may be published once renamed)
- Date: 2026-12-18
- Deciders: Manuel

## Context

17 42-related repos were private, so cloud sessions could not audit them. Several repos are
legacy copies (`_libft`, `_containers`, `ft_containers.legacy`, `_inception`) or single-exercise
duplicates of `42piscine` (`c02`, `c10`–`c13`).

## Decision

- Make the private 42 repos public, in bulk from Manuel's machine with `gh`, after a scan:
  committed PDFs are removed from HEAD first (ADR 0004), and a repo with secrets anywhere in its
  history stays private until cleaned.
- A repo is a **true duplicate** when every file it has exists with identical content in the
  other repo (ignoring PDFs, `.gitignore`, README). True duplicates are archived.
  Everything else gets `status: skip` in the registry.
- Repos that look like a current v1 (camagru, call-me-maybe, piscine-dl-*, piscine-ds-*) are held
  private until Manuel confirms, because the 42-learning harness does not publish a v1 or full
  solution.

## Consequences

- PDFs and other files in old commits of newly public repos become visible.
- Archived repos stay readable and can be unarchived.
