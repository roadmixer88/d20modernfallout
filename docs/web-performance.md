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

The script serves the existing `dist/` on loopback using Vite preview. It uses headless Chrome with a fresh isolated context per pair. A cold navigation is followed by a normal reload with the same synthetic storage restored and browser cache retained. No player profile, persistent browser directory or running API is used.

Each run emits 24 JSON lines. Both 10 Mbps with 80 ms latency and 3 Mbps with 150 ms latency use 2 Mbps upload, 4× CPU slowdown and a 1366 × 768 viewport.

- Size 0 opens the sample sheet. Sizes 1 and 25 restore synthetic copies with inventory, notebook entries and a condition.
- Three additional size 25 cases equip one linked item. Preview serves the local campaign equipment list plus the fixture immediately, after a one-second delay, or returns HTTP 503. This response is uncached. A missing `catalog` field indicates a sheet with no catalog dependency.

## Reading the report

- Times use milliseconds since navigation. `mountMs` marks the Overview search input insertion. `fcpMs` and `lcpMs` are the browser's first contentful paint and latest observed largest contentful paint. After the first LCP entry the driver fills “survival”. `searchMs` marks the single-result status appearing in the DOM, including automation overhead. It is independent of catalog readiness.
- `catalogOutcomeMs` marks the linked item appearing in Quick Rolls or the retry action appearing on failure. `longTasks` and `longTaskMs` count and sum observed main-thread tasks of at least 50 ms through search and the catalog outcome, before the edit.
- `requests` and `catalogRequests` count Playwright request events including cache revalidations. `encodedBytes` and `transferBytes` sum Chrome navigation and resource timing entries for encoded bodies and estimated transfers including headers. Timing entries can include the browser favicon and omit unfinished responses. Use transfer size for warm comparisons.
- `savedBytes` sums the UTF-8 payloads passed to successful local storage writes during one name edit through Character details. It measures serialization volume, not browser quota or the net change in stored size.

## Startup budget and first screen opens

Run the startup check against source with the project dependencies. It builds in memory without modifying `dist/`. It follows the production entry, module preloads and static imports, counting each JavaScript file once. It fails above 300,000 combined gzip bytes or if any of the eight deferred screen modules appears in that graph.

```powershell
node scripts/check-web-startup.js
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
