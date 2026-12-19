# d20 Modern Fallout

Local development foundation for a d20 Modern character sheet and a structured Fallout rules compendium. Feature PRDs will define character editing, multiclass progression, compendium schemas, and persistence.

See the [web app review and refactor plan](docs/web-refactor-plan.md) for the original findings and the [performance report](docs/web-performance.md) for measurements and repeatable checks.

## Campaign rules

See the [consolidated Fallout ruleset](docs/fallout-ruleset.md) for the 2277 campaign, character creation, equipment access, and encounter procedures. The [adjudication record](docs/rules-adjudication-questions.md) preserves individual rulings and source pages.

## Read-only API

The application has no writable HTTP endpoints. The Node API accepts only `GET` for health checks, catalog lists and individual records. Other methods receive HTTP 405 with `Allow: GET`. Character saves, inventory edits and catalog links stay in each player's browser.

Only the GM publishes catalog changes through deployment. The CLI's `--append` and `--update` commands edit the local working copy. They never contact the server. Deploy the reviewed files and restart the API to make changes available to players.

## Character files

Open **Character files** beside **Create character**. Choose **Download character** to save a JSON copy of the active sheet. Finish open edits first. The download includes applied session-only changes, custom gear and private notes in plain text. It excludes other characters, unfinished forms, roll history and temporary targeting choices. Each download captures one moment. Browser autosave continues separately.

To restore a file or move to another browser, choose **Load character file**, review the character and warnings, then select **Add as new character**. The sheet saves a new roster entry and keeps existing characters. Check catalog-linked items if the destination uses a different catalog. Keep the original file until you have verified the new character after a reload.

## Editing in more than one tab

Use one tab per character when possible. The sheet checks the latest saved records before writing. If another tab already changed or removed a character involved in an edit, the sheet keeps your edits in the current tab and shows a **Session only** warning. Switching characters does not overwrite the newer record.

Copy any changes you want to keep before reloading or closing that tab. Reload to see the latest saved version and reapply your changes there. Browser storage cannot lock simultaneous writes across tabs.

## Combat at the table

- Open **Initiative and surprise** to roll for the current hero. Each hero keeps their count and original modifier until **End combat**. Roll for saved heroes first, then add temporary opponents and mark awareness. Clear temporary participants between encounters. Leaving Combat or changing heroes resets these entries. Set flat-footed Defense separately until the first opportunity to act.
- After rolling, open **Initiative and surprise → Ready or delay**. Enter the trigger and intended action. Use **Interrupt now** when the GM confirms the trigger, or expire the unused ready at your next action. A lower delayed count stays until combat ends. Marking an interruption changes initiative. Roll the declared action separately.
- **Movement and withdrawal** previews distances and running checks. For **Grid distance and charge**, count straight and diagonal steps separately. Confirm the route and apply charge modifiers manually. Use **Attack options** for fighting defensively and confirmed flanking.
- Under **Special attacks**, choose a maneuver or **Objects and barriers**. Enter the requested totals before the listed bonuses. These previews leave inventory, conditions and object HP unchanged.
- **Turn actions and provocation** shows action costs and the campaign exception for standing from prone. Check threatened squares with the GM. Set the attacker's posture separately from the defender's position.
- **Cover and concealment** uses the target's Defense before cover and the final attack result. Resolve location, saves and damage separately.
- In **Nonlethal damage**, enter one hit after reductions. Finish the save and any duration roll before leaving Combat. Track the resulting condition manually. The check leaves HP unchanged.
- **Visibility and detection** compares ordinary lighting with a confirmed sense, range and equipment. Use the light source timer to check remaining minutes. The GM confirms actual illumination and location.
- Under **Special attacks → Thrown explosive**, check a square against the burst after resolving the landing. **PL 6 grenade effects** previews one target at a time. Enter final saves separately and spend the grenade once in Gear.

## Encounters and exposure

In **Campaign & notes**, choose **+ Scene note** for a Session Log template. Save it to keep objectives, area effects, deadlines, elapsed time and rewards on the current hero. The exposure, fall and survival previews reset when you leave Campaign. Record lasting changes separately.

