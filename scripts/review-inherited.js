// Additional individual decisions after the original 560. Keep the two cohorts
// separate so growth in coverage cannot obscure changes to the initial review.
const group = (anchor, count) => Array.from({ length: count }, (_, i) => anchor + '/' + (i + 1))
const explosives = 'weapons#table-3-14-progress-level-7-explosives-and-splash-weapons/'
const injury = 'health#injury-recovery-and-persistent-character-effects/'
const checks = [
  [['health#disabled-at-0-hit-points/1'], 'Identify strenuous actions and finish a pending attack once (Core pp. 142–143).',
    'injury-recovery', 'mutation-attacks', '490a-H5 reload-disabled CORE-63'],
  [['health#dying-and-dead/1'], 'Advance checks manually. Remain Conscious does not waive stabilization (Core pp. 26, 142–143).',
    'injury-recovery', 'injury-recovery', 'CORE-60 CORE-63 unable-to-act fatal-stabilization death'],
  [[injury + 1], 'Check damage, HP pools and recovery separately. Confirm in-game timing (Core pp. 142–143).',
    'injury-recovery', 'injury-recovery', '490a-H5 CORE-60 CORE-63 damage-pools healing'],
  [[injury + 2], 'Check natural healing eligibility and capped doses. Calculate rest HP manually and track care limits (CORE-22).',
    'injury-recovery', 'injury-recovery', 'CORE-60 healing'],
  [[injury + 3], 'Exposure examples and damage tracking only. Confirm overlaps, incubation and progression separately (Future pp. 81–82).',
    'damage', 'views/damage', 'debris-exposure exposure soaker FALLOUT-46 damage-pools'],
  [[injury + 4], 'Track individual doses, withdrawal and recovery. Confirm elapsed days and treatment (DRUGS-02).',
    'chem-effects', 'pages/character-sheet-consumables', 'daily-recovery withdrawal-relief FALLOUT-45 psycho'],
  [[injury + 5], 'Specific drain conversion and dose effects only. Track disease, poison and save schedules separately.',
    'feat-actions', 'pages/situational-abilities', 'ultra-drain psycho'],
  [[injury + 6], 'Rad-X stacking and withdrawal suppression are tested examples. Confirm elapsed time and other overlaps separately.',
    'chem-effects', 'pages/character-sheet-consumables', 'rad-x-doses withdrawal-relief FALLOUT-45'],
  [group('characters#table-1-9-aging-effects', 7), 'Preview cumulative Human adjustments only. Track manually (Core p. 36, FUTURE-88).',
    'physical-details', 'review-core', 'age-preview manual-aging'],
  [group('characters#table-1-11-height-and-weight', 3), 'Calculate dimensions from the listed bases. Players may choose averages or record other plausible values (Core p. 37).',
    'physical-details', 'review-core', 'human-build'],
  [['classes#table-1-16-the-tracer/12'], 'Tracer 1 awards Urban Tracking. GM controls trail progress (Future pp. 16, 34).',
    'urban-tracking', 'urban-tracking', 'urban-tracking'],
  ...['cloud-rounds', 'gravitic-burst', 'stun-targets'].map((scenario, i) => [[explosives + (i + 1)],
    'Issue a named prototype after GM approval. Confirm landing, targets and saves (Future pp. 73–74).',
    'future-grenades', 'future-grenades', scenario + ' throw-range throw-action']),
]

export const additionalEvidence = Object.fromEntries(checks.flatMap(([ids, , , , scenarios]) =>
  ids.map(id => [id, scenarios])))
export default [
  ...checks.map(([ids, reason, module, test]) => [ids, 'partial', reason,
    'packages/rules/' + module + '.js', 'apps/web/src/' + test + '.test.jsx']),
  [[injury + 7], 'reference only', 'Navigation to injury, radiation and chem procedures.', '', ''],
  [[explosives + 4], 'reference only', 'Footnote points to the separate stun description (Future p. 73).', '', ''],
]
