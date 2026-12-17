// Source stems remain stable for citations and bookmarks. Each document has
// one default destination. Named headings switch destination until the next
// boundary. A repeated heading (e.g. Armor in each era) switches each time.
const routes = {
  campaign: 'fallout-ruleset core-introduction-basics apocalypse-player-campaign-foundations apocalypse-player-atomic-sunrise apocalypse-player-plague-world future-player-campaigns',
  characters: 'core-introduction-reviewed core-character-generation fallout-character-creation fallout-character-sheet-reference core-ability-foundations core-vital-statistics core-occupations future-starting-occupations-reviewed core-character-resources future-player-xenobiology future-player-opening apocalypse-player-characters past-player-options',
  advancement: 'core-advancement-multiclass',
  classes: 'core-basic-class-tables core-class-rules-strong rules-pilot core-basic-class-features core-advanced-classes-part-1 core-advanced-classes-part-2 core-advanced-classes-part-3 core-techie core-advanced-classes-part-4 future-player-classes-part-1 future-player-classes-part-2 past-player-age-options past-player-shadow-options past-player-pulp core-player-campaign-options',
  skills: 'core-skill-table core-skills-part-1 core-skills-part-2 core-skills-part-3 core-player-web-enhancement-craft apocalypse-player-ruins-trade',
  feats: 'core-feats-part-1 core-feats-part-2 fallout-player-traits fallout-player-perks-classes d20-future-pdf-page-016',
  trade: 'core-equipment-purchasing',
  equipment: 'future-player-progress-levels core-general-equipment core-equipment-descriptions fallout-player-equipment past-player-equipment-travel apocalypse-player-equipment-travel future-player-gear-gadgets future-tech-player-opening future-tech-player-systems future-tech-player-fusion-equipment',
  weapons: 'core-equipment-part-2 core-equipment-part-3 core-web-equipment future-player-gear-pl5-6 future-player-gear-pl7-8 future-tech-player-advanced-gear',
  armor: 'fallout-armor-vehicle-rules past-armor future-tech-armor',
  combat: 'core-pdf-page-010 core-combat-basics core-combat-actions core-combat-part-3 core-special-attacks-objects core-maneuvers-vehicle-scale fallout-player-combat',
  vehicles: 'core-equipment-capacity-vehicles core-vehicle-combat future-player-vehicles future-tech-player-combat',
  health: 'apocalypse-player-hazards-mutations core-player-hazards core-player-web-enhancement-radiation fallout-bestiary-player-effects drugs fallout-rules-conflicts core-player-friends-and-foes future-player-environments',
  mutations: 'future-player-mutations core-player-fx-powers',
  magic: 'core-player-fx-procedures core-player-fx-class-lists core-player-fx-spells-part-1 core-player-fx-spells-middle core-player-fx-spells-later core-player-web-enhancement-spells core-player-fx-items',
  machines: 'future-player-scientific-engineering future-player-cybernetics future-player-robotics future-tech-player-robotics future-player-mecha future-tech-player-mecha-models future-tech-player-mecha-equipment future-tech-player-mecha-combat',
  space: 'future-player-traveler-science future-player-starship-systems future-player-starship-profiles future-player-starship-combat future-tech-player-starship-design future-tech-player-starship-engines future-tech-player-starship-systems future-tech-player-starships-templates future-tech-player-starship-maneuvers',
}

