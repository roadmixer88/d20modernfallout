// Explicit passage ordinals for the previously unrouted Classes sections.
// The selection policy is docs/fallout-ruleset.md, Advanced and prestige classes.
const ids = (...sections) => sections.flatMap(section => {
  const [anchor, count = 1, first = 1] = typeof section === 'string' ? [section] : section
  return Array.from({ length: count }, (_, i) => 'classes#' + anchor + '/' + (first + i))
})
const reference = (reason, ...sections) => [ids(...sections), 'reference only', reason, '', '']
const directed = (status, reason, ...sections) => [ids(...sections), status, reason, '', '']
const partial = (sections, reason, module, suite = 'review-classes.test.js') =>
  [ids(...sections), 'partial', reason, 'packages/rules/' + module + '.js', 'apps/web/src/' + suite]
const sourceClass = (title, book, ...sections) =>
  reference(book + '. ' + title + ' is outside the selectable 2277 class list. Keep its entry, progression and features in the source setting.', ...sections)

export default [
  partial(['classes-talents-and-prestige-paths', 'prestige-classes'], 'Check eligibility before applying new class benefits. Core pp. 40–42 and Fallout prestige classes.', 'class-entry', 'class-entry.test.js'),
  partial([['action-points-by-class', 3], ['action-points-by-class', 1, 5], 'ambassador-through-explorer', 'field-officer-through-xenophile'],
    'Compare action point awards at total levels 3 and 4 across all selectable classes, including Swindler. Core pp. 20–35 and Future pp. 17–36.', 'advancement'),
  reference('Future pp. 37–58. The six Chapter 2 campaign paths are outside 2277 advancement.', ['action-points-by-class', 1, 4]),
  partial([['hunter-trap-lookup', 7]], 'Fallout p. 41, FALLOUT-33. Skills tracks trap states and rolls damage per confirmed target. Confirm setup, triggers, targets and external checks at the table.', 'hunter-traps', 'hunter-traps.test.jsx'),
  sourceClass('Bughunter', 'Future pp. 39–40', ['bughunter',9], ['table-2-1-bughunter',10]),
  sourceClass('Purifier', 'Future pp. 44–46', ['purifier',10], 'the-tohar-shelahl', ['table-2-3-purifier',10]),
  reference('Future ch. 2, pp. 37–58. Genetech frank packages and Moreau options are outside the four playable species.',
    'genetech-pc-packages','brute','deadeye','egg','honeytrap','praetorian','stalker'),
  sourceClass('Concord Administrator', 'Future pp. 51–52', ['concord-administrator',9], 'tri-staff-weapon-statistics','tri-staff',['table-2-4-concord-administrator',10]),
  sourceClass('Star Law Officer', 'Future pp. 53–56', ['star-law-officer',6], ['table-2-5-star-law-officer',10]),
  sourceClass('Nuclear Nomad', 'Future pp. 57–58', ['nuclear-nomad',8], ['table-2-6-nuclear-nomad',10]),
  reference('Future pp. 17–58. These symbols identify feat sources. Eligibility still follows the campaign feat lists.',
    'feat-notes-and-source-wording', ['ambassador-through-explorer',1,3], ['field-officer-through-xenophile',1,2]),
  reference('Future p. 19. Dogfighter depends on starship combat and is excluded from campaign advancement.', ['ambassador-through-explorer',1,2]),
  sourceClass('Mecha Jockey', 'Future pp. 153–174', 'mecha-jockey', ['table-9-7--the-mecha-jockey',10],
    'mecha-jockey-weapon-proficiency','luv-my-mecha','mecha-jockey-bonus-feats','mecha-feint','evasive-action'),
  reference('Apocalypse pp. 56–63. These setting-specific availability notes supplement the 2277 list of twelve Core advanced classes.', 'core-class-availability'),

  partial([['explorer-advanced-class',2]], 'Past pp. 35–36. Check entry with and without Guide using Spot 4 and Survival 6. Skill selection is exercised at level 7.', 'class-entry'),
  partial(['explorer-track','explorer-endurance','explorer-bonus-language'], 'Past pp. 35–36. Award feats and record spoken and written language choices.', 'advanced-features','advanced-features.test.js'),
  partial(['explorer-trailblazing'], 'Past p. 35, PAST-01. Skills applies Survival to travel time. Confirm terrain, party and ordinary travel hours, then track elapsed time and supplies separately.', 'trailblazing', 'explorer-workflows.test.jsx'),
  partial(['explorer-sweep'], 'Past pp. 35–36, PAST-01. Activate the +4 circumstance Spot bonus at encounter start, granted at class level 1.', 'supplement-activations','supplement-activations.test.js'),
  partial(['explorer-bonus-feat'], 'Past pp. 35–36. Check both bonus levels and the Expedition Explorer feat list, including conventional Aircraft Operation.', 'level-awards'),
  partial(['explorer-uncanny-dodge'], 'Past pp. 35–36. Grant or upgrade Uncanny Dodge without Evasion and test Defense when immobilized, surprised or flanked.', 'defense'),
  partial(['explorer-skill-mastery'], 'Past pp. 35–36. Check selection count, distinct class skills and taking 10 under stress after reload.', 'advanced-features'),
  partial(['explorer-sidekick'], 'Past pp. 35–36, PAST-02. Grant Sidekick at ten. Check leader score, level cap and replacement timing. The GM runs the follower.', 'sidekick','explorer-workflows.test.jsx'),

  directed('GM','Past pp. 37–60. Check approval for historical class imports, ship borrowing and era restrictions.', 'age-of-adventure','by-hook-or-by-crook'),
  reference('Past pp. 37–60. Historical class exclusions apply only to Age of Adventure.', 'age-of-adventure-campaign-class-profile'),
  sourceClass('Musketeer','Past pp. 37–60',['musketeer',3],['table-3-1--musketeer',5],
    'insightful-strike','acrobatic-charge','uncanny-dodge','acrobatic-skill-mastery','flurry-of-steel'),
  directed('GM','Past pp. 61–76. Check setting permissions before using supernatural classes.', 'shadow-stalkers'),
  reference('Past pp. 61–76. Historical class exclusions apply only to Shadow Stalkers.', 'shadow-stalkers-campaign-class-profile'),
  sourceClass('Frontier Marshal','Past pp. 61–76',['frontier-marshal',3],['table-4-1--frontier-marshal',5],
    'sharp-shooting','unflappable-calm','past-player-shadow-options-bonus-feat','favored-enemy','greater-weapon-focus',['improved-sharp-shooting',2]),
  sourceClass('Mesmerist','Past pp. 61–76',['mesmerist',3],['table-4-2--mesmerist',10],
    'psionic-skills','psionic-powers',['past-player-shadow-options-bonus-feat-1',2],['mesmerist--power-points-and-powers-discovered',10]),
  sourceClass('Spiritualist','Past pp. 61–76',['spiritualist',3],['table-4-3--spiritualist',10],'death-ward',
    'past-player-shadow-options-divine-skills','spiritual-research-scrolls','bonus-feat-2','turn-or-rebuke-undead',
    'séance','spiritual-research-items',['spirit-projection',2],['spiritualist--scrolls-by-level',9]),
  reference('Past pp. 77–97. Pulp Heroes changes the available class and FX lists only in that setting.', 'pulp-heroes-and-new-fx','pulp-heroes-character-options'),
  sourceClass('Flying Ace','Past pp. 77–97',['flying-ace',3],['table-5-3--flying-ace-progression',5],
    ...['aircraft-dodge','fearless','improved-autofire','bonus-feats','jump-free','agile-piloting','action-boost','adrenaline-rush'].map(s => 'flying-ace--' + s)),
  sourceClass('Gangster','Past pp. 77–97',['gangster',3],['table-5-4--gangster-progression',10],
    ...['sneak-attack','infamy','underworld-contact','opportunist','bonus-feat','crippling-strike'].map(s => 'gangster--' + s)),
  sourceClass('Pulp Scientist','Past pp. 77–97',['scientist',3],['table-5-5--scientist-progression',10],
    ...['discoveries-and-inventions','scientific-improvisation','class-feature-selection','major-breakthrough','extreme-machine',
      'smart-defense','smart-survival','smart-weapon','bonus-invention-feat'].map(s => 'scientist--' + s),
    'miniature-invention','simplified-invention','improved-invention','extend-invention'),
  directed('GM','Past pp. 77–97. The GM determines whether the optional location reward exists and who receives it.', 'optional-location-effect--fountain-of-youth'),
]
