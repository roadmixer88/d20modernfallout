# d20 Modern Fallout

Local development foundation for a d20 Modern character sheet and a structured Fallout rules compendium. Feature PRDs will define character editing, multiclass progression, compendium schemas, and persistence.

## Campaign rules

See the [consolidated Fallout ruleset](docs/fallout-ruleset.md) for the 2277 campaign, character creation, equipment access, and encounter procedures. The [adjudication record](docs/rules-adjudication-questions.md) preserves individual rulings and source pages.

## Local development

Requires Node.js 24 or newer and npm. Run `npm ci` from this directory. Start the processes in separate terminals.

| Command | Serves |
| --- | --- |
| `npm run dev` | React app at the local URL Vite prints |
| `npm run dev:api` | Node API at http://127.0.0.1:3001 |

Vite forwards `/api` to the Node server during development. Request `/api/health` through either service to check connectivity. Run `npm run build` to compile the frontend into `dist/`.

## Project layout

| Directory | Responsibility |
| --- | --- |
| `apps/web/` | React user interface |
| `apps/api/` | Node HTTP API |
| `packages/rules/` | Shared character calculations and validation |
| `packages/compendium/` | Core and setting-specific rules data |

The standard character sheet PDF in `raw/` is a reference for upcoming PRDs.

## Build team

See the [agent workflow](docs/agent-workflow.md) for roles, handoffs, and review expectations.

See [PDF conversion on Windows](docs/pdf-conversion.md) for Docling setup, OCR, and source review.

## Character sheet design

See the [field map](docs/design/field-map.md) and the [desktop](docs/design/desktop-wireframe.md) and [mobile](docs/design/mobile-wireframe.md) wireframes.

## Contributions

Follow the [commit and release conventions](AGENTS.md#commits-and-releases) when contributing changes.