Open **Encounter level and XP** to add independent obstacles faced together. Select threat and circumstances or supply a GM-approved EL. Enter one effective level per participant, separated by commas or spaces. Review the proposed shares, then use **Progression → Record XP** once per participant. The preview leaves XP and Wealth unchanged.

In **Overview → Weather exposure**, supply prior checks and confirm clothing modifiers. For **Skills → Disable Device**, use Intelligence unless the GM approves Dexterity for manual precision. Give the modifier to the GM for a secret check. Rolls made on the sheet appear in history. Expand **Task DC, tools and time** for a private preview without rolling. Use **Escape Artist → Restraints and escape time** for the approved rope DC and **Facility access** to choose between your own check and a staff roll.

Expand **Balance**, **Climb**, **Jump**, **Swim** or **Tumble** under **Skills** to check movement and falls. For Jump, enter the check total before speed and Run. Swim rolls already include known gear at −1 per 5 lb, including worn armor. Check missing weights before using the result. Use **Campaign & notes** for falls, acid, electricity and acid rain.

In **Skills**, use **Listen** and **Search** to give the GM a modifier without rolling. Use **Navigate** for travel and recovery, then **Survival** for food, weather, covering tracks or clearing foliage. Record actual time, supplies and damage separately.

In **Combat**, enter attack and Defense totals before size in **Creature size modifiers**. The preview leaves the recorded sheet unchanged. In **Attack options**, confirm invisibility and whether the targeted part is at least 10 feet from the nearest ally when firing into melee. Clear these choices when circumstances change. Selecting an onboard speed opens a vehicle scale guide. Copy the displayed range into the attack distance field.

## Purchases and requisitions

Open **Gear → Purchases and requisitions**. Confirm stock, permissions and the payment method with the GM.

- **Fixed local price** multiplies the agreed price by quantity. Record the currency payment separately. For negotiation, use **Skills → Barter**.
- **Unlisted item value** looks up the first Core Table 7-1 cost at or above the GM’s dollar estimate. Values beyond the table require a GM decision.
- **Buy with Wealth** and **Sell for Wealth** preview a transaction. Confirm the result with **Apply Wealth change** to update the current hero’s recorded balance. Temporary modifiers affect eligibility and checks. Record any helper cost on that hero’s sheet. A license fee and the licensed purchase are separate transactions. A black market purchase uses the adjusted item DC instead.
- **Faction requisition** requires authorization and stock. Selecting a community shows its technology and clears the previous request. After any roll adjustments, enter the final check total for delivery timing.
- **Special purchases** estimates custom and market adjustments. **On-hand object** checks for an existing mundane item during play. **Adventure reward** divides a GM-approved award and applies only this hero’s share.

Add or remove physical items separately in Gear. Use **Campaign & notes** for loan terms, return dates and payments. Only applied Wealth changes persist from the calculator. A session-only warning means the browser could not save the change.

## Trade estimates

In **Skills**, expand **Barter**. The Fallout check takes 20 minutes. Roll once per side, resolve any adjustments and enter both final totals with the asking price. The preview keeps fractional prices exact. Confirm special percentage benefits and settlement with the GM.

If the GM selects merchant attitudes or opposed Wealth, change the method for this exchange. Enter Wealth totals before the optional Diplomacy bonus. The preview never changes gear, money or Wealth. Record an accepted exchange once.

## Campaign notebook

Under **Campaign & notes**, open **Radiation exposure** to preview a hazard. Add up visits over 24 hours and enter the total rounds and qualifying cover hardness. For a flash, select the zone. For residual fallout, choose both the era and zone. For attacks, use the named trigger or known exposure degree.

Roll Fortitude and confirm the outcome before rolling incubation or damage. The preview resets when you leave the section. Choose **+ New note** to save the exposure time, next save and damage due. Update the total Constitution damage once in **Combat**. The sheet leaves elapsed time and recovery to the table.

Use **Poison, disease and radiation follow-up** for ordinary exposure and subsequent saves. Confirm immunity and any applicable airborne exposure. On a successful Treat Injury check for this save, enter the caregiver’s ranks once. Leave the field at zero if an active condition already grants those ranks. Confirm the final result after any roll adjustments. A failure clears the previous daily success, so recheck that box if correcting a mistaken failure. Track the deadline, damage and any exceptions in a saved note. No clock advances automatically.

