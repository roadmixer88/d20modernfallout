# Resume the d20 Modern Fallout rules review

Copy the prompt below into a new Codex conversation. Commit `dde16d9` contains milestones 8–12. Continue from the branch tip and preserve any uncommitted review work.

```text
Continue development of the d20 Modern Fallout character sheet,
rules engine and compendium.

Work on the existing branch codex/consolidate-compendium, preserving
the current working tree. Do not reset to a historical baseline.

Read AGENTS.md and follow the project's agent workflow. Verify the
working directory, Git root, branch and current commit before editing.

Use a token-optimized approach. Prefer targeted file reads, scripted
coverage analysis, concise agent handoffs and summarized test output.
Avoid repeating completed audits.

BACKGROUND

We have consolidated the source books into 17 compendium guides
served at /compendium, compared them against the original PDFs,
resolved discrepancies and established campaign-specific rulings
for 2277.

We have established a rules coverage matrix and behavioral regression
framework to prevent repeated discoveries and regressions.

Read these files before beginning:

- AGENTS.md
- docs/agent-workflow.md
- docs/rules-coverage.md
- docs/rules-backlog.md
- docs/rules-adjudication-questions.md
- docs/fallout-ruleset.md
- docs/regression-cases.json
- scripts/rules-coverage.js
- scripts/review-evidence.js
- scripts/review-gear.js
- scripts/review-inherited.js
- scripts/rules-scenarios.js
- README.md

CURRENT VERIFIED BASELINE

Milestones 1–12 are committed through dde16d9.
Check Git status for the review and commit state of later work.

- 17 guides, 12,500 passages and 258 rulings through FUTURE-102
- 173 named scenarios
- 1,105 tests across 145 test files
- Startup JavaScript 244,968 gzip bytes, budget 252,885

The original 566 unverified passages consolidated into 560.
Those 560 now have 160 partial, 17 GM and 383 reference only decisions.
The first 81 inherited reviews add 76 partial and five reference
only. All 236 partial passages have scenario links.
Use reports/inherited-passages.csv for the remaining 11,859.
Regenerate local reports with npm run verify if needed.

RECENTLY COMPLETED WORK

8. Named dissolver, gravitic and stun grenades, throw handoff,
   persisted expenditure and effects (Future 73–74, FUTURE-36/38).
9. PL 7 weapon sound suppressor calculator (Future 74, FUTURE-40).
10. Recognition, manual aging preview, physical details and
    carrier load checks (Core 36–39, 122, FUTURE-88).
11. GM and reference-only applicability review. Tracer 1 grants
    Urban Tracking, now in Skills (Future 16, 34).
12. First inherited reviews covering age and physical details,
    grenade profiles, the Tracer grant and injury workflows.

13. Named plasma and rail firearms with separate reserves and
    saved expenditure (Future 69, 73–74, FUTURE-37).
14–15. Gear calculators for Future Tech weapons, batteries,
    nanorounds and needle weapons (Future Tech 19–22, FUTURE-23).
16–17. Ordinary rest and field treatment previews (Core 75–76,
    142–143). Special bonuses and final recording remain manual.
18. Inherited firing modes and advancement, including XP caps,
    all 20 benefit rows and effective level exceptions.

The backlog records evidence, remaining manual work and limits.
Do not reopen settled decisions without a genuine conflict.

NEXT TASK — MILESTONE 19

Review advancement#gain-and-spend-action-points/1–6. Check
multiclass awards and carryover, eligible checks, timing and
per-round limits, Daredevil Action Boost, and feature activations.
Verify through advancement, combat, turn changes and save/reload.

REMAINING ROADMAP

1. Continue inherited health, combat and advancement checks.
   Review pending attacks interrupted by HP changes, reloads
   and turn transitions. Check radiation, disease and timers.
2. Preserve GM control of the needle rifle area and paired
   nanoround damage unless the user clarifies those details.
   Review other partial workflows for outstanding manual work.
3. Add individual evidence in scripts/review-inherited.js. Keep
   the original 560 separate. An inherited heading or passing
   neighboring scenario is insufficient evidence.
4. Conduct a dedicated publication-readiness review covering
   character integrity, combat, resources, campaign compliance,
   usability, deployment and regression confidence.

IMPLEMENTATION REQUIREMENTS

- You have approval to implement wherever the source rules and
  existing campaign rulings are clear.
- Bring genuinely ambiguous decisions to me ONE AT A TIME.
- Include the source PDF and page, practical consequences, available
  interpretations and your recommendation.
- Continue independent work while awaiting answers.
- Record approved rulings durably.
- Prioritize correctness, player usability, resource accounting,
  persistence, interactions and backward compatibility.
- Preserve the strictly read-only API.
- Keep character storage and inventory changes browser-local.
- Preserve existing characters and saved data.
- Keep automated, partial, manual, GM-dependent and reference-only
  classifications honest.
- Maintain a durable record of completed reviews and remaining work
  in docs/rules-backlog.md and the coverage framework.

REGRESSION AND REVIEW REQUIREMENTS

- Add behavioral regression tests for every new or corrected rule.
- Exercise normal player-facing workflows, including saving and
  reloading where applicable.
- Link reviewed passages to executable regression scenarios.
- Preserve all existing regression cases.
- Follow the project's designer, rules specialist, developer,
  senior engineer, QA and simulated end-user review workflow.
- Return findings for correction and independent re-verification.
- Distinguish simulated playtesting from human feedback.
- Review baseline changes before accepting them.
- Run the full verification workflow, including npm run verify.
- Verify read-only API protections and startup performance.

IMPORTANT PERFORMANCE CONSTRAINT

7,917 gzip bytes remain in the existing startup budget.
Address performance proactively through appropriate lazy loading,
data projection or other maintainable optimizations. Do not silently
increase the budget or weaken existing checks.

STOPPING AND REPORTING

Stop at logical milestones. Summarize:

- Implemented behavior
- Approved rulings and source references
- Review findings and resolutions
- Verification results and baseline changes
- Remaining coverage counts
- Outstanding risks
- Recommended next milestone

Do not merge into main, publish or deploy.
Leave each completed milestone ready for my review and commit
instruction.

Begin with milestone 19.
```