const eras = { Armor: 'armor', Equipment: 'equipment' }
const boundaries = {
  'fallout-ruleset': {
    'Character creation at a glance': 'characters', 'Advanced and prestige classes': 'classes',
    'Feats, perks, and starting traits': 'feats', 'Mutations and psionic progression': 'mutations',
    'Skills, languages, and training': 'skills', 'Allegiances, Reputation, and faction standing': 'campaign',
    'Experience, level advancement, and multiclassing': 'advancement', 'Age, physical details, and carrying capacity': 'characters',
    'Starting resources, personal purchases, and requisitions': 'trade', 'Downtime training, projects, and retraining': 'skills',
    'Injury, recovery, and persistent character effects': 'health', 'Starting equipment': 'characters',
    'Equipment availability': 'equipment', 'Conventional firearms and ammunition': 'weapons',
    'Armor and protective equipment': 'armor', 'Vehicles and transport': 'vehicles',
    'Medical and survival equipment': 'equipment', 'Melee weapons and powered melee equipment': 'weapons',
    'Prosthetics, implants, and enhancement services': 'machines', 'Wasteland chems and addiction treatment': 'health',
    'Robots, drones, and components': 'machines', 'Equipment modifications and gadget services': 'equipment',
    'Piloted mecha, walking tanks, and support equipment': 'machines', 'Spacecraft and orbital infrastructure': 'space',
    'Fabrication and industrial equipment': 'equipment', 'Encounter procedures': 'combat',
    'Vehicle chases, collisions, and repairs': 'vehicles', 'Travel, scouting, and ruin exploration': 'skills',
    'Social encounters, negotiation, and faction reactions': 'campaign', 'Piloted mecha and walking tank encounters': 'machines',
    'Spacecraft and orbital encounters': 'space', 'Investigation, infiltration, and alarms': 'skills',
    'Withdrawal, pursuit, surrender, and reinforcements': 'combat', 'Poison, disease, and radiation exposure': 'health',
    'Psionic effects and countermeasures': 'mutations', 'Mounted encounters and pack animals': 'vehicles',
    'Field treatment, stabilization, and evacuation': 'health', 'Encounter checks, retries, and time pressure': 'skills',
    'Encounter setup and scene transitions': 'combat', 'Rules precedence and encounter exceptions': 'campaign',
  },
  'core-introduction-reviewed': { 'Playing the game': 'campaign', 'Character creation summary': 'characters' },
  'core-character-resources': { 'Action points': 'advancement', Allegiances: 'campaign', Wealth: 'trade' },
  'core-vital-statistics': { 'Action Point Dice Rolled': 'advancement', 'Wealth Bonus and Financial Condition': 'trade', 'Reputation Check Modifiers': 'campaign' },
  'core-advancement-multiclass': { 'Using Wealth': 'trade', 'Gaining Experience and Levels': 'advancement' },
  'core-player-friends-and-foes': { 'Moreau characters': 'characters', 'Lycanthropy as an Affliction': 'health' },
  'future-player-mecha': { 'Mecha feats': 'feats', 'Mecha Jockey advanced class': 'classes' },
  'future-player-xenobiology': { 'Xenobiological hazards': 'health', 'Heroic alien species': 'characters' },
  'rules-pilot': {
    Academic: 'characters', 'Weapon Focus': 'feats', 'Table 4-9: Armor': 'armor',
    'Strong Hero mechanics and talents': 'classes', 'Armor bonuses and exceptions': 'armor',
  },
  'future-player-opening': {
    'Expanded skills': 'skills', 'Feats from Action Boost to Charismatic Plus': 'feats',
    'Advanced classes': 'classes', 'Adjudication notes': 'feats',
  },
  'apocalypse-player-characters': { Skills: 'skills', Feats: 'feats', 'Advanced classes': 'classes' },
  'past-player-options': {
    'Skill access in low-technology settings': 'skills', 'Historical feat availability and Surgery': 'feats',
    'Explorer advanced class': 'classes',
  },
  'past-player-pulp': { 'Appendix — New FX': 'magic' },
  'fallout-player-perks-classes': { Barter: 'trade', 'Prestige classes': 'classes' },
  'core-web-equipment': {
    'Additional general equipment · Surveillance gear': 'equipment', 'Additional vehicles · Civilian motorcycles': 'vehicles',
  },
  'fallout-player-equipment': {
    'Drugs and addiction': 'health', 'Weapons and ammunition': 'weapons',
    'Table 5-17 · Light Armor': 'armor', 'Table 5-21 · Vehicles': 'vehicles',
  },
  'fallout-armor-vehicle-rules': { Vehicles: 'vehicles' },
  'past-player-equipment-travel': { 'Early firearms': 'weapons', Armor: 'armor', 'Optional sailing ship armament': 'vehicles' },
  'apocalypse-player-equipment-travel': {
    'Table 2-8 — Fuel': 'vehicles', 'Table 2-9 — Medicines': 'health',
    'Table 2-10 — Mechanical and Electrical Parts': 'equipment', 'Table 2-11 — Postapocalyptic Weapons': 'weapons',
    'Table 2-13 — Armor': 'armor', 'Table 2-14 — General Equipment': 'equipment',
    'Table 2-15 — New Vehicles': 'vehicles', 'Making and fixing items': 'skills', 'Modifying vehicles': 'vehicles',
  },
  'core-combat-part-3': { 'Tracking hit points': 'health', 'Moving through occupied squares': 'combat' },
  'core-maneuvers-vehicle-scale': { 'Table 5-12: Vehicle Sizes': 'vehicles' },
  'fallout-player-combat': { Radiation: 'health', 'Suppressing or covering fire': 'combat' },
  'core-equipment-capacity-vehicles': { 'Carrying Capacity': 'equipment', Lifestyle: 'trade', Vehicles: 'vehicles' },
  'apocalypse-player-ruins-trade': { 'Trade units, starting gear and Wealth': 'trade', Reliability: 'equipment' },
  'apocalypse-player-hazards-mutations': { 'More Realistic Mutations': 'mutations', Virulence: 'health' },
  'core-player-hazards': {
    'Circumstance adjustments': 'skills', 'Optional character generation and massive damage setting': 'characters',
    'Changing attitudes and encounter terrain': 'campaign', 'Prices, wealth benchmarks, and rewards': 'trade',
    'Encounter level inputs for hero awards': 'advancement', 'Favors and contacts': 'campaign',
    'Resource access, lighting, and environmental exposure': 'health',
  },
  'apocalypse-player-campaign-foundations': { 'Radiation and total cover': 'health' },
  'apocalypse-player-atomic-sunrise': { Lawbringer: 'classes' },
  'apocalypse-player-plague-world': { Evolutionary: 'classes' },
  'future-player-campaigns': {
    Bughunter: 'classes', 'Dimension X campaign': 'campaign', 'Dimension Ranger': 'classes',
    'From the Dark Heart of Space campaign': 'campaign', Purifier: 'classes', 'Mecha Crusade campaign': 'campaign',
    'Concord Administrator': 'classes', 'Star Law campaign': 'campaign', 'Star Law Officer': 'classes',
    'The Wasteland campaign': 'campaign', 'The Wasteland barter': 'trade', 'Nuclear Nomad': 'classes',
  },
  'core-player-fx-procedures': { 'Psionic manifestation': 'mutations' },
  'core-player-fx-class-lists': { 'Telepath powers by level': 'mutations' },
  'future-player-gear-gadgets': { 'Universal weapon gadgets': 'weapons', 'Universal armor gadgets': 'armor', 'Universal equipment gadgets': 'equipment' },
  'future-player-gear-pl5-6': { ...eras, 'PL 6 — Fusion Age': 'weapons' },
  'future-player-gear-pl7-8': { ...eras, 'Progress Level 8 — Energy Age': 'weapons' },
  'future-tech-player-opening': {
    'Weapon gadgets': 'weapons', 'Armor gadgets': 'armor', 'Equipment gadgets': 'equipment',
    'Table 1-1 · Progress Level 6 Ranged Weapons': 'weapons',
  },
  'future-tech-player-fusion-equipment': { 'Table 1-4: PL 6 Explosives and Splash Weapons': 'weapons', 'Table 1-6: PL 6 Equipment': 'equipment' },
  'future-tech-player-advanced-gear': {
    'Table 1-11 — Progress Level 7 Armor and armor descriptions': 'armor', Autolitter: 'equipment',
    'Progress Level 8 — Energy Age': 'weapons', 'Table 1-15 — Progress Level 8 Armor and tactical assault armor': 'armor',
    'Table 1-16 — Progress Level 8 Equipment': 'equipment', 'Progress Level 9': 'weapons',
    'Table 1-18 — Progress Level 9 Armor and blackhole singularity shield': 'armor', Autoport: 'equipment',
    'Pyrokinetic grenade': 'weapons', Psicomm: 'equipment', 'Table 1-17 — Progress Level 9 Ranged Weapons': 'weapons',
    'Psychoactive armor': 'armor', 'Psychosurgery kit': 'equipment',
    'Equipment packages': 'characters',
  },
  'future-player-environments': { 'Normal Gravity': 'space' },
}

