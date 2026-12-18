# Resume the d20 Modern Fallout rules review

Copy the prompt below into a new Codex conversation. The review paused after milestone 128. Check the current branch and preserve any uncommitted work.

```text
Continue development of the d20 Modern Fallout character sheet,
rules engine and compendium.

Resume from the latest main on a codex/ branch, preserving the
current working tree. Do not reset to a historical baseline.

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

Milestones 1–128 are complete. The individual passage count measures
review coverage only. The user has limited time. Prioritize gaps that
affect 2277 play and avoid repeating checks already supported by evidence.

- 17 guides, 12,500 passages and 258 rulings through FUTURE-102
- 262 named scenarios
- 1,303 tests across 204 test files
- Startup JavaScript 249,351 gzip bytes, budget 252,885

The original 566 unverified passages consolidated into 560.
Those 560 now have 160 partial, 17 GM and 383 reference only decisions.
The first 955 inherited reviews add 900 partial, 7 GM and 48 reference
only. All 1,060 partial passages have scenario links.
Use reports/inherited-passages.csv for the remaining 10,985.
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

19. Actual-level AP awards, carryover and spending, including
    feature limits, reload and overflow checks (Core 37, 174).
20. Disabled attacks preserve costs through healing and clear
    unfinished attacks on death (Core 142–143).
21–22. Campaign & notes previews exposure and sickness, including
    cover, protections, incubation rolls and damage (Core 216,
    395–396, Future 81–82, Fallout 30, 46–47).
23. Manual poison and disease reminders with scoped modifiers.
24. Residual zones, flash and creature presets (Apocalypse 14–15,
    Fallout 15–16, 80–82, 86, 90, Future Tech 76).

25–27. RadAway, confirmed caregiver ranks, immunity, daily outcomes,
    Core disease profiles, rat bites and scorpion venom (Core 75–76,
    215–216, Fallout 85, 88, Drugs 2).
28–30. Paired attacks, chem intervals, suppression and ammunition
    through hero switches, turn changes and reload.
31. Publication review and preservation of malformed saves. Read
    docs/rules-publication-review.md for remaining release risks.
32–33. Skills → Barter estimates Fallout prices, merchant attitudes
    or opposed Wealth (Fallout 22, Apocalypse 23, Future 57).

34–36. Starting packages and Gear transactions. Local quotes stay
    separate from saved Wealth purchases and sales (Core 92–95).
37–39. License and market routes, authorized faction issues and
    special purchase comparisons (Core 94–95, Future 6, Future Tech 85).
40–41. GM-approved reward shares and on-hand checks (Core 93–94,
    205, CORE-29).
42–43. Faction technology lookup and descriptive Wealth benchmarks.
    Switching communities clears the previous authorization.

44–46. Initiative order and surprise, attack confirmation and posture.
    Counts and original modifiers survive reload. Temporary entries
    reset on navigation. Bruisers act last (Core 134–135, Fallout 15).
47–49. Cover and concealment, pinned and helpless defenders,
    standing costs and unlisted item valuation (Core 136, 138,
    145–147, 205). GM assigns cover and estimates dollar prices.
50–52. Damage and follow-up evidence, turn actions and provocation,
    and nonlethal hits (Core 135–142). Apply the CORE-20 exception.
    Finish nonlethal saves before leaving Combat. Track rounds manually.

53–54. Ready, delay and interruption timing, Tumble and defensive
    turns (Core 76, 134–138, 148). Confirm timing and expiry manually.
55–56. Speed, running, fatigue, withdrawal and reinforcement entry.
57–61. Bull rush, overrun, trip, disarm, grapple and rope escape
    previews (Core 61, 151–155). GM confirms movement and targets.
62–64. Objects, material HP, break DC and FALLOUT-22 exceptions.
65–66. Diagonal costs, charge limits and confirmed melee flanking.
    The GM checks reach, path and sight (Core 138, 144–145).

67–69. Burst grid and PL 6 effects. Resolve EMP saves separately
    from shutdown (Core 106, 149–150, Future 67, 69).
70–72. Smoke, suffocation, vacuum, atmospheric exposure and falls
    (Core 214–215, Future 82–85). Track consequences manually.
73–76. Sight, scent, sensor and equipment modifiers, ally support
    and Rule Through Fear expiry (Fallout 37–38).
77–81. Session Log scene template and encounter preview including
    obstacle CR, EL and participant XP (Core 206–210, CORE-30).
82–86. Fire, food and water checks, light sources, GM precision
    checks and weather timing (Core 59–60, 75, 83, 214).

87–90. Disable Device tasks, Cautious training and facility access
    (Core 57–60, 82, 117–119, 214, Future 11, 13, CORE-26).
91–93. Reload timing and expanded Wattz legacy inventory, range
    and MFC accounting (Core 82–87, 136, Fallout 55, 59, 65).
94–100. Size, invisibility, damage, saves, coup de grace and
    firing into melee (Core 24, 129–137, 142–148).
101–104. Turn timing, chase scale and Escape Artist including
    CORE-06 (Core 61, 138–140, 153–156). No inherited Combat
    passages remain. Partial coverage still requires GM input.

105–108. Balance and Climb surfaces, movement, gravity and damage
    rechecks (Core 50–52, Future 82–83, Future Tech 15–18).
109–112. Jump tables, reach, speed and nonstacking Run bonus
    (Core 49, 66–67, 87, CORE-08/14).
113–117. Swim gear, breath, fatigue and Tumble reactions
    (Core 75–76, 78, 81, 214).
118–120. Acid, electricity and acid rain previews
    (Core 216, Apocalypse 39–55).
121–124. Listen, Search, foraging and severe weather sharing
    (Core 68–69, 73, 75, 214, CORE-59).
125–128. Navigate, covering tracks and clearing foliage
    (Core 69, Fallout 13–14, Future 9–16, Apocalypse 56–63).

The backlog records evidence, remaining manual work and limits.
Do not reopen settled decisions without a genuine conflict.

NEXT TASK — MILESTONE 129

Review skills#research and skills#research-access-modifiers,
then skills#investigate-intelligence and skills#gather-information-charisma.
Check facility support, timing, secret rolls and investigation
in ruins. Continue inherited skill and health procedures.

REMAINING ROADMAP

1. Continue inherited skills, health and advancement checks.
   Check special attacks and resources through turn changes,
   character switches and reload.
2. Preserve GM control of the needle rifle area and paired
   nanoround damage unless the user clarifies those details.
   Review other partial workflows for outstanding manual work.
3. Add individual evidence in scripts/review-inherited.js. Keep
   the original 560 separate. An inherited heading or passing
   neighboring scenario is insufficient evidence.
4. Follow up the publication review on save recovery, keyboard and
   touch usability, campaign access and regression confidence.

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

3,534 gzip bytes remain in the existing startup budget.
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

Begin with milestone 129.
```
