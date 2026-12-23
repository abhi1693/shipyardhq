# Mandatory Pre-Handoff Review

Read this before every handoff, including brief answers about repository work. The root `AGENTS.md` makes this review mandatory. It does not authorize extra scope.

## Review procedure

1. Re-read the user request, corrections and applicable repository/skill instructions. Confirm target, branch/commit, intended environment, scope and deliverable. Confirm unrelated working-tree changes remain preserved.
2. Reconcile the task checklist against actual evidence. Complete skipped in-scope work. Check that conclusions, assumptions, customer/commercial impacts and limitations are supported and explicit.
3. Review the diff and any generated artifacts. Ensure no credentials, private payloads or unrelated edits were introduced. Confirm paths and commands mentioned in the response are accurate.
4. Report every applicable gate as **PASS** with evidence, **FAIL** with observed findings, **BLOCKED** with attempted check and concrete obstacle, or **N/A** with a reason. An unattempted required check must be completed or disclosed as outstanding; it is neither blocked nor N/A.
5. Separate process/review completion from product quality. For UX, separately report visual acceptance, functional behavior, accessibility, freshness and performance where applicable. Include before/after images for changes and baseline evidence for audits/plans. Never claim acceptance with material defects or unverified mandatory checks.
6. State remaining risks and what is still unverified. Do not imply a release, deploy, test or external action occurred when it did not.

## Evidence and wording

Prefer concise, concrete evidence: changed files, relevant behavior, exact checks and their outcomes. Distinguish source inspection from runtime observation, local checks from hosted CI, and preview from production. Cite local files with direct paths when useful. If memory was used, follow the session's memory citation rules. Avoid a generic completion claim when a gate remains unresolved.

## Gate status meanings

- **PASS:** check ran against the stated target/version/state and met the stated criterion.
- **FAIL:** check ran and exposed a defect or unmet criterion.
- **BLOCKED:** the check was attempted, with an identified obstacle preventing completion; state manual fallback evidence separately.
- **N/A:** explain why the check genuinely does not apply to this deliverable.
