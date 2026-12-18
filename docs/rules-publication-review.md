# Publication readiness through milestone 33

The local build passed the checks below. This review covers the work following commit `92a77fe` on the consolidation branch. No release, merge, production migration or deployment was performed.

## Evidence

| Area | Observed result | Remaining check |
|---|---|---|
| Character integrity | Malformed mutation and drawback lists, fractional resources and invalid temporary scores are protected against silent overwrite. A healthy roster member still loads. Legacy numeric strings, cleared scores and mixed trait formats round-trip. | A blocked save protects the original bytes. Session edits do not repair it. Rehearse recovery from a backup before any origin change. |
| Combat and resources | Simulated play checked suppression, paired attacks, misses, AP and load accounting across hero changes and reload. A 16-round load ended at one after autofire and burst. Buffout reuse left Jet withdrawal intact. | Confirm target effects, action availability, elapsed time and unknown ammunition at the table. |
| Campaign compliance | TU pricing does not activate a replacement economy. Barter, merchant attitudes and opposed Wealth give separate previews. PL 6 care still requires access. | Review stock, starting equipment, faction permissions and individual prototype exceptions before claiming broad campaign coverage. |
| Usability | Headless Edge loaded the built sheet from a local combined server using a fresh profile. At 360 and 1,280 pixels, the hazard controls and expanded Barter panel fit without horizontal page overflow. A buyer winning by five on 400 produced 360 at both widths. | These checks and jsdom workflows simulate players. Test touch, keyboard-only dialogs, screen-reader announcements and real-device storage failures with players. |
| Deployment | Combined host and API-only tests reject writes before dispatch and compare catalog bytes. The startup check found no eager deferred screen. Startup JavaScript was 245,294 gzip bytes against 252,885. | Live TLS, backup restore and rollback on the player origin have not been rehearsed. Preserve scheme, hostname and port. Gear export only covers items. |
| Regression confidence | The full suite checks 1,159 tests in 157 files and 194 named scenarios. The inventory gained 31 tests without removals. Updates report removed names before writing. | Scenario names identify tests by substring. Inspect the assertions before extending a passage claim. Of 12,500 passages, 11,753 still inherit a heading classification. |

## Release follow-up

Keep browser saves local and publish approved catalog files only through deployment. Follow the [combined host and rollback instructions](../README.md#single-node-deployment). Recheck the deployed origin with a test profile and an existing open tab before retiring the previous build. Retain the prior build's hashed assets during the transition.

The Vite size warning remains for the main minified chunk. The startup budget is unchanged. The [backlog](rules-backlog.md) separates manual and GM decisions from tested sheet behavior. The [coverage matrix](rules-coverage.md) is the current scenario index.