Open **Campaign & notes** to search the active character's plain-text notes by title or content. Filter by category or choose **Pin note** and **Save** to keep an entry at the top. Within each group the most recently saved notes appear first. Existing notes appear as **Campaign notes**.

Choose **+ New note** to start an entry. Leave the title blank to use the first line. Each character keeps a draft while you switch sections or characters. Choose **Save** before refreshing or closing the page. Saved notes stay in this browser.

## Removing a saved character

Select the character under **Active character** if you have multiple saves. Choose **Remove character**, check the name and player, then choose **Permanently remove**. This deletes that character's sheet from this browser, including gear, notes and conditions. Choose **Cancel** or press Escape to keep it.

The next saved character opens, or the previous one if you removed the last entry in the list. When the roster is empty, the sample character opens with its own data intact.

## Quick Rolls and favorite skills

On **Overview**, use **Attack** and **Damage** separately. Choose **Show all attacks** to see more than two. Search for a skill to roll it directly, or choose **View all skills** to continue the search on **Skills**.

Star a skill on either page to save it for the active character in this browser. Overview shows the first four available favorites in the order you starred them. With no favorites, it suggests four checks by rank. Clear the search to return to your shortcuts. On **Skills**, choose the **Favorites** filter to see every starred skill, or expand a skill to inspect its total and edit modifiers.

Roll history shows the newest 25 results first. Use the page selector to inspect older rolls. A new roll returns you to the newest page. Collapsing the panel keeps the history and your custom dice formula for the session.

## Refreshing the rules catalog

**Rules compendium** and **Include advanced classes** on Progression share one validated catalog in memory. Opening either within five minutes of a successful load reuses the results. Choose **Refresh rules** in the compendium to check for a new deployment immediately. Reloading the sheet clears the cache. Equipment uses its existing refresh controls.

## Custom conditions

On **Overview**, open **Conditions** and choose **+ Add condition**. Give it a name, enter an optional description and use **Add modifier** for each adjustment. For example, Heavy fog might give Spot −2 and Speed −5 ft. Leave the modifiers empty to track a reminder.

Matching modifiers add together. **All rolls** includes custom dice and automatic rolls such as healing and duration. Use **All d20 rolls** or a narrower target to limit the effect. A score adjustment affects related totals, while an ability check adjustment applies only to the check. Adjusting maximum HP also changes current HP by the applied difference.

Custom conditions are saved per character in this browser. Clear **Apply now** to save one for later. Use the **On/Off** switch under **Saved conditions** to apply or remove its modifiers without losing the definition. Switching off preserves resources spent and previous roll results. **Edit** keeps the current switch setting. **Delete** removes the saved condition after confirmation.

## Sharing custom gear

On **Gear**, use **+** beside Weapons or Armor. Start with a blank item, copy an equippable catalog template, or choose **Import JSON**. Review the fields and add the item. Expand a custom item to edit it or choose **Export JSON**.

For approved deflecting, plasma-coated or seeker rounds, open **Gear → Weapons → PL 7 prototype ammunition**. Record the designation, matching caliber and number of 20-round lots. Expand an empty ballistic firearm to transfer rounds. Keep the original reserve carried when unloading. To change ammunition, edit the firearm or link it to the catalog, unload first. For a plasma-coated shot enter the armor included in target Defense under **Attack options**. Expand the damage roll to see the ballistic and fire shares. *Future*, pp. 73–74.

Under **Gear → Weapons → PL 7 concussion weapons and gravity snare**, record a named weapon after GM approval and acquisition. Equip it, then use Quick Attacks or Combat. Expand a damage roll for the rod split or rifle impact calculator. For a snare hit, enter the target’s save outcome before making another attack. Track effects on the target separately. *Future*, pp. 73–74.

For *Apocalypse* weapons (pp. 25–26), use **Gear → Weapons → Apocalypse weapons and ammunition**. Record each acquired weapon and its supplies after settling trade. The sheet counts disks individually, ten per lot. Enter any known unit weights in Inventory. Expand the weapon, confirm the actions and load one shot. Loading takes supplies from carried reserve stacks in inventory order. Quick Attacks and Combat spend the shot even on a miss. The remaining CO₂ stays with that weapon. These presets keep their own loading rules and save with the character. Existing custom weapons retain their original behavior.

