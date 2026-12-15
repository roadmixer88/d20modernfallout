# Web app quality review and refactor sequence

Reviewed revision `7da7f23` on 2026-12-14. The Senior Engineer reviewed the existing client. Treat these as baseline findings, not regressions attributable to that commit. No API implementation review or changes are included.

**Recommendation.** Protect browser saves first. Then separate the screens from Overview and measure the gain before restructuring rules data. The sample already paints within two seconds under both test profiles. The largest unmeasured risk is how the app behaves with real-sized rosters, catalogs and repeated interactions.

## What the scans found

The review covered the client entry, eight sheet sections, creation flow, components, browser persistence, catalog consumers, styles, generated manual and production build. The inventory includes 69 production JS/JSX files, 15 stylesheets and 77 test files under `apps/web/src`. Shared package imports were traced to explain client costs. The review did not validate game mechanics or exercise every player flow.

| Priority | Evidence (paths relative to apps/web/src) | Consequence |
| --- | --- | --- |
| High | `character-storage.js:69–80,180–192` treats parse/read failure as an empty roster and filters out invalid entries. With in-memory storage, saving a created character over malformed JSON reported success and replaced the original. A mixed roster lost the invalid member. | A subsequent save can destroy recoverable data. Removal already has stronger checks at lines 83–105. |
| High | `pages/character-sheet.jsx:12–40` imports all sections and creation. `views/overview.jsx:5,11,18` reaches full Skills, Combat and trait modules. `equipment.js:3` leads to starting equipment data. | Both JS chunks load for a new sample. All 19 converted JSON inputs plus the core pilot remain reachable even after simulating lazy screens. |
| High | `pages/character-sheet.jsx:42–77,127–151,390–461` coordinates active character, roster, catalog refresh, turns, drafts, persistence and a single large prop list. Initializers call both storage readers, restoring the active record twice. | Editing one feature requires understanding unrelated state and save paths. Active and roster copies can diverge. |
| Medium | `catalog.js:22–26`, `pages/character-sheet.jsx:57–60,454`, `views/combat.jsx:310,334`. Opening Combat from the sample in React/jsdom displayed “Loading inventory equipment…” with zero loader calls. | A disabled request appears to be permanently in progress. |
| Medium | `catalog.js:21–49`, `views/rules-compendium.jsx:148` and `views/progression.jsx:67` give separate mounts their own loading state. `views/catalog-browser.jsx:35–49,96` memoizes the index but repeats filtering, ranking and option generation. | Returning to Rules or requesting advanced classes can repeat requests and processing. Measure network transfers separately from parsing and rendering. |
| Medium | `pages/character-sheet.jsx:57–77` derives equipment and consumables each render and refreshes stored gear in a layout effect. `views/skills.jsx:78–84,112–117` computes totals before selecting shortcuts. `pages/character-creation.jsx:45–56` derives context during edits. | Candidates for interaction profiling. Source inspection alone cannot establish visible lag. |
| Lower | `styles.css:13–24,110,127–165` mixes global control styles and responsive rules. `public/compendium/manual.js:62–102` parses an embedded search index on lookup pages. | Changing chunk order can change CSS precedence. Manual search has a separate performance profile. |

## Measured baseline

`npm run build` succeeded with Vite 7.3.8 on Node 24.13.0. `npm test -- --maxWorkers=4` passed 474 tests in 77 files in 53.75 seconds. The build warned about both JavaScript chunks exceeding 500 kB minified.

| Initial asset | Minified bytes | Gzip bytes |
| --- | ---: | ---: |
| Entry JS | 715,780 | 229,584 |
| Rules JS, statically imported and preloaded | 867,314 | 124,753 |
| Total JS | 1,583,094 | 354,337 |
| CSS | 42,838 | 8,187 |

An in-memory Vite build replacing the seven secondary view imports and creation with dynamic imports reduced initial JS to **284,434 gzip bytes** (−19.7%). Removing the manual chunk rule too yielded 285,618 bytes. These are build experiments only. They exclude delayed CSS, runtime loading states and first-open latency. Keep the current chunk rule until the data dependencies change.

The separate manual contains 136 HTML pages totaling 5,767,387 bytes, 143 SVGs, one JS and one CSS file. No manual pages were requested on the sample sheet. Measure the index and large chapters individually.

| Chrome 159 sample Overview, five runs per row | Search input mounted, median | First contentful paint, median | Paint range |
| --- | ---: | ---: | ---: |
| Cold, 10 Mbps and 80 ms latency | 841 ms | 1,044 ms | 960–1,120 ms |
| Cold, 3 Mbps and 150 ms latency | 1,655 ms | 1,840 ms | 1,824–1,968 ms |
| Normal reload, 3 Mbps and 150 ms latency | 504 ms | 548 ms | 524–556 ms |

