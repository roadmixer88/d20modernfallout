// Reading order is editorial. Source filenames also provide stable page URLs.
function chapter(id, title, names) {
  return { id, title, files: names.trim().split(/\s+/).map(name => name + '.md') }
}

export const chapters = [
  chapter('introduction', 'Getting started', `
    guide-campaign ../fallout-ruleset core-introduction-basics core-pdf-page-010 core-introduction-reviewed
    future-player-opening future-tech-player-opening future-player-progress-levels`),
  chapter('characters', 'Characters', `
    guide-characters guide-advancement core-character-generation fallout-character-creation fallout-character-sheet-reference
    core-ability-foundations core-vital-statistics core-occupations future-starting-occupations-reviewed
    core-character-resources core-advancement-multiclass core-player-friends-and-foes future-player-xenobiology`),
  chapter('classes', 'Classes', `
    guide-classes core-basic-class-tables core-class-rules-strong ../rules-pilot core-basic-class-features
    core-advanced-classes-part-1 core-advanced-classes-part-2 core-advanced-classes-part-3 core-techie
    core-advanced-classes-part-4 future-player-classes-part-1 future-player-classes-part-2
    apocalypse-player-characters past-player-options past-player-age-options past-player-shadow-options past-player-pulp`),
  chapter('skills', 'Skills', `
    guide-skills core-skill-table core-skills-part-1 core-skills-part-2 core-skills-part-3 core-player-web-enhancement-craft`),
  chapter('feats', 'Feats & perks', `
    guide-feats core-feats-part-1 core-feats-part-2 fallout-player-traits fallout-player-perks-classes d20-future-pdf-page-016`),
  chapter('equipment', 'Equipment', `
    guide-trade guide-equipment guide-weapons guide-armor core-equipment-purchasing core-equipment-part-2 core-equipment-part-3 core-equipment-descriptions
    core-general-equipment core-web-equipment fallout-player-equipment fallout-armor-vehicle-rules
    past-armor past-player-equipment-travel future-tech-armor apocalypse-player-equipment-travel`),
  chapter('combat', 'Combat', `
    guide-combat core-combat-basics core-combat-actions core-combat-part-3 core-special-attacks-objects
    fallout-player-combat future-tech-player-combat`),
  chapter('vehicles', 'Vehicles', `
    guide-vehicles core-equipment-capacity-vehicles core-vehicle-combat core-maneuvers-vehicle-scale future-player-vehicles`),
  chapter('survival', 'Wasteland survival', `
    guide-health apocalypse-player-ruins-trade apocalypse-player-hazards-mutations core-player-hazards
    core-player-web-enhancement-radiation fallout-bestiary-player-effects drugs fallout-rules-conflicts`),
  chapter('campaigns', 'Campaigns & factions', `
    apocalypse-player-campaign-foundations apocalypse-player-atomic-sunrise apocalypse-player-plague-world
    future-player-campaigns core-player-campaign-options`),
  chapter('powers', 'Powers & magic', `
    guide-mutations guide-magic core-player-fx-procedures core-player-fx-class-lists core-player-fx-spells-part-1
    core-player-fx-spells-middle core-player-fx-spells-later core-player-fx-powers core-player-fx-items
    core-player-web-enhancement-spells`),
  chapter('technology', 'Future technology', `
    guide-machines future-player-scientific-engineering future-player-gear-pl5-6 future-player-gear-pl7-8
    future-player-gear-gadgets future-tech-player-advanced-gear future-tech-player-fusion-equipment
    future-tech-player-systems future-player-cybernetics future-player-mutations future-player-robotics
    future-tech-player-robotics future-player-mecha future-tech-player-mecha-models
    future-tech-player-mecha-equipment future-tech-player-mecha-combat`),
  chapter('space', 'Space travel', `
    guide-space future-player-traveler-science future-player-environments future-player-starship-systems
    future-player-starship-profiles future-player-starship-combat future-tech-player-starship-design
    future-tech-player-starship-engines future-tech-player-starship-systems
    future-tech-player-starships-templates future-tech-player-starship-maneuvers`),
]

export const artSubjects = chapters.map(({ id, title, files }) => ({
  id, title, file: files.find(file => !file.startsWith('guide-')), heading: null,
}))