export function topicSections(sources) {
  const pending = new Map(sources.map(source => [source.url.slice(0, -5), source]))
  const sections = []
  for (const [home, names] of Object.entries(routes)) {
    for (const name of names.split(' ')) {
      const source = pending.get(name)
      if (!source) throw new Error('Missing or repeated source: ' + name)
      pending.delete(name)
      const switches = boundaries[name] ?? {}
      const unused = new Set(Object.keys(switches))
      let current
      for (const heading of source.headings) {
        const topic = Object.hasOwn(switches, heading.text) ? switches[heading.text] : undefined
        if (topic) unused.delete(heading.text)
        if (!current || (topic && current.topic !== topic)) {
          if (current) current.end = source.tokens.indexOf(heading.token)
          current = { source, topic: topic ?? home, start: source.tokens.indexOf(heading.token), headings: [] }
          sections.push(current)
        }
        current.headings.push(heading)
      }
      if (unused.size) throw new Error(name + ' missing topic boundary: ' + [...unused].join(', '))
    }
  }
  if (pending.size) throw new Error('Unassigned articles: ' + [...pending.keys()].join(', '))
  return sections
}

// Filenames and IDs retain the old article titles. Readers see the topic
// that remains after the other sections have moved to their own guides.
const sectionTitles = {
  'action-points-allegiances-reputation-and-wealth': 'Personal details and starting resources',
  'strong-hero-academic-weapon-focus-and-armor': 'Strong Hero progression',
  'perks-talents-barter-and-prestige-classes': 'Fallout perks and talent trees',
  'maneuvers-grappling-and-vehicle-scale': 'Overrun, trip, disarm and grapple',
  'injury-movement-and-initiative': 'Running, withdrawing and threatened squares',
  'recovery-and-movement-speed': 'Regaining consciousness and tracking temporary HP',
  'hazards-mutations-and-illness': 'Environmental hazards after the apocalypse',
  'environments': 'Medical technology',
  'ruins-scavenging-and-trade': 'Searching ruins and recovering supplies',
  'weapons-ammunition-and-armor': 'Ranged, explosive, melee and improvised weapons',
  'additional-equipment-and-vehicles': 'Additional weapon profiles',
  'armor-and-vehicle-rules': 'Fitting and modifying Fallout armor',
  'using-spells-and-psionic-powers': 'Preparing and casting spells',
  'spell-and-power-class-lists': 'Spell lists by class',
  'appendix--new-fx': 'Shaman spells and other historical magic',
  'pulp-heroes-and-new-fx': 'Pulp heroes',
  'progress-levels-79-and-equipment-packages': 'Advanced weapons at PL 7–9',
  'gadget-effects-and-fusion-age-weapons': 'Thermal targeting and manifestation time',
  'feats-from-tough-plus-to-zero-g-training': 'Choosing a specialist feat',
  'adjudication-notes': 'Matching Future prerequisites to Core skills',
  'skills-and-feats': 'Occupations in a Future campaign',
  'historical-technology-occupations-and-explorer': 'Historical technology and occupations',
}

