import { readFileSync } from 'node:fs'
import { listCampaignRules } from '../packages/compendium/campaign-rules.js'
import { loadEquipmentCatalog } from '../packages/compendium/equipment-catalog.js'
import { artSubjects } from './manual-inventory.js'
import { recordMarkdown } from './manual-record.js'

// The same 2277 publication boundary as the read-only API. A source chapter can
// mix approved, superseded and reference-only rules, even within a single table.
export function campaignChapters() {
  const rules = listCampaignRules()
  const equipment = loadEquipmentCatalog().items.filter(item => item.kind !== 'availability')
  const groups = Object.groupBy([...rules, ...equipment], item => item.kind)
  const of = (...kinds) => kinds.flatMap(kind => groups[kind] ?? [])
  const features = groups.rule.filter(rule => rule.eligibility === 'class-feature')
  const classes = family => groups.class.filter(item => item.id.startsWith(family + '.'))
    .flatMap(item => [item, ...features.filter(rule =>
      rule.id.startsWith(item.id.replace('.class.', '.rule.') + '-'))])

  const book = []
  function chapter(id, title, pages) {
    book.push({ id, title, pages: Object.entries(pages).map(([key, [name, records]]) =>
      ({ file: 'approved-' + key + '.md', name, records })) })
  }
  chapter('introduction', 'Getting started', {
    campaign: ['Campaign rules and factions', groups.setting],
    creation: ['Creating a character', of('character-creation', 'character-options')],
  })
  chapter('characters', 'Characters', {
    origins: ['Playable species and backgrounds', of('species', 'background')],
    occupations: ['Starting occupations', groups.occupation],
    traits: ['Starting traits', groups.trait],
  })
  chapter('classes', 'Classes', {
    core: ['Basic and advanced classes', classes('core')],
    prestige: ['Fallout prestige classes', classes('fallout')],
    advanced: ['Additional advanced classes', ['apocalypse', 'future', 'past'].flatMap(classes)],
    talents: ['Talents', groups.talent],
  })
  chapter('skills', 'Skills', { skills: ['Skills and specialties', groups.skill] })
  chapter('feats', 'Feats & perks', {
    feats: ['Feats', groups.feat],
    perks: ['Fallout perks', groups.perk],
  })
  chapter('equipment', 'Equipment', {
    starting: ['Starting packages', groups['starting-equipment']],
    access: ['Equipment availability', groups.availability],
    gear: ['Clothing, tools and supplies', of('clothing', 'tool', 'supply')],
    protection: ['Armor and implants', of('armor', 'implant')],
    chems: ['Chems', groups.chem],
    transport: ['Vehicles', groups.vehicle],
    arms: ['Weapons and ammunition', of('firearm', 'melee', 'explosive', 'ammunition')],
  })
  chapter('combat', 'Encounters', {
    encounters: ['Encounter procedures', groups.encounter],
    tables: ['Additional rules and tables', [...groups.rule.filter(rule => rule.eligibility !== 'class-feature'), ...groups.table]],
  })
  chapter('survival', 'Mutations and powers', {
    mutations: ['Mutations and drawbacks', of('mutation', 'drawback')],
    powers: ['Psionic powers', groups['psionic-power']],
  })

  const published = book.flatMap(section => section.pages.flatMap(page => page.records))
  if (new Set(published).size !== rules.length + equipment.length || published.length !== rules.length + equipment.length) {
    throw new Error('Update the Fallout manual grouping for new or duplicate campaign records')
  }
  return book
}

const factionGuide = readFileSync(new URL('../docs/fallout-ruleset.md', import.meta.url), 'utf8')
  .split('## Campaign technology and faction access')[1].split('## Character creation at a glance')[0]

export function campaignPage({ name, records }, chapter, first) {
  const subjects = []
  if (first) subjects.push(artSubjects.find(subject => subject.id === chapter.id))
  const sections = records.map((record, index) => {
    const { id, kind } = record
    const feature = kind === 'rule' && record.eligibility === 'class-feature'
    const heading = (feature ? '### ' : '## ') + 'entry-' + index
    if (kind === 'class' || kind === 'species') {
      const key = {
        'past.class.explorer': 'Past Explorer', 'future.class.explorer': 'Explorer',
        'fallout.class.den-mother': 'Den Mother', 'fallout.class.alpha-male': 'Alpha Male',
      }[id] ?? record.name
      const art = artSubjects.find(subject => subject.title === key)
      if (art) subjects.push({ ...art, heading: record.name, title: record.name })
    }
    if (id === 'campaign.guide.campaign-technology-and-faction-access') {
      subjects.push(...artSubjects.filter(subject => subject.cell))
      return heading + '\n\n' + factionGuide
    }
    return heading + '\n\n' + recordMarkdown(record)
  })
  return { markdown: '# ' + name + '\n\n' + sections.join('\n\n'), subjects, records }
}

export function campaignLabels(record) {
  const { source, eligibility } = record
  const access = {
    'npc-only': 'NPC only',
    'faction-required': 'Faction membership required',
    'progression-gated': 'Progression unlock required',
    'mutation-enabled': 'Requires mutations',
    'character-creation': 'Character creation',
    'human-only': 'Human only',
  }[eligibility]
  const pages = source?.pdfPages?.length ? ' · PDF ' + source.pdfPages.join(', ') : ''
  const citation = source?.file ? source.file + pages : ''
  return { access, citation }
}