function sketches(source, headings) {
  for (const entry of headings.split('|')) {
    const [heading, title = heading] = entry.split('=')
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    artSubjects.push({ file: source + '.md', heading, title, id: source + '-' + slug })
  }
}

sketches('core-class-rules-strong', 'The Strong Hero=Strong Hero')
sketches('core-basic-class-features', 'Fast Hero|Tough Hero|Smart Hero|Dedicated Hero|Charismatic Hero')
sketches('core-advanced-classes-part-1', 'Soldier|Martial Artist|Gunslinger|Infiltrator')
sketches('core-advanced-classes-part-2', 'Daredevil|Bodyguard|Field Scientist')
sketches('core-advanced-classes-part-3', 'Field Medic|Investigator')
sketches('core-techie', 'Requirements and class information=Techie')
sketches('core-advanced-classes-part-4', 'Personality|Negotiator')
sketches('core-player-campaign-options', 'Shadow Slayer|Occultist|Telepath|Battle Mind|Mage|Acolyte')
sketches('core-player-friends-and-foes', 'Moreau characters=Moreau')
sketches('fallout-character-creation', 'Human backgrounds=Human|Ghoul|Super Mutant|Deathclaw')
sketches('fallout-player-perks-classes', 'Knight|Paladin|Scribe|Overseer|Vault Security Officer|Old Ass Ghoul|Glowing One|Scourge of the Wastes|Commander|Cult of Tech|Warlord|Master Tech|Raider Ringleader|Shaman|Chieftain|Hunter/Warrior|Wanderer|Den Mother|Alpha Male|Enclave Enhanced Deathclaw|Peacekeeper')
sketches('future-player-classes-part-1', 'Ambassador|Dogfighter|Dreadnought|Engineer|Explorer')
sketches('future-player-classes-part-2', 'Field Officer|Helix Warrior|Space Monkey|Swindler|Technosavant|Tracer|Xenophile')
sketches('future-player-campaigns', 'Bughunter|Dimension Ranger|Purifier|Concord Administrator|Star Law Officer|Nuclear Nomad')
sketches('future-player-mecha', 'Mecha Jockey advanced class=Mecha Jockey')
sketches('future-player-robotics', 'Biodroid hero=Biodroid|Bioreplica hero=Bioreplica')
sketches('future-player-xenobiology', 'Aleerin|Dralasite|Fraal|Sesheyan|T’sa|Vrusk|Weren|Yazirian')
sketches('past-player-options', 'Explorer advanced class=Past Explorer')
sketches('past-player-age-options', 'Musketeer|Shaman=Past Shaman|Sorcerer')
sketches('past-player-pulp', 'Flying Ace|Gangster|Scientist')
sketches('past-player-shadow-options', 'Frontier Marshal|Mesmerist|Spiritualist')
sketches('apocalypse-player-characters', 'Road Warrior|Salvager')
sketches('apocalypse-player-atomic-sunrise', 'Department-7 membership=Department-7|The Establishment|Federal Emergency Management Agency|Nautilus Club|Six-Fingered Hand|Enforcers|Epoch Legion|Government of New Texas|Wasteland Marauders|Mutant Arm of Radillos|Lawbringer')
sketches('apocalypse-player-plague-world', 'Adeptus Dei|The Kin|Tyrannis|Evolutionary')

// The campaign brief shares some rows between multiple communities.
const communities = [
  'The Institute', 'Big MT (the Think Tank)', 'The Enclave', 'Brotherhood of Steel (Lyons, Outcasts, Mojave)',
  'Mr. House', 'Vault-Tec Vaults (e.g. Vault 101)', 'New California Republic', "Talon Company and Reilly's Rangers",
  'Rivet City and Tenpenny Tower', "The Pitt (Ashur's Raiders)", 'Megaton and Canterbury Commons',
  'Regulators and Paradise Falls Slavers', 'Children of Atom', "Caesar's Legion",
  'Capital Wasteland Super Mutants', 'Point Lookout Tribals and Swampfolk',
]
for (const cell of communities) {
  const groups = cell.startsWith('Brotherhood') ? ['Lyons', 'Outcasts', 'Mojave'] : cell.split(' and ')
  for (const title of groups) {
    const id = 'community-' + title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')
    artSubjects.push({ file: '../fallout-ruleset.md', id, heading: null, cell, title })
  }
}