// Place related reference material directly after its procedure. Work with
// complete sections after assigning IDs so the reading order never changes URLs.
const readingOrder = {
  campaign: [
    'playing-in-2277 how-to-play-and-make-checks playing-the-game',
    'allegiances-reputation-and-faction-standing allegiances reputation reputation-check-modifiers',
    'social-encounters-negotiation-and-faction-reactions changing-attitudes-and-encounter-terrain favors-and-contacts',
  ],
  characters: [
    'character-options character-creation-and-playable-species',
    'starting-occupations skills-and-feats future-starting-occupations-reviewed-starting-occupations academic',
    'starting-equipment equipment-packages',
  ],
  advancement: ['gain-and-spend-action-points talents-and-action-point-features'],
  classes: [
    'advanced-and-prestige-classes basic-class-progression class-rules-and-the-strong-hero strong-hero-academic-weapon-focus-and-armor strong-hero-mechanics-and-talents basic-class-features-and-talents soldier-martial-artist-gunslinger-and-infiltrator daredevil-bodyguard-and-field-scientist field-medic-and-investigator core-techie-techie personality-and-negotiator prestige-classes questions-for-adjudication',
    'nuclear-nomad ambassador-through-explorer field-officer-through-xenophile mecha-jockey-advanced-class',
  ],
  skills: [
    'encounter-checks-retries-and-time-pressure circumstance-adjustments',
    'travel-scouting-and-ruin-exploration ruins-scavenging-and-trade',
  ],
  feats: [
    'feats-perks-and-starting-traits choosing-feats-and-checking-prerequisites feats-from-deceptive-through-windfall weapon-focus traits perks-talents-barter-and-prestige-classes',
    'feats-from-tough-plus-to-zero-g-training feats-from-tough-plus-through-zero-g-training',
  ],
  combat: [
    'encounter-procedures encounter-setup-and-scene-transitions readied-actions-interruptions-and-defensive-turns allied-support-orders-and-communication visibility-special-senses-and-detection barriers-destructible-objects-and-equipment-objectives withdrawal-pursuit-surrender-and-reinforcements',
  ],
  health: [
    'radiation-sickness environments',
    'poison-and-disease poison-disease-and-radiation-exposure disease-ability-loss-acid-and-electricity superviruses-in-play brain-blast ebola-game-profile the-rot miry-virus smallpox-game-profile super-flu secondary-infections',
    'chem-effects-by-dose wasteland-chems-and-addiction-treatment drugs-in-the-wasteland',
    'field-treatment-and-healing injury-and-death tracking-hit-points character-conditions recovery-and-movement-speed injury-recovery-and-persistent-character-effects field-treatment-stabilization-and-evacuation table-2-9--medicines medicine-benefit',
  ],
  machines: [
    'genetics-and-nanotechnology scientific-engineering',
    'fit-an-implant prosthetics-implants-and-enhancement-services cybernetics',
    'operate-or-repair-a-robot robots-drones-and-components robotics robot-heroes-and-equipment',
  ],
  magic: [
    'spell-effects-at-the-table using-spells-and-psionic-powers spell-and-power-class-lists',
    'additional-spells appendix--new-fx resolve-an-item-effect',
  ],
  mutations: [
    'spend-mutation-points mutations-and-psionic-progression mutations more-realistic-mutations',
    'very-thick-hide track-uses-separately-from-power-points manifest-a-power psionic-exceptions-in-2277 psionic-effects-and-countermeasures psionic-manifestation telepath-powers-by-level battle-mind-powers-by-level',
  ],
  trade: [
    'barter-and-trade-units trade-units-starting-gear-and-wealth bartering the-wasteland-barter',
    'wealth-loss-and-recovery wealth-bonus-and-financial-condition wealth using-wealth prices-wealth-benchmarks-and-rewards',
  ],
  armor: ['table-5-20--scratch-built-armor armor-and-vehicle-rules', 'armor historical-armor'],
  equipment: ['general-equipment-descriptions additional-general-equipment--surveillance-gear additional-general-equipment--professional-equipment additional-general-equipment--weapon-accessory'],
  vehicles: ['table-5-22--vehicle-weapons carrying-capacity-lifestyle-services-and-vehicles core-equipment-capacity-vehicles-vehicles future-player-vehicles-vehicles table-2-15--new-vehicles table-2-16--vehicles-and-fuel table-2-8--fuel'],
  weapons: ['grenades-traps-and-breaching-equipment concealment-and-ranged-weapons weapons-ammunition-and-armor additional-equipment-and-vehicles'],
  space: [
    'stellar-hazards traveler-science',
    'starship-models-and-class-templates starship-design starship-engines starship-defenses-sensors-and-weapons starships-stations-and-templates',
  ],
}

