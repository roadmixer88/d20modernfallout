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
  equipment: 'future-player-progress-levels core-general-equipment core-equipment-descriptions fallout-player-equipment past-player-equipment-travel apocalypse-player-equipment-travel future-player-gear-gadgets future-tech-player-opening future-tech-player-systems',
  weapons: 'core-equipment-part-2 core-equipment-part-3 core-web-equipment future-player-gear-pl5-6 future-player-gear-pl7-8 future-tech-player-fusion-equipment future-tech-player-advanced-gear',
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
  'core-character-resources': { 'Action points': 'advancement', Allegiances: 'campaign', Wealth: 'trade' },
  'core-vital-statistics': { 'Action Point Dice Rolled': 'advancement', 'Wealth Bonus and Financial Condition': 'trade', 'Reputation Check Modifiers': 'campaign' },
  'core-advancement-multiclass': { 'Using Wealth': 'trade', 'Gaining Experience and Levels': 'advancement' },
  'core-player-friends-and-foes': { 'Moreau characters': 'characters', 'Lycanthropy as an Affliction': 'health' },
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
  'future-tech-player-fusion-equipment': { 'Table 1-6: PL 6 Equipment': 'equipment' },
  'future-tech-player-advanced-gear': {
    'Table 1-11 — Progress Level 7 Armor and armor descriptions': 'armor', Autolitter: 'equipment',
    'Progress Level 8 — Energy Age': 'weapons', 'Table 1-15 — Progress Level 8 Armor and tactical assault armor': 'armor',
    'Table 1-16 — Progress Level 8 Equipment': 'equipment', 'Progress Level 9': 'weapons',
    'Table 1-18 — Progress Level 9 Armor and blackhole singularity shield': 'armor', Autoport: 'equipment',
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
