# Repeatable web performance check

Run from the repository root with Node 24+, the project dependencies and desktop Chrome installed. Playwright is optional for development. Use an existing installation by setting `NODE_PATH` to its containing `node_modules` folder, or install it separately in PowerShell.

```powershell
$tools = Join-Path $HOME '.cache/d20-web-check'
npm install --prefix $tools playwright@1.62.1
$env:NODE_PATH = Join-Path $tools 'node_modules'
```

Build the revision under test and run the check without other builds, tests or heavy work in progress.

```powershell
npm run build
node scripts/web-performance.js --runs 1 > "$env:TEMP/web-check.jsonl"
if ($LASTEXITCODE -ne 0) { throw 'Incomplete browser check' }
Get-Content "$env:TEMP/web-check.jsonl" | ConvertFrom-Json |
  Format-Table mbps,size,catalog,cache,lcpMs,searchMs,catalogOutcomeMs,transferBytes,savedBytes
```

One run is a smoke test. For release comparisons use `--runs 20` and record the Git revision, machine and Chrome version with the results. Compare p75 for each combination of speed, size, catalog mode and cache state separately. See the [proposed targets](web-refactor-plan.md#proposed-acceptance-targets). The check fails on a broken interaction, unexpected catalog request count or missing save. It does not enforce timing thresholds.

## Scenarios

By default the script serves the existing `dist/` on loopback using Vite preview. See [Phase 7](#phase-7-single-node-host) for the combined Node mode. It uses headless Chrome with a fresh isolated context per pair. A cold navigation is followed by a normal reload with the same synthetic storage restored and browser cache retained. No player profile, persistent browser directory or separately running API is used.

Each preview run emits 24 JSON lines. Both 10 Mbps with 80 ms latency and 3 Mbps with 150 ms latency use 2 Mbps upload, 4× CPU slowdown and a 1366 × 768 viewport.

- Size 0 opens the sample sheet. Sizes 1 and 25 restore synthetic copies with inventory, notebook entries and a condition.
- Three additional size 25 cases equip one linked item. Preview serves the local campaign equipment list plus the fixture immediately, after a one-second delay, or returns HTTP 503. This response is uncached. A missing `catalog` field indicates a sheet with no catalog dependency.

## Reading the report

- Times use milliseconds since navigation. `mountMs` marks the Overview search input insertion. `fcpMs` and `lcpMs` are the browser's first contentful paint and latest observed largest contentful paint. After the first LCP entry the driver fills “survival”. `searchMs` marks the single-result status appearing in the DOM, including automation overhead. It is independent of catalog readiness.
- `catalogOutcomeMs` marks the linked item appearing in Quick Rolls or the retry action appearing on failure. `longTasks` and `longTaskMs` count and sum observed main-thread tasks of at least 50 ms through search and the catalog outcome, before the edit.
- `requests` and `catalogRequests` count Playwright request events including cache revalidations. `encodedBytes` and `transferBytes` sum Chrome navigation and resource timing entries for encoded bodies and estimated transfers including headers. Timing entries can include the browser favicon and omit unfinished responses. Use transfer size for warm comparisons.
- `savedBytes` sums the UTF-8 payloads passed to successful local storage writes during one name edit through Character details. It measures serialization volume, not browser quota or the net change in stored size.

## Startup budget and first screen opens

Run both checks from the repository root with the project dependencies. They build in memory without modifying `dist/`. The startup check follows the production entry, module preloads and static imports, counting each JavaScript file once. It fails above 252,885 combined gzip bytes, if any of the eight deferred screens loads eagerly, or if the startup graph includes a full copy of either projected source.

```powershell
node scripts/check-web-startup.js
node scripts/check-web-projection.js
```

For first opens, build the revision with `npm run build` and set up Playwright as above.

```powershell
node scripts/web-screen-performance.js --runs 1 > "$env:TEMP/web-screens.jsonl"
if ($LASTEXITCODE -ne 0) { throw 'Incomplete first-open check' }
Get-Content "$env:TEMP/web-screens.jsonl" | ConvertFrom-Json |
  Format-Table mbps,screen,loadingMs,mountedMs,readyMs,assetRequests,assetBytes,catalogStartMs,catalogWaitMs
```

Each run emits 16 rows. Both network profiles open creation and each secondary section from the sample Overview in separate fresh contexts. The benchmark uses local preview responses with the campaign equipment and rules lists. Compare the same screen, network and catalog contents across builds.

- Times start at the click. `loadingMs` records insertion of the screen loading message if present. `mountedMs` records the destination heading. `readyMs` records a screen-specific marker such as the creation form input, Combat attacks heading or catalog search box. These measure DOM changes. Check actual paint and keyboard access separately.
- `assetRequests` and `assetBytes` count completed requests and encoded body bytes for built assets requested after the click. `catalogStartMs` and `catalogWaitMs` report the start and duration of the separate catalog request. Gear can display controls during the request. Both catalog browsers need data before search appears. Network and screen loading can overlap.
- Compare first-open times with the [performance targets](web-refactor-plan.md#proposed-acceptance-targets). Investigate slow opens without visible feedback and long delays between the destination heading and usable controls. Use multiple runs for release decisions.

## Phase 2 comparison

Compared Phase 1 (`ba8a82c`) with Phase 2 (`361bcac`) using Chrome 159 and the profiles above. These observations are from one run per scenario. They do not establish release percentiles.

Startup JS fell from 355,083 to 280,984 gzip bytes (20.9%). The initial graph contains none of the eight secondary screens. CSS remains a single file (8,230 gzip bytes) because retrying a failed split stylesheet left the notebook unstyled. The converted rules chunk still loads on startup.

With 25 characters and no catalog dependency at 3 Mbps, cold largest contentful paint moved from 1,816 to 1,572 ms and first successful search from 1,962 to 1,719 ms. Warm largest contentful paint moved from 536 to 516 ms.

| First open from sample Overview at 3 Mbps | Phase 1 mount (ms) | Phase 2 mount (ms) | Phase 2 ready marker (ms) |
| --- | ---: | ---: | ---: |
| Creation | 33 | 321 | 321 |
| Skills | 71 | 237 | 237 |
| Combat | 37 | 214 | 214 |
| Gear | 40 | 258 | 258 |
| Progression | 41 | 336 | 336 |
| Campaign & notes | 33 | 219 | 219 |
| Equipment catalog | 26 | 210 | 619 |
| Rules compendium | 25 | 217 | 3,018 |

All eight first opens added latency. The loading message appeared in the DOM within 24 ms across both profiles, and local controls stayed within the proposed 1.5-second budget. Keep the screens deferred and reuse them on return. Equipment search was previously ready at 611 ms. Rules search rose from 2,831 to 3,018 ms, including a 2,711 ms catalog request that started after the screen loaded. Evaluate overlapping that request with the screen download during catalog profiling.

## Phase 3 comparison

The production build at `705812b` reduces initial JavaScript from 280,984 to **244,424 gzip bytes** relative to `38da368`. That saves 36,560 bytes (13.0%). The rules chunk shrank from 867,314 to 496,058 minified bytes. The graph still has two initial JavaScript files, 20 rules inputs and no secondary screens. No new fetch is needed to use the sample sheet.

### Data needed by the sheet

The [sheet record filters](../packages/compendium/sheet-records.js) run through Vite only for three named compendium readers during builds. They preserve `sourcePdf`, record order, and every field in each selected record. This avoids maintaining copies of the data or reproducing calculations in the build. Other readers, the Node catalog, manual generator and development server retain full sources.

| Converted input | Reader and fields | Production selection |
| --- | --- | --- |
| `fallout-player-perks-classes.json` | `character-creation.js` exposes complete feat and talent records. Class choices use IDs, names, prerequisites, class references, tiers, choices, selection, descriptions, effects and source information. `skills.js` uses Barter's ID, name, ability, untrained flag and source pages. | 79 of 299 records, comprising 60 feats, 18 talents and Barter |
| `past-player-equipment-travel.json` | `starting-equipment.js` reads table ID, source and row fields `name`, `damage`, `damageType`, `critical`, `size`, `group` and `proficiency` for the existing starter item mapping. | One complete table out of 184 records |

Overview still uses the original species and trait effects, defense by level, and skill and equipment lookups. Storage restoration and activations still use the same shared functions. The filters reached the savings target without trimming individual records or introducing asynchronous data dependencies.

Run both checks above after editing these imports, the reviewed data or Vite configuration. The parity check compares a production-built fixture to direct Node imports using full records. It checks creation and gear exports, consumables, language choices, origin-specific skills and progression, the offline sample and a restored character with equipment and a manual modifier. It compares deterministic rolls and available abilities. Both checks are separate from `npm test`.

### Browser results

On Chrome 159 at 3 Mbps, 150 ms latency and 4× CPU slowdown, five alternating pairs of fresh sample loads gave median largest contentful paint of 1,552 ms in Phase 2 and 1,460 ms in Phase 3. After loading Overview, disconnecting each context and rolling Survival and Initiative with the same random input produced identical sheet text.

All 24 startup and 16 first-open smoke scenarios completed. With 25 characters and no catalog dependency at 3 Mbps, cold largest contentful paint was 1,476 ms, warm paint was 508 ms and first successful search was 1,643 ms. A name edit still wrote 95,017 bytes. First screen mounts ranged from 209 to 341 ms. Rules search still took 3,029 ms including 2,719 ms of catalog wait. These are single-run observations for the smoke scenarios, not release percentiles.

## Phase 4 comparison

The sheet at `b34472c` selects the active character by ID from one roster. The sample remains separate. On a normal mount with a saved roster and no catalog changes, the sheet reads the roster once, restores each member once and writes nothing. The saved keys and record format are unchanged.

| Responsibility | Owner |
| --- | --- |
| Roster, selection, session-only changes and grouped retries | `use-roster.js` |
| Validation, latest-record comparisons and browser storage I/O | `character-storage.js` |
| Turn state and per-character history | `use-rolls.js` |
| Catalog refresh and inventory edits | `use-sheet-gear.js` and `inventory-actions.js` |
| Cross-section draft retention and local editing | `use-notebook-drafts.js` and `views/notebook.jsx` |
| Navigation and props for each screen | `pages/character-sheet.jsx` |

Paths are relative to `apps/web/src`. The sheet component shrank from 463 to 185 lines. The added conflict checks increased initial compressed JavaScript from 244,424 to 245,850 bytes, within the 252,885-byte budget.

The sheet compares the affected records with their last known versions before writing. A failed multi-character edit stays grouped for retry. A switch updates the selected ID without replacing character fields. In two Chrome tabs, an older edit previously replaced a newer saved name. The same sequence now preserves the newer name in storage and warns that the local edit is session-only. Concurrent read and write operations across browser tabs are still not atomic.

### Large roster and first opens

All 24 startup and 16 first-open scenarios completed on Chrome 159. At 3 Mbps with 25 characters and no linked catalog, the single-run comparison against Phase 3 (`23a844f`) showed the following results.

| Measurement | Phase 3 | Phase 4 |
| --- | ---: | ---: |
| Cold largest contentful paint | 1,476 ms | 1,488 ms |
| Warm largest contentful paint | 508 ms | 528 ms |
| Cold first successful skill search | 1,643 ms | 1,641 ms |
| Bytes written on a name edit | 95,017 | 95,017 |

The small timing differences do not establish a speed change. A single edit still serializes the full roster. On the same network profile the sample's secondary screens mounted in 214–346 ms. Rules search took 3,008 ms including 2,694 ms of catalog wait. Profile the catalog request and interaction costs in Phase 5.

## Phase 5 interaction and catalog profile

After the build, use the Playwright setup above. The optional `--dist` selects a saved production build, and `--trace` writes a Chrome trace with named interaction marks. Standard output contains one JSON record per action or memory snapshot.

```powershell
node scripts/web-interactions.js --dist dist --trace "$env:TEMP/web-interactions.json"
```

Compared Phase 4 (`791ceb3`) with Phase 5 (`6ac0c4d`) in Chrome 159 at 1366×768 with 4× CPU slowdown, 10 Mbps and 80 ms latency. The preview serves the local catalogs, returns a 503 on the first Rules request and disables HTTP caching. Times run from the first input or click to the last React commit observed during the action. Typing measures the whole sequence. These single-run measurements exclude subsequent paint time and cannot establish small speed differences.

| Action | Phase 4 ms | Phase 5 ms | React commits before → after |
| --- | ---: | ---: | ---: |
| Type `survival` in Quick Skills | 147 | 118 | 8 → 8 |
| Choose a species | 9 | 8 | 1 → 1 |
| Preview a level | 19 | 17 | 1 → 1 |
| Open custom armor dialog | 28 | 27 | 1 → 1 |
| Open Rules with a failed request | 225 | 222 | 4 → 4 |
| Retry successfully | 957 | 952 | 2 → 2 |
| Type `strong` in Rules | 173 | 129 | 6 → 6 |
| Replace query with an unmatched term | 9 | 3 | 1 → 1 |
| Return to Rules, median of five visits | 969 | 65 | 2 → 1 per visit |
| Include advanced classes after visiting Rules | 893 | 7 | 3 → 1 |
| Roll with 500 results in expanded history | 34 | 15 | 1 → 1 |
| Roll with history collapsed at 501 results | 45 | 10 | 1 → 1 |
| Expand history | 19 | 6 | 1 → 1 |

### Repeat visits and memory

Each build issued one failed GET and one retry. The next five visits and advanced class lookup went from six additional GETs to zero. At 3 Mbps and 150 ms latency, three visits showed the same 963 entries. First open took 3,431 vs 3,439 ms. Return visits took 2,876 and 2,883 ms before, 105 and 108 ms after. The initial download remains a cost.

The sheet retains one validated Rules response in memory. The next entry after five minutes checks for new data without interrupting an active draft. Refresh rules bypasses reuse immediately. Equipment loading stays independent. After garbage collection on Overview, both builds retained 1,510 DOM nodes before and after five switches. Heap usage went from 7.85 to 8.21 MB on Phase 4 and 9.16 to 9.55 MB on Phase 5. The extra retained catalog has a memory cost. Five switches cannot rule out long-session leaks.

The script batches 500 Dexterity clicks to prepare history, then times individual rolls. Expanded history now mounts 25 entries, down from 500. Page-wide retained nodes fell from 16,022 to 2,416 and heap from 10.98 to 10.32 MB. Collapsed history mounts zero entries, down from 501, with 1,527 vs 15,563 retained nodes and 10.19 vs 12.61 MB of heap. All rolls remain in session memory for paging.

### Derived work and regression checks

In a separate instrumented run with 12 active conditions and one favorite, 20 rolls previously triggered 860 skill total calculations and 20 recalculations each of loadout and consumable profiles. With stable inputs all three counts fell to zero. Quick Skills calculates totals after selecting shortcuts. Checks against the previous algorithm matched across 128 combinations of origin, armor, favorites and search. The species choice already committed in 9 ms, so creation context stayed unchanged.

All 24 startup and 16 first-open scenarios completed. At 3 Mbps with 25 unlinked characters, cold largest contentful paint stayed at 1,488 ms, warm paint was 520 ms and first successful cold skill search took 1,656 ms. In the separate first-open check, Rules search became ready in 2,999 ms including 2,694 ms of catalog wait. Initial gzip JavaScript grew from 245,850 to 246,545 bytes and stayed within budget. The projection comparison, 536 tests and separate read-only API check passed. The equipment file hash stayed unchanged. Design verified desktop and phone layouts and keyboard access to all 20 pages of a 500-roll history.

## Phase 6 styles and standalone Field Manual

The creation wizard imports `pages/character-creation.css`. The Equipment and Rules browsers share `views/catalog-browser.css` through their common browser component. Keep tokens, typography, focus, shared dialogs and roster controls in `styles.css`. Production still serves one CSS file so retrying a failed screen import cannot leave that screen without styles.

When changing the cascade, compare creation first and after Progression, then load the two catalogs in opposite orders. Check list → detail → return, keyboard focus and Escape. Include widths 543/544/545 px and 863/864/865 px, a phone and 740×320 landscape. In creation, check the nested option checkboxes and **Assign languages** → **Add language**. The first extraction changed their sizes even though all declarations were present. Lowering the specificity of the wizard defaults lets the pickers keep their own sizing in either order.

### Manual checks

After setting up Playwright as above, run the following from the repository root.

```powershell
npm run build
npm test -- src/field-manual.test.js
node scripts/check-field-manual.js
```

The build regenerates the manual. The tests check local links, heading IDs, search destinations, scope and artwork. The Chrome check blocks the API, verifies that the sheet requests no manual content before navigation, and opens `/compendium/`, `approved.html` and `approved-prestige.html` directly. It checks search and empty results, keyboard scope switching with query preservation, linked headings, Back, image decoding and layout at 1366×768 and 320×640.

Chrome 159 with 4× CPU slowdown parsed the full index (2,998 entries) in 1.4–1.8 ms and the approved index (1,218 entries) in 0.4–0.5 ms in the initial check. Typing `knight` took 1.0–3.7 ms per synchronous input handler. A repeat during the test suite reached 9 ms per key. Parsing measures JSON decoding alone. Input timings include DOM replacement and exclude paint. These samples gave no reason to change search. A separate scan of the 136 built pages found no broken local targets across 32,196 references including 4,216 search destinations.

### Phase 6 results

Compared with Phase 5 (`4b35fc4`, the rollback point), the production build at `454ea0c` changed only the stylesheet among sheet assets. Gzip CSS went from 8,243 to 8,232 bytes. Initial JavaScript stayed at 246,545 gzip bytes and deferred JavaScript was byte-identical. All 281 manual files were byte-identical. The full index, approved index and prestige chapter measured 185,565, 80,086 and 204,542 bytes respectively before compression, excluding linked resources.

All 536 tests, the startup dependency check and the projection comparison passed. Design compared 144 standard views and 12 nested dialog states against Phase 5. Intermittent screenshot differences near the breakpoint disappeared on repeat with stable focus and layout. The corrected nested dialogs matched across both load orders.

All 24 startup and 16 first-open smoke scenarios completed. At 3 Mbps with 25 unlinked characters, cold largest contentful paint measured 1,684 ms versus 1,488 ms in Phase 5, warm paint 512 versus 520 ms and first successful cold skill search 1,885 versus 1,656 ms. Creation mounted in 311 ms. Rules became usable in 3,009 ms including 2,701 ms of catalog wait. These single samples cannot establish a timing trend. Repeat the release comparison on the intended host before drawing conclusions.

## Phase 7 single Node host

Use the [deployment instructions](../README.md#single-node-deployment) for the live process. For repeatable local checks, build once and use the Playwright setup above. Each command starts the same combined server as `npm start` on a free loopback port and closes it afterward.

```powershell
npm run build
npm test -- src/read-only-api.test.js src/single-node.test.js
node scripts/web-performance.js --node --runs 1
node scripts/web-screen-performance.js --node --runs 1
```

The Node startup check emits 16 rows per run. It uses the sample, one character, 25 characters and a 25-character roster linked to a real equipment record. It verifies that catalog readiness follows the response. Both scripts check for unexpected manual requests. Omit `--node` to keep using Vite preview, including the simulated slow and failed equipment requests in the startup check.

### Results

Two smoke runs on Windows with Node 24.13.0 and Chrome 159 exercised 16 startup and 16 first-open cases each. The table shows both observations on the 3 Mbps, 150 ms, 4× CPU profile. The timing runs used the combined host at `674972e` and `ddbe5d8`. The only code difference was the API-only listener configuration. These loopback observations exclude public hosting, TLS and reverse proxy costs. Use at least 20 runs per profile for release comparisons.

| Measurement | Run 1 | Run 2 |
| --- | ---: | ---: |
| Cold largest contentful paint, sample | 1,460 ms | 1,500 ms |
| Cold largest contentful paint, 25 unlinked | 1,576 ms | 1,492 ms |
| Warm largest contentful paint, 25 unlinked | 376 ms | 372 ms |
| Cold first skill search, 25 unlinked | 1,727 ms | 1,651 ms |
| Cold linked equipment ready, 25 characters | 2,067 ms | 1,784 ms |
| Rules first open, including network | 847 ms | 838 ms |
| Rules catalog wait | 542 ms | 538 ms |

Chrome reported 255,677 transfer bytes for startup assets on cold visits and zero on normal reload. HTML and manual files revalidate with ETags. Hashed assets are immutable for one year. The server prepares original and gzip responses in memory at startup, trading process memory for less work per request. The no-store Rules list went from 946,501 bytes to 139,304 bytes on the wire with gzip. The Equipment list went from 147,386 to 23,703 bytes. The Phase 6 preview used uncompressed catalog responses and took 3,009 ms to open Rules under the same slower network profile.

### Deployment checks

All 296 built files matched their source bytes after gzip decoding and returned 304 with matching validators. The combined host matched the API-only process for both lists and all 1,196 detail records. Rejected methods left the equipment file unchanged. Design matched 34 screenshots between Node and Vite preview on desktop and mobile.

For the rollover drill, build a second copy with a distinct Skills chunk. Edit the sample name in Chrome, keep Skills unopened and switch servers on the same origin with the outgoing build supplied as `PREVIOUS_DIST`. Open Skills, confirm the outgoing chunk loads, then reload and confirm the new chunk and saved name. Repeat in reverse for rollback. Both directions passed with separate production builds. The pre-host rollback revision is `a908656`. Switching back to that revision requires restoring the prior hosting arrangement.

## Phase 8 production hardening

The baseline and rollback point is `794b0be`. The fixes at `9353c40` keep the existing browser storage keys and save format. A clean Windows install from the committed build inputs passed `npm ci` and `npm run verify` with Node 24.13.0. All 560 tests in 83 files passed. Initial JavaScript increased by 356 gzip bytes to 246,901, within the 252,885-byte cap. The eight secondary screens stayed deferred and the projection comparison passed.

Both Node browser scripts completed all 16 cases each in Chrome 159. At 3 Mbps with 25 unlinked characters, cold largest contentful paint took 1,552 ms, warm paint 368 ms and first successful cold skill search 1,726 ms. Rules became ready in 850 ms including 541 ms of catalog wait. These are single-run smoke checks. The earlier 20-run review measured the Phase 7 baseline.

The browser review reproduced failed creation writes using a synthetic roster. After storage recovered, an edit involving two unsaved allies persisted all three characters in one write. Recovery also worked after a further failure and a retry from an ally. Reload and removal succeeded. Six damaged sample and roster cases retained their original bytes and allowed skill searches. The separate read-only API check preserved the equipment file hash.

Design matched 18 sheet screenshots at desktop and phone widths. Unsupported origins displayed guidance and a keyboard-accessible link to the manual. Chrome verified note and inventory persistence on loopback and an intercepted HTTPS origin. The GitHub Actions job and the actual player-facing TLS endpoint still require verification in their deployment environments. Follow the [HTTPS and save transfer instructions](../README.md#https-and-existing-saves) before switching traffic.

## Local HTTPS deployment

The combined server at `e8e1a02` served the Phase 8 build over TLS 1.3 on `127.0.0.1:8443`. Follow the [local HTTPS setup](../README.md#local-https-on-one-node-process) and keep that server running. From a second PowerShell terminal, the following probe checks the address and certificate using only the public certificate from the local generator. It makes no changes to Windows trust.

```powershell
node -e "const ca = require('node:fs').readFileSync(process.env.LOCALAPPDATA + '/D20ModernFallout/tls/localhost.crt'); require('node:https').get('https://127.0.0.1:8443/api/health', { ca }, r => { console.log(r.statusCode, r.socket.authorized, r.socket.getProtocol()); r.pipe(process.stdout) })"
```

Expect HTTP 200, an authorized connection and a JSON health response with status `ok`. The deployed process had one loopback listener. All 296 built files matched after gzip decoding and returned 304 on revalidation. All 42 non-GET probes returned 405 with `Allow: GET`. The catalog file hash was unchanged. The full verification command passed 561 tests.

Default Chrome rejected the untrusted self-signed certificate. QA used a fresh profile with an exception limited to the generated public key, alongside strict Node certificate and address verification. Character creation, notes and inventory survived reload. Both catalogs and the manual worked. Design matched 24 desktop and mobile screenshots without failed requests or mixed content. This check covers a local deployment only. Browser trust and a remote player-facing deployment are separate checks.
