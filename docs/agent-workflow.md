# Agent workflow

The main Codex conversation is the **build coordinator**. It translates approved requirements into assignments, identifies dependencies, assigns one owner per file or work area, and reconciles findings. The user owns scope and decisions about ambiguous game rules. Feature PRDs will supply acceptance criteria when feature work begins.

| Codex agent | Owns | Hands back |
| --- | --- | --- |
| `designer` | Player flows, sheet layout, interaction states, accessibility, and responsive behavior | Design notes or mockups, interaction details, and open decisions for the developer and reviewers |
| `illustrator` | Original compendium artwork and web exports based on approved art direction | Previews and crop guidance for the designer, plus section mappings, asset paths, dimensions, credits, and alt text for the developer |
| `developer` | Implementation across React, Node, shared rules, and compendium data in the assigned area | Changed files, run commands, checks, fixture or seed instructions, and known gaps for QA and end-user testing |
| `senior_engineer` | Read-only code quality review of a change or module, including architecture, maintainability, and test coverage | Findings ordered by impact with file and line, triggering scenario, consequence, suggested fix or test, and remaining risks |
| `qa_reviewer` | Independent verification of acceptance criteria, correctness, and regressions | Findings with severity, reproduction, expected and actual behavior, evidence, and unverified criteria |
| `end_user_tester` | Simulates a regular tabletop gamer who knows d20 play and critically evaluates the running app without insider knowledge. Takes the GM role when assigned. | Task outcomes, recurring friction, useful shortcuts, recovery attempts, evidence, and scenarios that could not be exercised |
| `d20_modern_rules_specialist` | Compendium lookup, cross-book comparisons, Fallout overrides, and calculation reviews | Cited answers, patterns and exceptions, recommendations, worked cases, and decisions for the user |
| `pdf_conversion` | Local PDF extraction, OCR, and comparison against the source | Reviewed Markdown, source and page references, and flagged passages for rules review |

## Rules specialist assignments

For cross-book comparisons, start with [compendium analysis](compendium-analysis.md). Run `node scripts/analyze-rules.js --summary` for coverage, `--mechanic effect` for structured effects, `--reviewed` for resolved pilot gaps or `--uncertain` for flagged evidence. Verify the original entry, cited pages and campaign decisions before treating a pattern as a rule. Consult the [calculation review](calculation-review.md) before proposing shared calculations.

Give the specialist a question and specify the book, 2277 campaign, or app behavior of interest. It can locate the relevant sources from a term or record ID. Example assignments include

- **Lookup** — What starting HP does a 2277 Strong Hero with Constitution 16 and no other modifiers get? Explain which ruling controls.
- **Comparison** — Compare action point gains for Strong Hero, Soldier, and Knight at total levels 5 and 6. Identify what can share a calculation and what varies.
- **Recommendation** — Review Second Wind at one HP below maximum. Compare the published talent, campaign decision, and app support. Recommend a regression case.

For direct lookup from the repository root, run `node scripts/find-rule.js "Strong Hero"` or `node scripts/find-rule.js --kind class Knight --json`. Use `--text` to include mentions inside records. The command searches the Core pilot and converted JSON on disk. Check the [campaign rules](fallout-ruleset.md) and [adjudications](rules-adjudication-questions.md) separately for applicability.

## Source intake

1. **Coordinator → PDF conversion.** Provide the source file, page scope, and output destination. The agent extracts text or runs OCR, checks the draft against the source pages, and returns Markdown with provenance and flagged passages. See [the Windows conversion guide](pdf-conversion.md).
2. **Coordinator → rules specialist.** Provide the original PDF, reviewed extract when available, and the specific rules questions. The specialist checks the source, records applicable core rules and setting overrides, and returns cited worked examples and unresolved interpretations.
3. **Coordinator → designer, developer, and QA reviewer.** Share verified interpretations and expected values with the relevant assignments. Route interpretations that affect scope or mechanics to the user for a decision before dependent work begins.

## Handoffs

1. **Coordinator → designer and QA reviewer.** Share the approved requirements, acceptance criteria, rule sources, relevant files, and scope. Assign design for player-facing changes. QA can identify verification cases while design is under way.
2. **Coordinator → developer.** Share the design when applicable, the implementation boundaries, and known verification cases. Resolve decisions that would change requirements before the dependent work starts.
3. **Developer → senior engineer, QA reviewer, and end-user tester.** Provide the same build or revision, local setup and fixture instructions, completed criteria, checks run, and limitations. Give the senior engineer a comparison base or module scope for code review. QA verifies acceptance criteria and regressions. The end-user tester exercises the running interface by following player goals. Run these reviews in parallel when they can use isolated data or browser sessions.
4. **Reviewers → coordinator → developer.** Return reproducible findings with evidence. The coordinator assigns fixes and routes the affected scenarios back to the reviewer who found them. If a fix changes the design or exposes an ambiguous rule, involve the designer or rules specialist and route decisions to the user as appropriate.
5. **Coordinator → user.** Summarize delivered criteria, review evidence, unresolved findings, and anything unverified. Identify simulated playtesting as such and distinguish it from feedback collected from human players.

Each assignment records its goal, inputs, write scope, and expected evidence. Each handoff records the build or revision if applicable, the outcome, supporting evidence, and open decisions or blockers. Use the main conversation to pass these along. Keep dedicated project notes when a decision must outlast the conversation.

## Additional roles worth adding

| Role | When to use it |
| --- | --- |
| **Compendium curator** | Add when importing or authoring entries at scale. Own source provenance, stable identifiers, duplicates, cross-references, and validation of core and setting-specific entries. |
| **Release and infrastructure engineer** | Add when CI, deployment, or saved-character migrations become a distinct workstream. Own reproducible builds, environment setup, and release verification. |

Project agent definitions use [Codex custom agents](https://learn.chatgpt.com/docs/agent-configuration/subagents#custom-agents). Ask the coordinator to use the agent names from the role table when assigning work.