Method — serve `dist/` with Vite preview on loopback. Use headless Chrome, 1366 × 768, 4× CPU slowdown, 2 Mbps upload, and a fresh browser context for each cold run. Reload in that same context for the warm measurement. Observe the first insertion of `#preview-query` via a document-start MutationObserver and read the browser's first-contentful-paint entry. No saved roster or live API was needed for this sample. Mount time does not establish interactivity. These timings do not predict production hosting, mobile hardware or a populated campaign.

## Sequential development plan

Each numbered item is independently reviewable. The developer takes one at a time. The Senior Engineer checks the diff, dependency graph and before/after evidence. QA reruns the affected scenarios at the normal entry point. Keep each step reversible without converting existing saves. Run the full suite and production build before merging. If a performance experiment shows no useful gain, retain its measurements and skip its added complexity.

### 1. Protect saves and establish repeatable measurements

Use the [browser performance check](web-performance.md) to capture the Phase 1 measurements and repeat them after each refactor.

- Add failing in-memory storage tests for corrupt JSON, invalid members, duplicate IDs, throwing reads, quota failure and an absent key. Distinguish an absent key from an unsafe read. Preserve the original bytes on unsafe writes, keep the session usable and display the warning through each save path. Test create, switch, ally updates, refresh and removal.
- In a separate fix, represent a disabled catalog request as idle. Verify sample → Combat has no loading notice and no request. Cover linked gear, pending, failure, retry and successful refresh.
- Capture the profiles above in a repeatable browser check. Add synthetic one- and 25-character rosters with gear, notes and conditions, plus linked gear and slow, failed and successful catalog responses. Never use real player storage. Record request counts, encoded bytes, long tasks, largest contentful paint, time to first successful skill search, and saved bytes per edit.
- Exit when unsafe input survives save attempts byte-for-byte, valid old saves round-trip, and the report distinguishes cold, warm and catalog-dependent runs.

### 2. Separate secondary screens from startup

- Extract QuickSkills and QuickAttacks and the Combat targets imported by `views/condition-targets.js:2` with their shared helpers so Overview can load independently. Start with Creation and Rules, then split Campaign, Gear, Equipment catalog, Progression, Skills and Combat as measurements justify. Keep Overview eager.
- Provide a local loading state, retry for a failed chunk, and focus restoration after the destination mounts. The current layout effect at `pages/character-sheet.jsx:79–90` may run before a deferred target exists. Test rapid switching, keyboard navigation, creation cancellation, draft retention and Overview shortcuts.
- Exit when the initial graph excludes deferred screen code, initial JS is at most **300,000 gzip bytes**, and slow first opens have visible feedback. Compare first-open timings against step 1. Merge tiny chunks back if extra round trips hurt.

### 3. Reduce the eager rules data only where justified

- Trace the remaining imports from Overview, storage restoration, activations and equipment. Start with the large Fallout traits/classes and Past equipment sources. List the exact fields required to render and roll correctly before any fetch.
- Trial a generated compact projection in `packages/compendium` from the same reviewed records. Keep calculations in `packages/rules`. Compare IDs, defaults, modifiers and restored results against full inputs. Defer detail text and creation-only options only after parity is proven. Keep offline sample behavior.
- Exit with a build graph and parity tests. Adopt the projection only with measurable savings, provisionally **at least 10%** of step 2 initial JS or a material improvement in ready time. Avoid a second hand-maintained rules dataset.

### 4. Simplify state ownership

- Load one validated roster snapshot and select the active character by ID, preserving the separate sample fallback. Keep fresh conflict checks at write time. Extract roster and persistence first, then turn/roll history, inventory refresh and notebook drafts in separate changes. Keep state updates pure and storage writes explicit.
- Replace the universal view prop list with feature-specific adapters. Keep view-only state local. Verify one initial roster read, one restore per member and no write on a plain mount without a catalog change.
- Exit when switching, deletion, cross-character effects, failed saves, draft isolation, creation and reload pass with old storage keys. Compare the large-roster timings and check that no stale write undoes a newer edit.

### 5. Profile interaction and catalog work