Each file contains one definition under `item`, with `format` set to `d20-modern-fallout/equipment` and `version` set to `1`. The file limit is 64 KiB. Gear imports create separate, unequipped copies. Quantities, loaded rounds, character data and catalog IDs stay local.

The carried total includes equipped gear. Expand an entry marked **Weight missing** to enter pounds per unit, or use **Edit custom item** for custom equipment. Blank means unknown. Enter zero for a weightless item. Local weights leave the catalog unchanged.

### Link a personal item after GM approval

1. In **Gear**, expand the custom weapon or armor you already own. If you want a backup of your version, choose **Export JSON** first.
2. Select **Link to catalog**. A unique name match is suggested. If the GM renamed the item, select its published name. Use **Refresh catalog** if it was just published.
3. Compare the custom and published stats. Select **Confirm link** to replace the personal definition on that row. **Cancel** leaves it unchanged.

The row now shows **Catalog linked**. Its quantity and equipped status stay the same, and it follows future GM revisions by ID. Other copies remain independent. If the catalog omits weight, your existing weight is kept as a local estimate. The preview warns if the published capacity would reduce the loaded count.

## Reviewing equipment for the campaign catalog

Run the validator from the repository root. It reads one or more Gear exports and the local campaign catalog. No running server or GM key is required. See the [step-by-step CLI guide](scripts/README.md) for a sample export, troubleshooting and PowerShell examples.

```powershell
npm run validate:equipment -- ".\Moon shell.json" ".\Sunbeam.json"
npm run validate:equipment -- --append ".\Moon shell.json"
node scripts/validate-equipment.js --json ".\Moon shell.json"
```

The [validation script](scripts/validate-equipment.js) prints the normalized item for manual review. It rejects invalid exports, unexpected fields, conflicting attack types, files larger than 64 KiB and names already used by the catalog or an earlier valid file in the same run. Missing weight is a warning. Zero is a valid weight.

Use `--json` for an array of per-file results. Exit codes are `0` for all valid, `1` for any invalid or unreadable file and `2` for incorrect usage.

Use `--append` to add a validated batch or `--update` to revise one custom item while keeping its catalog ID and saved-character links.

```powershell
npm run validate:equipment -- --update homebrew.armor.moon-shell "Moon shell revised.json"
```

