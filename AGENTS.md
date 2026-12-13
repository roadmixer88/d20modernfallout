# d20 Modern Fallout

Use `C:\Users\brent\OneDrive\Documents\ChatGPT\d20modernfallout` as the canonical Git repository for application code, tests, design docs, and finalized rules output. Use `C:\Users\brent\OneDrive\Documents\ChatGPT\D20 Modern Fallout` for scans, OCR drafts, and review artifacts. Verify the working directory and Git root before editing repository files.

The main Codex conversation coordinates delivery. Use [the agent workflow](docs/agent-workflow.md) to delegate scoped tasks, exchange handoffs, and report acceptance evidence. Project custom agents are defined in `.codex/agents/`.

Use the user's approved requirements and cited rules references as inputs. Raise ambiguities that affect rules behavior or scope to the coordinator. The user owns feature requirements and decisions about ambiguous rules interpretations.

Use raw/D20 Modern - Charsheet.pdf as a UI reference for labels, hierarchy, and field grouping. Use every other PDF in raw/ as a rules reference. Cite the relevant rules PDF and page when confirming or validating mechanics. Record source conflicts and applicability questions for the coordinator.

Keep React UI in `apps/web/`, HTTP concerns in `apps/api/`, shared calculations in `packages/rules/`, and structured data in `packages/compendium/`. Verify changes at the feature's normal entry point. For local commands, see [the README](README.md).

## Read-only API and catalog deployment

Keep the application API strictly read-only. Allow only side-effect-free `GET` requests and reject other methods before routing. Never add writable endpoints, including GM or admin routes. Keep character saves and inventory changes in the player's browser.

The GM publishes all shared catalog changes through deployment. The [equipment CLI](scripts/README.md) may validate and edit local files for review. Keep it separate from HTTP handlers. Deploy the approved files and restart the Node API to publish changes.

When changing HTTP or catalog behavior, run the [read-only API regression test](apps/web/src/read-only-api.test.js) and verify that rejected requests leave the catalog unchanged.

## Commits and releases

Use [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/) for new commits and squash commit titles. Write the subject as `<type>(<scope>): <description>`. The scope is optional. Use `feat` for new functionality, `fix` for bug fixes, and a descriptive type such as `docs`, `test`, `refactor`, `build`, `ci`, or `chore` for other work. Separate any body or footers from the preceding text with a blank line.

- `feat(sheet): add a multiclass progression view`
- `fix(rules): preserve fractional skill ranks`
- `docs: document commit and release conventions`

Mark breaking changes with `!` before the colon or a `BREAKING CHANGE: <description>` footer. Explain the compatibility impact and any migration steps in the commit message.

Use [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html) when preparing a release. Once the public contract is stable at `1.0.0`, increment MAJOR for incompatible changes, MINOR for compatible features or public deprecations, and PATCH for compatible bug fixes. Use the highest applicable increment for the release. Other commit types carry no automatic version bump. During `0.y.z` development, use MINOR for features or breaking changes and PATCH for compatible fixes, and keep marking breaking commits explicitly.

Bump the version as part of release preparation. Keep `package.json` and the root package metadata in `package-lock.json` in sync. Document the supported public contract before `1.0.0`, including any supported API endpoints and saved-character or compendium formats.
