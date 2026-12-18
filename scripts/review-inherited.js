// Additional individual decisions after the original 560. Keep the two cohorts
// separate so growth in coverage cannot obscure changes to the initial review.
const group = (anchor, count) => Array.from({ length: count }, (_, i) => anchor + '/' + (i + 1))
const explosives = 'weapons#table-3-14-progress-level-7-explosives-and-splash-weapons/'
const injury = 'health#injury-recovery-and-persistent-character-effects/'
const care = 'health#field-treatment-and-healing/'
const firearms = 'weapons#table-3-11-progress-level-7-ranged-weapons/'
const ranged = 'weapons#table-1-7--progress-level-7-ranged-weapons/'
const melee = 'weapons#table-1-8--progress-level-7-melee-weapons/'
const fire = 'combat#burst-fire-autofire-and-suppression/'
const xp = 'advancement#check-xp-and-level-benefits/'
const checks = [
  [[fire + 1], 'Spend loaded rounds once. Track unknown loads and confirm targets (CORE-65).',
    'firearms', 'fire-modes', 'fire-modes pl7-firearms seeker-shot'],
  [[fire + 2, fire + 3], 'Confirm firing mode, burst setting and affected targets. Resolve individual saves (Core pp. 80–82, 149–150).',
    'firearms', 'fire-modes', 'fire-modes pl7-firearms'],
  [[fire + 4, fire + 5, fire + 6], 'Confirm distance, exemptions and target saves. OICW uses two rounds (Fallout pp. 46–47, FUTURE-35).',
    'firearms', 'fire-modes', 'fire-modes future-suppression'],
  [[fire + 7], 'Check magazine preparation, action costs and weapon exceptions manually (Core pp. 87, 96–98, 136).',
    'pl7-firearms', 'pl7-firearms', 'pl7-firearms reload-disabled future-loads historical-reload'],
  [[xp + 1], 'Confirm the award and complete advancement before another level (Core p. 40).',
    'advancement', 'views/progression', 'xp-cap xp-apply'],
  [group('advancement#check-xp-and-level-benefits', 24).slice(1),
    'Use effective level for XP and actual level for ranks, feats and increases. Confirm choices on advancement (Core pp. 19, 40–42, Fallout p. 6).',
    'advancement', 'views/progression', 'xp-benefits xp-apply'],
  [[care + 1, care + 2, care + 5], 'Confirm kit, checks, elapsed time and patient limits. Apply the preview once (Core pp. 75–76, 143).',
    'field-treatment', 'field-treatment', 'field-treatment CORE-60 CORE-63'],
  [[care + 3, care + 4, care + 6], 'Preview capped ordinary healing. Handle special bonuses, temporary ability damage and recording separately (Core p. 143).',
    'rest-preview', 'rest-preview', 'rest-preview field-treatment'],
  [[firearms + 1, firearms + 2], 'Record named prototypes. Standard attacks only (Future pp. 73–74, FUTURE-102).',
    'attack-options', 'gravity-weapons', 'gravity-prototypes'],
  [[firearms + 3, firearms + 4, firearms + 5, firearms + 7], 'Record the approved issue, reserve and transfers separately. Correct the pistol license under FUTURE-37.',
    'pl7-firearms', 'pl7-firearms', 'pl7-firearms'],
  [[firearms + 6], 'Check Personal Firearms Proficiency independently of access (Future p. 73).',
    'pl7-firearms', 'pl7-firearms', 'gravity-prototypes pl7-firearms'],
  [group('weapons#nanoround-programming-settings', 5), 'Display the programmed damage and roll duration. GM resolves paired values and targets (Future Tech p. 21).',
    'special-ammunition', 'special-ammunition', 'nano-delay'],
  [[ranged + 4, ranged + 5], 'Check magazine and attack estimates. Track actual attacks and expenditure separately (Future Tech pp. 20–21).',
    'special-ammunition', 'special-ammunition', 'needle-fire'],
  [[ranged + 3, ranged + 8], 'Check launcher proficiency, extension, hit and damage. Discard manually (Future Tech p. 20).',
    'tech-weapons', 'tech-weapons', 'antitank'],
  [[melee + 1], 'One gauntlet at a time. Apply bonus only to a qualifying unarmed hit (Future Tech pp. 21–22).',
    'tech-weapons', 'tech-weapons', 'power-cestus'],
  [['health#disabled-at-0-hit-points/1'], 'Identify strenuous actions and finish a pending attack once (Core pp. 142–143).',
    'injury-recovery', 'mutation-attacks', '490a-H5 reload-disabled CORE-63'],
  [['health#dying-and-dead/1'], 'Advance checks manually. Remain Conscious does not waive stabilization (Core pp. 26, 142–143).',
    'injury-recovery', 'injury-recovery', 'CORE-60 CORE-63 unable-to-act fatal-stabilization death'],
  [[injury + 1], 'Check damage, HP pools and recovery separately. Confirm in-game timing (Core pp. 142–143).',
    'injury-recovery', 'injury-recovery', '490a-H5 CORE-60 CORE-63 damage-pools healing'],
  [[injury + 2], 'Check natural healing eligibility and capped doses. Preview ordinary rest and track care limits separately (CORE-22).',
    'injury-recovery', 'injury-recovery', 'CORE-60 healing rest-preview field-treatment'],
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
  [[fire + 8], 'reference only', 'Navigation to firing prerequisites and ammunition rules.', '', ''],
  [[ranged + 7, melee + 2], 'reference only', 'Footnotes refer to separate descriptions (Future Tech pp. 20–21).', '', ''],
  [[injury + 7], 'reference only', 'Navigation to injury, radiation and chem procedures.', '', ''],
  [[explosives + 4], 'reference only', 'Footnote points to the separate stun description (Future p. 73).', '', ''],
]
