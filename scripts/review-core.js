// Passage-level decisions for the previously unclassified campaign, character
// creation and combat texts. Ordinals refer to rendered paragraphs or rows.
const range = (section, start, end) => Array.from({ length: end - start + 1 }, (_, i) => section + '/' + (i + start))
const campaign = (...titles) => titles.map(title => 'campaign#' + title + '/1')
const age = (from, to = from) => range('characters#age-physical-details-and-carrying-capacity', from, to)
const academic = (from, to = from) => range('characters#academic', from, to)
const area = n => ['combat#helping-allies-and-attacking-an-area/' + n]
const entry = (ids, status, reason, code = '', suite = '') => [ids, status, reason, code, suite]
const creation = 'apps/web/src/review-core.test.jsx'

export default [
  entry(campaign('campaigns-factions-and-running-the-game','playing-in-2277'), 'GM', 'Agree on the setting, faction access and campaign precedence before character creation.'),
  entry(campaign('playing-the-game','setup','general-advice'), 'reference only', 'Core pp. 11–15. Group size, preparation, disclosure of dice and house rules are table guidance.'),
  entry(range('campaign#the-first-game-session', 1, 3), 'reference only', 'Core pp. 11–15. Department-7 worked example of Listen, surprise, initiative and actions. Its rolls are illustrations.'),
  entry(range('campaign#fallout-campaign-ruleset', 1, 10), 'reference only', 'Campaign introduction and navigation links. Specific rules are mapped under the linked headings.'),
  entry(['campaign#reputation/1', ...range('campaign#reputation-check-modifiers', 1, 4)], 'partial', 'GM decides recognition eligibility, observer modifier and circumstances (Core pp. 38–39).', 'packages/rules/reputation.js', 'apps/web/src/reputation.test.jsx'),
  entry(['campaign#reputation/2'], 'partial', 'Apply the displayed modifier to this observer and encounter only (Core pp. 38–39).', 'packages/rules/reputation.js', 'apps/web/src/reputation.test.jsx'),
  entry(campaign('campaign-foundations','postapocalypse-eras','survivor-origins-and-communities','ruin-zones'), 'GM', 'Apocalypse campaign setup. The GM selects the era, backgrounds, settlement relationships and local devastation before using the corresponding tables.'),
  entry(campaign('atomic-sunrise-campaign-choices','department-7-membership','plague-world-campaign-choices'), 'reference only', 'Alternate Apocalypse campaigns. Their technology, exceptions and Department-7 membership benefits do not automatically transfer to 2277.'),
  entry(campaign('bughunters-campaign','dimension-x-campaign','from-the-dark-heart-of-space-campaign','detecting-agents-of-the-void','mecha-crusade-campaign','the-wasteland-campaign'), 'reference only', 'Future campaign modules. The Void detection check and setting-specific classes and technologies belong to those settings.'),
  entry(['characters#create-a-character/1'], 'GM', 'Choose party effective level and campaign permissions before spending points.'),
  entry(age(1,2), 'partial', 'Apply displayed Human adjustments manually. Check other species separately (Core p. 36, FUTURE-88).', 'packages/rules/physical-details.js', creation),
  entry(age(3), 'partial', 'Copy optional Human dimensions to Appearance. Keep species size and reach (Core p. 37).', 'packages/rules/physical-details.js', creation),
  entry(age(4), 'partial', 'Core p. 122 and FALLOUT-56. Compare actual weight with fractional thresholds including Small Frame.', 'packages/rules/carrying.js','apps/web/src/load.test.jsx'),
  entry(age(5), 'partial', 'Confirm carrier access and actual capacity. Transfer cargo using Carry status (Core p. 122).', 'packages/rules/carrier-load.js', 'apps/web/src/carrier-load.test.jsx'),
  entry(age(6), 'partial', 'Apply age adjustments separately once. Confirm carrying Strength and starting level (Core pp. 36, 122).', 'packages/rules/physical-details.js', creation),
  entry(age(7), 'reference only', 'Links to age, carrying, species and trait rules.'),
  entry(academic(1), 'reference only', 'Core p. 33. Examples of academic professions.'),
  entry([...academic(2,3), ...academic(5)], 'partial', 'Core p. 33. Require age 23, three eligible skills, competence on overlaps and +3 Wealth.', 'packages/rules/occupation-options.js', creation),
  entry(academic(4), 'partial', 'Core pp. 33–34 and CORE-64. Grant a named language capability per occupation choice. Only purchased ranks qualify for Linguist. Arcane lore remains reference only.', 'packages/rules/languages.js', 'apps/web/src/occupation-languages.test.jsx'),
  entry(['characters#apocalypse-player-characters-character-options/1'], 'reference only', 'Atomic Sunrise and Plague World introduce optional campaign-specific choices.'),
  entry(['combat#attacks-defense-and-firing-modes/1'], 'partial', 'Choose a target, distance and firing mode. Check range, tracked ammunition and suppression cost. Players confirm target outcomes.', 'packages/rules/firearms.js','apps/web/src/fire-modes.test.jsx'),
  entry(['combat#knockout-blow/1'], 'partial', 'Core pp. 108, 142, 148, CORE-26. Combat checks size-adjusted Defense, conversion and automatic critical damage. Confirm eligibility, reach and action cost. Resolve provocation and the target’s save separately.', 'packages/rules/knockout-blow.js', 'apps/web/src/knockout-blow.test.jsx'),
  entry(area(1), 'partial', 'Core pp. 29, 149 and Future p. 14. Combat checks melee aid against Defense 10 and calculates the selected bonus. Confirm position and apply the benefit once against the named opponent on the ally’s next turn.', 'packages/rules/allegiances.js', 'apps/web/src/aid-another.test.jsx'),
  entry(area(2), 'partial', 'Core p. 149 and CORE-65. Apply firing mode and ammunition rules to area attacks. Resolve individual saves and untracked loads at the table.', 'packages/rules/firearms.js','apps/web/src/fire-modes.test.jsx'),
  entry(area(3), 'partial', 'Core pp. 149–150. Combat checks range, rolls against Defense 10 beyond the first increment and locates the landing corner. Supply the printed increment and distance, spend stock once in Gear and resolve the burst and individual saves separately.', 'packages/rules/thrown-explosive.js', 'apps/web/src/thrown-explosive.test.jsx'),
]
