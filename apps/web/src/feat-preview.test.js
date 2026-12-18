import { expect, test } from 'vitest'
import { sampleCharacter } from './sample.js'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { listCampaignRules } from '../../../packages/compendium/campaign-rules.js'
import { generalFeats } from '../../../packages/compendium/feat-options.js'
import { progressionState } from '../../../packages/rules/advancement.js'
import { previewFeats } from '../../../packages/rules/feat-preview.js'
import { levelAwards } from '../../../packages/rules/level-awards.js'

const character = { ...sampleCharacter, species: 'Human', background: 'Vault Dweller', feats: [] }
function preview(classes, changes = {}, increase = '') {
  const sheet = { ...character, ...changes, level: Object.values(classes).reduce((a,b) => a+b),
    classes: Object.entries(classes).map(([name, levels]) => ({ name, levels })) }
  const state = progressionState(sheet, progressionCatalog(sheet))
  return previewFeats(sheet, state, state.options.find(o => o.hero.name === sheet.classes[0].name), increase)
}
const find = (list, name) => list.find(item => item.name === name)

test('Hypersensitivity supplies Blind-Fight while held (Future pp. 207–208)', () => {
  const status = mutations => find(preview({ Strong: 2 }, { mutations }).general, 'Blind-Fight').status
  expect(status([{ name: 'Hypersensitivity' }])).toBe('owned')
  expect(status([])).toBe('available')
})

test.each([['Frailty', 'Great Fortitude'], ['Lethargy', 'Lightning Reflexes'], ['Mindslave', 'Iron Will']])(
  '%s bars %s in the preview and a submitted level award', (name, feat) => {
    const sheet = { ...character, level: 2, classes: [{ name: 'Strong', levels: 2 }], drawbacks: [{ name }] }
    const state = progressionState(sheet, progressionCatalog(sheet))
    const option = state.options.find(o => o.hero.name === 'Strong')
    const choice = find(previewFeats(sheet, state, option).general, feat)
    expect(choice.status).toBe('blocked')
    const awards = levelAwards(sheet, state, option, { general: { id: choice.id } })
    expect(awards.errors.join()).toContain('Incompatible with ' + name)
    expect(find(preview({ Strong: 2 }).general, feat).status).toBe('available')
  })

test('the campaign and offline feat catalogs agree and every class has a distinct restricted list', () => {
  const rules = listCampaignRules()
  const published = rules.filter(rule => ['feat', 'perk'].includes(rule.kind))
  expect(generalFeats.map(f => f.id).sort()).toEqual(published.map(f => f.id).sort())
  for (const feat of published) {
    const option = generalFeats.find(f => f.id === feat.id)
    expect(option.source.pdfPages).toEqual(feat.source.pdfPages)
    if (feat.eligibility === 'selectable') expect(option.benefit).toBe(feat.rulesText ?? feat.description)
    else expect(option.restriction).toBeTruthy()
  }
  const { classes } = progressionCatalog(character, rules)
  expect(classes).toHaveLength(52)
  expect(classes.filter(c => c.basic).map(c => c.advancement.bonusFeats.length)).toEqual([13,13,14,13,14,12])
  for (const hero of classes) {
    const refs = hero.advancement.bonusFeats
    expect(refs.length).toBeGreaterThan(0)
    expect(new Set(refs.map(f => f.id)).size).toBe(refs.length)
    const level = hero.progression.rows.find(r => /bonus[ -]feat/i.test(r.featureChoice)).level - 1
    const sheet = { ...character, level, classes: [{ id: hero.id, name: hero.name, levels: level }] }
    const state = progressionState(sheet, progressionCatalog(sheet, rules))
    const { bonus } = previewFeats(sheet, state, state.options.find(o => o.hero.id === hero.id))
    expect(bonus.map(f => f.id)).toEqual(refs.map(f => f.id))
    for (const entry of bonus) {
      expect(entry.source).toContain('PDF')
      expect(entry.reviewKind).not.toBe('implementation')
      if (entry.reviewKind !== 'adjudication') expect(entry.benefit).toBeTruthy()
    }
  }
})