export function orderGuide(page) {
  const order = readingOrder[page.url.slice(6, -5)]
  if (!order) return
  const sections = new Map()
  let section
  for (const heading of page.headings) {
    if (heading.level <= 2) {
      section = { headings: [], tokens: [] }
      sections.set(heading.id, section)
    }
    section.headings.push(heading)
  }
  for (const token of page.tokens) {
    if (token.type === 'heading_open' && ['h1', 'h2'].includes(token.tag)) section = sections.get(token.attrGet('id'))
    section.tokens.push(token)
  }
  const ids = [...sections.keys()]
  for (const row of order) {
    const [after, ...moved] = row.split(' ')
    for (const id of [after, ...moved]) {
      if (!sections.has(id)) throw new Error(page.file + ' missing section ' + id)
    }
    for (const id of moved) ids.splice(ids.indexOf(id), 1)
    ids.splice(ids.indexOf(after) + 1, 0, ...moved)
  }
  for (const [id, { headings, tokens }] of sections) {
    const heading = headings[0]
    if (heading.origin && Object.hasOwn(sectionTitles, id)) {
      heading.text = sectionTitles[id]
      tokens[1].content = heading.text
      tokens[1].children = [{ type: 'text', content: heading.text }]
    }
    // An article title followed only by its source note has no independent
    // rule. Keep its anchor, citation and any artwork beside the next rule.
    if (heading.origin && tokens.length === 6 && tokens[3].attrGet('class') === 'source') {
      tokens[0].tag = tokens[2].tag = 'span'
      tokens[1].children = []
      headings.shift()
    }
  }
  page.headings = ids.flatMap(id => sections.get(id).headings)
  page.tokens = ids.flatMap(id => sections.get(id).tokens)
}