Review the proposed changes and confirm with `y` or `yes` to save them to [custom-equipment.json](packages/compendium/custom-equipment.json). Press Enter to cancel. Other modes remain read-only. Deploy the updated file and restart the Node API when ready. See the [publication example](scripts/README.md#5-publish-moon-shell-manually) and [update walkthrough](scripts/README.md#6-update-an-existing-custom-item).

When players reload the sheet after deployment, linked custom catalog items refresh their names, weights, capacities and ammunition across saved characters. Inventory quantities and equipped selections stay intact. Local JSON imports are independent copies.

## Local development

Use Node.js 24 or newer and npm. From the repository root, run `npm ci` to install dependencies, then run `npm run dev` to start both servers in one terminal.

Open the local URL Vite prints (usually http://localhost:5173). The terminal labels output by service. Press Ctrl+C once to stop both servers.

| Command | Serves |
| --- | --- |
| `npm run dev` | React app and Node API together |
| `npm run dev:web` | React app only, useful when the API is already running |
| `npm run dev:api` | Node API only at http://127.0.0.1:3001 |

Vite forwards `/api` to the Node server during development. Request `/api/health` through either service to check connectivity. Run `npm run build` to compile the frontend into `dist/`.

## Single Node deployment

Use Node.js 24 or newer. In a fresh release directory containing the project and reviewed catalog files, run

```powershell
npm ci
npm run verify
npm start
```

Open [the sheet](http://127.0.0.1:3001/), [the Field Manual](http://127.0.0.1:3001/compendium/) and [the health check](http://127.0.0.1:3001/api/health) on the same server. Use GET for monitoring. The server rejects HEAD and other non-GET methods. The separate `npm run start:api` command still starts only the API. For local HTTPS, replace `npm start` with the steps below.

`npm run verify` builds the sheet and manual, checks the startup JavaScript budget and deferred screens, compares the bundled rules data with the full records and runs the test suite. The GitHub Actions workflow runs the same command after `npm ci` on pushes and pull requests.

### Rules regression workflow

1. Find the guide, ruling ID and workflow in the [coverage matrix](docs/rules-coverage.md). Run `npm run coverage:rules` to build the full passage index locally. Without test results, named scenarios remain unverified.
2. For a discrepancy, record the PDF page and approved interpretation. Reproduce it with a failing test at the normal sheet entry point. Include the boundary, a counterexample and a save/reload case when state persists. Exercise every affected path, including preview and actual roll.
3. Share the calculation in `packages/rules`. Link the case in [rules-scenarios.js](scripts/rules-scenarios.js) using a stable title fragment. Review heading routes in [rules-workflows.js](scripts/rules-workflows.js) and decision mappings in [rules-adjudications.js](scripts/rules-adjudications.js). Keep uncertain behavior visible in the [backlog](docs/rules-backlog.md).
4. After reviewing changes to guides or mappings, use `npm run coverage:update` and inspect the matrix and inventory diff. Changes to the [class table baseline](apps/web/src/campaign-progression-baseline.js) require checking the relevant source rows independently. These projections exercise arithmetic across species, including combinations that may be ineligible at creation.
5. Run `npm run coverage:baseline` for intentional test additions, renames or replacements. The command reports additions and removals against the previous inventory. Review every removal in `docs/regression-cases.json`. Run `npm run verify` before merging. It rejects source drift, missing mappings for rulings, missing suites, skipped tests and changes to the inventory of test names. It never refreshes the baseline.

The local `reports/rules-coverage.csv` links passages, rulings and named scenarios. The smaller `reports/reviewed-passages.csv` isolates individual passage decisions in `scripts/review-*.js`. These override heading classifications. The original 560 decisions and subsequent additions in `scripts/review-inherited.js` share the same verification checks. Use `reports/inherited-passages.csv` for the remaining queue without adjudications, tests or individual decisions. Verification flags missing, duplicate and unclassified passages. When editing or reordering reviewed text, check each changed ID and digest in `docs/rules-inventory.json` against its current text.

A passing run verifies the stated examples. Test names alone cannot detect weakened assertions, so review the assertions and the baseline together. Browser workflows in Vitest use a simulated DOM. Check real-device behavior separately for changes involving layout, storage origins or browser permissions.

### Local HTTPS on one Node process

On Windows, use PowerShell 7.4 or later. From the project root, run the first command once to generate a local certificate. Skip generation if you already have the certificate and key.

```powershell
pwsh -File ./scripts/new-local-https.ps1
npm run start:https
```

Use [the HTTPS sheet](https://127.0.0.1:8443/), [the HTTPS manual](https://127.0.0.1:8443/compendium/) and [the HTTPS health check](https://127.0.0.1:8443/api/health). This listener binds only to `127.0.0.1:8443`, ignores `HOST` and `PORT`, and serves the built files and API together. No Vite process or second API listener is needed. Stop a foreground server with Ctrl+C and restart it after rebuilding.

The certificate and private key live under `%LOCALAPPDATA%\D20ModernFallout\tls`. Keep `localhost.key` private and outside the repository. Generation leaves Windows trust settings unchanged. For a browser that trusts a local certificate, verify its fingerprint against the generation output before trusting that specific public certificate. Alternatively, set both `TLS_CERT_FILE` and `TLS_KEY_FILE` to paths for an existing trusted PEM certificate and matching key valid for `127.0.0.1`. Missing files or incomplete settings prevent HTTPS startup.

Use the same URL every time. Even on this PC, saves on the HTTP development address or on `localhost` are separate from saves on `https://127.0.0.1:8443`.

The generated certificate expires after 90 days. To renew, stop the server, retire any trust entry for the old certificate and move the protected `tls` directory aside. Run the generator again, verify the new certificate and restart on the same address. Do not commit or share the private key.

### HTTPS and existing saves

**Use HTTPS for remote players, including players on a local network.** For remote access, `npm start` serves HTTP on `127.0.0.1:3001` by default. Terminate TLS at a reverse proxy with a certificate trusted by players' browsers. Forward the entire origin including `/assets/`, `/compendium/` and `/api/` to the combined listener. Only `npm start` honors `HOST` and `PORT` overrides. The API-only commands keep the fixed address used by Vite.

The sheet requires a secure browser context and `crypto.randomUUID()` to create characters, notes and inventory records. Local development on `localhost` or `127.0.0.1` can use HTTP in supported browsers. The standalone Field Manual remains available independently.

Preserve **the exact scheme, hostname and port that players already use** whenever possible. Switching from HTTP to HTTPS or changing the port creates a new browser storage origin. Saves remain in the original browser profile on the old origin. The server cannot transfer them. Before switching origins or redirecting traffic, keep the previous release available, back up the saves and verify a separate transfer with a test profile. Confirm that the roster, notes and gear survive a reload on the new origin before retiring the old one.

Before inviting players, open the actual HTTPS address from another device in a fresh browser profile. Create a test character, save a note, add an inventory item, reload and confirm all three persist. Verify the manual and both catalog screens on that same address. A local health check alone cannot verify these browser workflows.

### Upgrades and rollback

1. Build the new release separately. Keep the running release and its complete `dist/` intact. The server reads the build and catalogs into memory at startup, so rebuild and restart after approved content changes.
2. Set `PREVIOUS_DIST` to the absolute path of the previous release's `dist/` before starting the new process. Leave it unset on first installation. This keeps the previous build's hashed JavaScript and CSS available for open tabs. The new process always serves its own HTML, manual and catalogs.
3. Check the new listener before switching traffic. Load the sheet, open Rules, check `/api/health`, and open `/compendium/approved-prestige.html`. Then try an unopened section from an existing tab. Only one prior build is supported. Have players save their work and reload older tabs before retiring that build.
4. To roll back, restart the retained release on the same public origin. If it supports `PREVIOUS_DIST`, point it at the outgoing build so its open tabs can finish loading. For a release predating this host, restore its original web and API hosting configuration.

## Field Manual 2277

Open **Rules compendium** on the character sheet or visit [the manual](/compendium/). The book works without the API. Its contents, cross-references, tables and artwork are static files.

Use **Fallout only** in the header to limit browsing and search to the published 2277 campaign. The [campaign contents](/compendium/approved.html) use the same reviewed rules and equipment records as the read-only API, including approved custom equipment at build time. Campaign summaries replace mixed source extracts. Conditional and NPC-only rules retain their access labels. Approval does not grant character eligibility.

The switch remembers your preference when you return to `/compendium/` with browser storage enabled. Direct links always open their own edition. Rebuild and deploy the static manual when publishing catalog changes.

`npm run dev:web` generates the manual before starting Vite, including when launched by `npm run dev`. `npm run build` also generates it. After changing a source during development, run `npm run build:compendium` and refresh. The combined Node server redirects `/compendium` to `/compendium/` and serves the manual index there. Missing pages and assets return 404.

[The inventory](scripts/manual-inventory.js) determines reading order and illustration placements. It includes the top-level rules in `docs/converted/`, the 2277 campaign ruleset and the Core pilot. The conversion tracker and draft OCR are excluded. Consult the campaign ruleset for applicability.

Write each article around a player task or rule. Use descriptive headings and link related topics directly. Keep page layout, OCR notes and reading order instructions in the review archive. Put citations in standalone paragraphs beginning with `Source: `. **Show sources** reveals these citations across both editions. They also appear in print and without JavaScript. Keep rules, eligibility restrictions and meaningful differences between sources in the main text.

**Rules by topic** combines procedures from multiple books. Each guide starts with a shared procedure or comparison. The build places the detailed rules from each source under the relevant topic. Register guide and source Markdown in scripts/manual-inventory.js and assign source sections by heading in scripts/manual-topics.js. Keep each rule in one place and link to it from related sections. When a section has been fully merged, leave its heading and a single Markdown link to the guide heading as its entire body. The builder treats this as a bookmark alias. Adjust the reading order in `scripts/manual-topics.js` to keep related sections together. When moving a published guide heading, record its former fragment and new destination in `scripts/manual-bookmarks.json`. Old article URLs redirect to the matching guide section, including bookmarks for articles split across topics. The guides include variants, so the Fallout-only edition continues to use the approved catalog.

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