const classes = progressionCatalog(character, listCampaignRules()).classes
const optionsOf = name => find(classes, name).advancement.bonusFeats
test.each([[['light']], [['medium']], [['light', 'medium']]])('FUTURE-95 Soldier checks powered armor with %j', weights => {
  const feats = weights.map(weight => find(generalFeats, 'Armor Proficiency (' + weight + ')'))
  const powered = find(advanced('Soldier', { feats }), 'Armor Proficiency (powered)')
  expect(powered?.id).toBe('fallout.feat.armor-proficiency-powered')
  expect(powered.status).toBe(weights.length === 2 ? 'available' : 'blocked')
})
function advanced(name, changes = {}, level = 8) {
  const state = { held: [], next: { level, featNumbers: [], classSkillMaxRanks: level + 3 } }
  const option = { hero: find(classes, name), row: { feature: 'Bonus feat' }, projected: { attack: 5 } }
  return previewFeats({ ...character, ...changes }, state, option).bonus
}

test('class imports retain their scope, source and adjudicated mappings', () => {
  const refs = classes.flatMap(hero => hero.advancement.bonusFeats)
  const imports = refs.filter(f => /^(future|apocalypse)\./.test(f.id) && !generalFeats.some(g => g.id === f.id))
  expect(imports).toHaveLength(27)
  expect(new Set(imports.map(f => f.id)).size).toBe(18)
  const salvager = advanced('Salvager').filter(f => f.source.includes('APOCALYPSE-12'))
  expect(salvager.map(f => f.name).sort()).toEqual(['Exotic Firearms Proficiency', 'Exotic Melee Weapon Proficiency'])
  expect(salvager.map(f => f.status).sort()).toEqual(['blocked', 'review'])
  const energy = optionsOf('Scribe').find(f => f.ruling === 'FALLOUT-37')
  expect(energy).toBeDefined()
  expect(optionsOf('Master Tech')).toContainEqual(energy)
  expect(generalFeats.some(f => f.id === energy.id)).toBe(false)
  for (const hero of ['Scribe', 'Master Tech']) {
    const check = (...names) => find(advanced(hero, { feats: names.map(name => ({ name })) }), energy.name)
    expect(check()).toMatchObject({ status: 'blocked', requirements: 'Personal Firearms Proficiency' })
    expect(check('Personal Firearms Proficiency').status).toBe('available')
    expect(check(energy.name).status).toBe('owned')
  }
  expect(find(advanced('Road Warrior', { skills: [{ name: 'Search', ranks: 8 }] }), 'Expert Scrounger').status).toBe('available')
})

test('unresolved rulings and incomplete automation stay distinct from character checks', () => {
  const state = { held: [], next: { level: 8, featNumbers: [] } }
  const bonusFeats = [
    { id: 'pending', name: 'Pending ruling', reviewKind: 'adjudication', restriction: 'Awaiting ruling.' },
    { id: 'missing', name: 'Missing data' },
    { id: 'unsupported', name: 'Unsupported check', prerequisites: { op: 'unsupported', args: [] } },
  ]
  const hero = { ...find(classes, 'Scribe'), advancement: { bonusFeats } }
  const option = { hero, row: { feature: 'Bonus feat' }, projected: { attack: 5 } }
  const { bonus } = previewFeats(character, state, option)
  expect(bonus.map(f => f.reviewKind)).toEqual(['adjudication', 'implementation', 'implementation'])
  expect(bonus.every(f => f.status === 'review')).toBe(true)
})

test('imported checks use level, skill specialties, prior grants and repeat limits', () => {
  expect(find(advanced('Ruins Explorer', {}, 7), 'Jack of All Trades').status).toBe('blocked')
  expect(find(advanced('Ruins Explorer'), 'Jack of All Trades').status).toBe('available')
  const craft = ['Craft (electronic)', 'Craft (mechanical)', 'Treat Injury'].map(name => ({ name, ranks: 10 }))
  expect(find(advanced('Technosavant', { skills: craft }), 'Craft Cybernetics').reason).toContain('earth and life sciences')
  const skills = [...craft, { name: 'Knowledge (earth and life sciences)', ranks: 5 }]
  const feats = ['Surgery', 'Cybertaker', 'Mastercrafter'].map(name => ({ name }))
  const list = advanced('Technosavant', { skills, feats })
  for (const name of ['Craft Cybernetics', 'Cybernetic Surgery', 'Cybertaker']) expect(find(list, name).status).toBe('available')
  expect(find(list, 'Mastercrafter').status).toBe('owned')
  expect(find(advanced('Technosavant', { skills }), 'Cybernetic Surgery').reason).toContain('Surgery')
})

