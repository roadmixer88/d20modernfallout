# Fallout campaign compendium

The API publishes the reviewed 2277 campaign. From the repository root, run `npm run dev` for the app and API together or `npm run dev:api` for the API alone. Restart the command after editing the campaign Markdown. Both collection endpoints return complete records in `{ items }`. The detail endpoints return `{ item }` or HTTP 404.

| Collection | Detail |
| --- | --- |
| `GET /api/compendium/equipment` | `GET /api/compendium/equipment/:id` |
| `GET /api/compendium/rules` | `GET /api/compendium/rules/:id` |

## Publication

The API is read-only. All changes to the shared catalog go through a GM deployment. Keep local catalog preparation tools separate from HTTP handlers.

Maintain approved custom gear in [custom-equipment.json](custom-equipment.json). Include this file in deployments, even when it contains only `[]`. The API validates it at startup and includes the approved entries in both equipment routes. Run `npm run validate:equipment -- --catalog` before restarting. See the [GM walkthrough](../../scripts/README.md#5-publish-moon-shell-manually).

Published classes include `advancement.actionBase`, `advancement.skillBase`, an optional `humanSkillBase` and a requirements summary for advanced classes. These fields support comparison only. The [Progression tab](../../apps/web/src/views/progression.jsx) loads six basic tables locally and requests the rules collection when a player includes advanced classes. Eligibility still requires review of the campaign rules and individual prerequisites.

- [Setting references](setting-reference.js) read the [approved ruleset](../../docs/fallout-ruleset.md) on the server. Include that file in deployments. Chapter slugs provide stable lookup keys. The [adjudication log](../../docs/rules-adjudication-questions.md) stays in the project documentation. Apply its decisions directly to the relevant entries and retain ruling IDs for provenance.
- [Character options](setting-options.js) and [campaign overrides](campaign-rules.js) select reviewed conversions and apply campaign decisions. Source corrections do not grant eligibility. Check prerequisites, permitted species and faction, and campaign unlocks separately.
- [Inventory profiles](inventory-profiles.js) retain the original loadout and consumable data bundled for the sheet. [Additional profiles](setting-profiles.js) and the availability guides are loaded through the server. New profiles should use stable IDs and include their source PDF and physical pages where available.

## Inventory

Only profiles with an inventory unit appear in the Gear picker. Actual access depends on the local trade, faction, or salvage source. Adding stock never grants proficiency, permission, or an equip selection.

| Stock unit | Meaning |
| --- | --- |
| `weapon`, `armor` | Supported by the existing equipment controls, subject to fitting and character restrictions. |
| `item` | General inventory. A listed pack is one inventory unit. Special actions and effects are resolved manually. |
| `finished-dose` | Identical catalog IDs share one row, including after depletion and reload. Ingredients and other formulations remain separate. Gear spends a dose and applies its profile. Overview tracks the resulting in-game deadlines and recovery progress independently of inventory. |
| `reference` | Lookup only, including access guides, vehicles, implants and services. |

Each item with a magazine has a separate inventory row and starts unloaded. Reserves and cells remain separate. Reference guides cover grouped stock, facilities, services and faction assets without assigning undocumented individual stats.

Run `npm test` to check record lookup, rendering, source coverage, campaign decisions, inventory restoration, filters and navigation.