- Record React commits and browser traces for typing a skill, changing a creation choice, previewing a level, rolling with 500 history entries, opening a gear dialog, searching a catalog and navigating away and back. Include an empty result and a failed request. Compare retained DOM and memory after repeated switches.
- Start with the largest measured cost. Candidates include selecting favorite shortcuts before calculating all totals where ranking permits, rendering history on expansion (`components/rolls.jsx:111–119`), and reusing derived equipment, creation context and catalog filter options while inputs are stable. Preserve ranking, roll access and recomputation after edits.
- If repeated Rules and Progression loads are material, share validated in-flight reads and a bounded session cache. Retain explicit refresh, retry, cancellation and stale-response protection. Test that a cancelled consumer cannot cancel another's data. Avoid persistent catalog copies.
- Exit with before/after timings, request counts and unchanged results. Run `npm test -- src/read-only-api.test.js` for catalog behavior changes and verify rejected methods leave the catalog unchanged.

### 6. Isolate styles and check the manual

- Keep typography, tokens, focus and common dialog behavior global. Move creation and catalog selectors out of `styles.css` with their owners one feature at a time. Compare screenshots and keyboard focus before and after loading chunks in different orders, around the 34rem and 54rem breakpoints and on a short landscape screen.
- Open `/compendium/`, `approved.html` and `approved-prestige.html` directly with the API unavailable. Check search, scope switch, anchors, back navigation, artwork and narrow layout. Profile index parsing and typing before changing search. Edit generator sources or authored static files only.
- Exit with a successful manual rebuild, field-manual tests and browser checks, no missing links or clipped controls, and no sheet requests for manual content before navigation.

### 7. Validate a single Node deployment separately

The client is already built for root hosting. `equipment-catalog.js:4` and `rules-catalog.js:4` use same-origin `/api/compendium/equipment` and `/api/compendium/rules`. The README documents `/api/health`. Vite's development proxy and manual middleware in `vite.config.js` do not deploy with the static output. **No client route migration is indicated.** Confirm the production host contract in a separate server task before changing any endpoint.

| Probe | Expected result on one origin |
| --- | --- |
| Any non-GET method | Reject before routing with 405 and Allow GET. Verify no catalog mutation. |
| GET `/api/*` | Preserve JSON routes and API error behavior. Unknown API paths never return the sheet. |
| GET `/` and `/assets/*` | Serve built index and hashed assets from `dist/` with correct content types and compression. Revalidate HTML and cache hashed files immutably. |
| GET `/compendium`, `/compendium/` and nested files | Preserve query on slash redirect, serve the manual index and honor deep links. Revalidate unversioned manual files. |
| Missing assets or unknown paths | Return 404. Section selection currently uses React state, so a catch-all sheet fallback is unnecessary. |

Keep the existing browser-visible scheme, host and port where saves already exist. A path change on the same origin preserves storage access. A new origin needs a separately tested transfer plan before cutover. Deploy the built files together, retain the previous release for rollback and test an already-open tab requesting an older lazy chunk. Recheck timings against the actual Node deployment, including compression and cache headers.

### 8. Harden production saves and deployment

The review of phases 1–7 at `794b0be` identified four follow-ups. The [deployment guide](../README.md#single-node-deployment) covers browser requirements and the [performance report](web-performance.md#phase-8-production-hardening) records verification.

- Preserve damaged note fields, skill modifiers and rank caps without overwriting the original storage key. Verify the warning, a usable Skills screen and valid older records.
- After a failed creation, allow a group edit to persist never-saved allies in one roster write. Retry from each participant and continue rejecting records removed in another tab.
- Check the secure browser context and UUID support before opening the sheet. Verify the manual remains accessible and test saving on the intended HTTPS origin before rollout.
- Run the production build, startup dependency and byte checks, projection comparison and full suite through the same command locally and in CI.

## Proposed acceptance targets

These are initial engineering targets for discussion, not existing requirements. Use at least 20 runs per profile for release comparisons. Keep deterministic byte checks in CI and compare timing percentiles on consistent hardware.

- On the slower profile, target p75 largest contentful paint within 2.5 seconds, first usable skill search within 3 seconds and warm paint within 1 second. Include both sample and populated rosters. Report linked-catalog readiness separately.
- Target p75 input-to-next-paint within 200 ms on local interactions. For a cold deferred screen, show feedback within 200 ms and aim for usable controls within 1.5 seconds excluding remote catalog wait. Measure that wait separately.
- Track initial JS against the step 2 budget and report CSS, deferred bytes and manual payload separately. Never count moving bytes to an immediate follow-up request as a saving.
- Require regression tests for both reproduced defects, one owner for each state transition, feature-level tests for extracted components, and an explanation for any new startup dependency. Keep tests for browser-only saves and the read-only HTTP boundary green.

For each handoff record the revision, fixture, environment, measurements, test results, remaining risks and rollback point. Stop optimizing a path once it meets the agreed target unless a correctness or maintenance issue remains.