test('missing records, explicit absence and qualifying character data have distinct results', () => {
  const oath = changes => find(advanced('Ambassador', changes), 'Oathbound')
  expect(oath({ allegiances: undefined }).reviewKind).toBe('character')
  expect(oath({ allegiances: [] }).status).toBe('blocked')
  expect(oath({}).status).toBe('available')
  expect(oath({ feats: [{ name: 'Oathbound (Settlement council)' }] }).reason).toContain('broken')
  const immunity = mutations => find(advanced('Road Warrior', { feats: [{ name: 'Great Fortitude' }], mutations }), 'Mutation Immunity')
  expect(immunity().reviewKind).toBe('character')
  expect(immunity([]).status).toBe('available')
  expect(immunity(['Wings']).status).toBe('blocked')
  const boost = mutations => find(advanced('Evolutionary', { abilities: [{ key: 'CON', score: 13 }], mutations }), 'Mutation Damage Boost')
  expect(boost(['Unknown']).reviewKind).toBe('character')
  expect(boost([{ dealsHitPointDamage: false }]).status).toBe('blocked')
  expect(boost([{ dealsHitPointDamage: true }]).status).toBe('available')
})

test('awards stay separate and only independently obtainable prerequisites prompt review', () => {
  const single = preview({ Strong: 1 })
  expect(single.general).toBeNull()
  expect(find(single.bonus, 'Cleave').status).toBe('blocked')
  expect(preview({ Strong: 2 }).bonus).toBeNull()
  const both = preview({ Strong: 1, Smart: 1 })
  for (const list of [both.bonus, both.general]) {
    expect(find(list, 'Cleave')).toMatchObject({ status: 'review', reason: expect.stringContaining('Power Attack') })
    expect(find(list, 'Great Cleave').status).toBe('blocked')
  }
  const owned = preview({ Strong: 1 }, { feats: [{ name: 'Power Attack' }] })
  expect(find(owned.bonus, 'Power Attack').status).toBe('owned')
  expect(find(owned.bonus, 'Cleave').status).toBe('available')
})

test('projected scores, combined attack and the Fast Hero exception affect eligibility', () => {
  const abilities = character.abilities.map(a => a.key === 'STR' ? { ...a, score: 12 } : a)
  const check = increase => preview({ Strong: 1, Smart: 2 }, { abilities, feats: [{ name: 'Brawl' }] }, increase).bonus
  expect(find(check(''), 'Power Attack').status).toBe('review')
  expect(find(check('DEX'), 'Power Attack').status).toBe('blocked')
  expect(find(check('STR'), 'Power Attack').status).toBe('available')
  expect(find(check('STR'), 'Improved Brawl').status).toBe('available')
  expect(find(preview({ Fast: 1, Smart: 1 }).general, 'Combat Martial Arts').status).toBe('available')
})

test('permanent restrictions, repeat limits, ranks and progression gates are respected', () => {
  const feats = [{ name: 'Toughness' }, { name: 'Swift Learner', details: [['Source', 'Starting feat, Starting feat, Starting feat']] }]
  const { general } = preview({ Strong: 5 }, { feats })
  expect(find(general, 'Toughness').status).toBe('available')
  expect(find(general, 'Swift Learner').status).toBe('owned')
  expect(find(general, 'Wild Talent').status).toBe('review')
  expect(find(general, 'Windfall').status).toBe('available')
  expect(find(preview({ Strong: 5 }, { background: 'Tribal' }).general, 'Windfall').status).toBe('blocked')
  expect(find(general, 'Expert Scrounger').status).toBe('review')
  expect(find(preview({ Strong: 5 }, { skills: [{ name: 'Search', ranks: 8 }] }).general, 'Expert Scrounger').status).toBe('available')
})
