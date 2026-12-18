# Resume the d20 Modern Fallout rules review

Copy the prompt below into a new Codex conversation. Commit `b757077` is the verified milestone 7 baseline. Continue from the branch tip and keep this documentation commit.

```text
Continue development of the d20 Modern Fallout character sheet,
rules engine and compendium.

Work on the existing branch codex/consolidate-compendium, starting
from commit b757077.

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
- scripts/rules-scenarios.js
- README.md

CURRENT VERIFIED BASELINE

Milestones 1–7 are completed and committed.

- 17 guides
- 12,500 passages
- 258 campaign rulings
- 145 named regression scenarios
- 1,074 passing tests across 135 test files
- Startup JavaScript 252,223 gzip bytes
- Startup budget 252,885 gzip bytes

The original 566 unverified passages were individually reviewed
and consolidated into 560 current passages.

Current individual review classifications:

- 112 partially automated, all with passing regression evidence
- 26 manual
- 27 requiring GM involvement
- 395 reference only
- 0 unverified or known unimplemented

The remaining 11,940 compendium passages inherit section-level
classifications and still require systematic review.

RECENTLY COMPLETED WORK

Milestone 4 — Armor, including improvised shields, stacking and
distinct material penalties.

Milestone 5 — Apocalypse weapons, ammunition, combined cartridge
costs and special reload requirements.

Milestone 6 — Future deflecting, plasma-coated and seeker ammunition,
including inventory accounting and special attacks.

Milestone 7 — Concussion rifle, concussion rod and gravity snare,
including named prototype acquisition, persistence, damage splitting,
collision calculations, saves and duration handling.

All approved rulings through FUTURE-102 are documented and
authoritative. Do not reopen settled decisions without identifying
a genuine conflict.

NEXT TASK — MILESTONE 8

Continue the manual Weapons review, starting with:

1. Dissolver grenade
2. Gravitic grenade
3. Stun grenade

Consult d20 Future PDF pp. 73–74, the consolidated compendium,
existing grenade workflows and applicable campaign rulings,
particularly FUTURE-36 and FUTURE-38.

Review acquisition, prototype approval, inventory expenditure,
throwing and landing, burst areas, damage, repeated saves, duration,
immunities, condition effects and interactions with existing rules.

Preserve GM authority over targets, positioning and adjudication.

REMAINING ROADMAP

1. Complete the 20 remaining manual Weapons passages.
2. Complete the six remaining manual Campaign and Characters
   passages.
3. Review the 27 GM-dependent passages for useful player-facing
   assistance, calculators, validation and recording tools.
4. Confirm the 395 reference-only classifications are appropriate
   for the 2277 campaign.
5. Systematically audit the 11,940 inherited classifications for
   missing behavior, incomplete automation and inadequate evidence.
6. Prioritize inherited rules affecting ordinary Fallout gameplay
   before rarely applicable advanced systems.
7. Conduct a dedicated publication-readiness review covering
   character integrity, combat, resources, campaign compliance,
   usability, deployment and regression confidence.

The previous planning estimate was 12–18 additional milestones
before a controlled campaign release and 30–45 additional milestones
for comprehensive review. These are estimates, not deadlines.
Reassess them as evidence accumulates.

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

Only 662 gzip bytes remain in the existing startup budget.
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

Begin with milestone 8.
```
