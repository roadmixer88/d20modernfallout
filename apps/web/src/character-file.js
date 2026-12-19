import { restoreCreatedCharacter, validCharacter } from './character-storage.js'
import { equipmentLoadout, equipmentSelection } from './equipment.js'

export const characterFileLimit = 8 * 1024 * 1024
export class CharacterExportError extends Error {}
const format = 'd20-modern-fallout.character'
const version = 1
const invalid = 'This file contains invalid character data.'
const tooLarge = 'Character files must be 8 MiB or smaller.'
const text = value => typeof value === 'string' && !!value.trim()
const integer = Number.isSafeInteger
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const unique = ids => ids.every(text) && new Set(ids).size === ids.length

// Only sheet state belongs in a portable file. In particular, never serialize
// the surrounding roster, its storage versions or callbacks from a live roll.
const fields = new Set(`id created sampleOrigin name player appearance occupation occupationOptions age origin
  campaign notes notebook species background level effectiveLevel xp classes classBonuses advancementHistory
  size sex gender primaryAllegiance localCodeAccepted mutationsEnabled naturalBite hasTail
  abilities temporary play saves combat hp actionPoints rankCaps skills skillModifiers favoriteSkills
  feats talents specialAbilities fx passiveVersion languages allegiances mutations drawbacks mutationPoints
  mutationHistoryIncomplete attacks armor inventory startingGear equipped carriedWeight conditions
  abilityUses initiativeCount initiativeModifier initiativePlan injuryRecovery workshop hunterTraps
  salvaged salvageCheck salvageMessage senseMutation cyberneticAttachments`.split(/\s+/))

export function serializeCharacter(character, date = new Date()) {
  const sheet = Object.fromEntries(Object.entries(character).filter(([key]) => fields.has(key)))
  sheet.created = character.created === true
  if (!sheet.created) sheet.sampleOrigin = true
  const json = JSON.stringify({ format, version, exportedAt: date.toISOString(), character: sheet }, (_, value) => {
    if (typeof value === 'number' && !Number.isFinite(value)) throw new CharacterExportError(invalid)
    return value
  }, 2)
  if (new Blob([json]).size > characterFileLimit) throw new CharacterExportError(tooLarge)
  return json
}

export function characterFilename(name, date = new Date()) {
  const stem = String(name ?? '').normalize('NFC').replace(/[^\p{L}\p{N}_-]+/gu, '-')
  const safe = Array.from(stem).slice(0, 50).join('').replace(/^[-_]+|[-_]+$/g, '')
  return (safe || 'Character') + '-' + date.toISOString().slice(0, 10) + '.character.json'
}

export function downloadCharacter(character) {
  const date = new Date()
  const filename = characterFilename(character.name, date)
  const data = serializeCharacter(character, date)
  const link = document.createElement('a')
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
  try {
    link.href = url
    link.download = filename
    document.body.append(link)
    link.click()
    return filename
  } catch {
    throw new Error('Could not request the character download. Please try again.')
  } finally {
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}

function checkTree(value, depth = 0) {
  if (depth > 32 || (typeof value === 'number' && !Number.isFinite(value))) throw new Error(invalid)
  if (value && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value)) {
      if (['__proto__', 'constructor', 'prototype'].includes(key)) throw new Error(invalid)
      checkTree(entry, depth + 1)
    }
  }
}

function validConditionData(row) {
  return object(row) &&
    ['kind','description','durationText','from','choice','sourceId','family','action','save'].every(key =>
      row[key] == null || typeof row[key] === 'string') &&
    ['temporaryHp','healed','successes'].every(key => row[key] == null || integer(row[key])) &&
    (row.loss == null || text(row.loss)) &&
    (row.durationMinutes == null || Number.isFinite(row.durationMinutes)) &&
    (row.families == null || Array.isArray(row.families) && row.families.every(text)) &&
    (row.kind !== 'ability' || Array.isArray(row.effects)) &&
    (row.effects == null || Array.isArray(row.effects) && row.effects.every(effect =>
      object(effect) && text(effect.target) && Number.isFinite(effect.value) &&
      (effect.label == null || typeof effect.label === 'string')))
}

function validateSheet(sheet) {
  checkTree(sheet)
  const named = row => object(row) && text(row.name)
  const scalar = value => value == null || ['string', 'number', 'boolean'].includes(typeof value)
  const details = rows => rows == null || Array.isArray(rows) && rows.every(row => Array.isArray(row) && row.every(scalar))
  if (!object(sheet) || Object.keys(sheet).some(key => !fields.has(key)) ||
      typeof sheet.created !== 'boolean' || (sheet.created ? !text(sheet.id) : sheet.sampleOrigin !== true) ||
      (sheet.sampleOrigin !== undefined && typeof sheet.sampleOrigin !== 'boolean') ||
      !validCharacter({ ...sheet, created: true, id: 'preview' }) ||
      !integer(sheet.hp) || !integer(sheet.actionPoints) || !integer(sheet.level) || sheet.level < 1 ||
      !object(sheet.temporary) || !Array.isArray(sheet.occupationOptions) || !sheet.occupationOptions.every(text) ||
      !sheet.classes.length || !sheet.classes.every(row => integer(row.levels) && row.levels > 0) ||
      sheet.abilities.length !== 6 || !unique(sheet.abilities.map(row => row.key)) ||
      !sheet.abilities.every(row => ['STR','DEX','CON','INT','WIS','CHA'].includes(row.key) && integer(row.score)) ||
      !sheet.skills.every(row => Number.isFinite(row.ranks) && row.ranks >= 0 && integer(row.ranks * 2)) ||
      ![...sheet.play, ...sheet.saves, ...sheet.combat].every(row => scalar(row[1]) && details(row[2])) ||
      !Array.isArray(sheet.fx ?? []) || !(sheet.fx ?? []).every(named)) throw new Error(invalid)

  for (const key of ['name','player','appearance','occupation','origin','species','background','campaign','notes',
    'size','sex','gender','primaryAllegiance']) {
    if (sheet[key] != null && typeof sheet[key] !== 'string') throw new Error(invalid)
  }
  for (const key of ['xp','age','effectiveLevel','initiativeCount','initiativeModifier','cyberneticAttachments','mutationPoints']) {
    if (sheet[key] != null && !integer(sheet[key])) throw new Error(invalid)
  }
  for (const key of ['abilities','classes','skills','attacks','armor','feats','talents','specialAbilities','fx','languages']) {
    for (const row of sheet[key] ?? []) {
      if (!details(row.details) || (row.id != null && !text(row.id))) throw new Error(invalid)
      for (const prop of ['ability','abilityMod','mod','total','classContext','option','summary','description','damage']) {
        if (!scalar(row[prop])) throw new Error(invalid)
      }
    }
  }
  for (const row of [...sheet.attacks, ...(sheet.armor ?? [])]) {
    if (!['attackRows','damageRows','armorRows'].every(key => details(row[key])) ||
        !['summary','description','damage','damageAbility','attackType','inventoryId','proficiency'].every(key =>
          row[key] == null || typeof row[key] === 'string') || !scalar(row.attackModifier)) throw new Error(invalid)
  }
  for (const key of ['skills','classes','attacks','armor','hunterTraps']) {
    if (!unique((sheet[key] ?? []).map(row => row.id).filter(id => id != null))) throw new Error(invalid)
  }
  for (const row of sheet.skills) {
    for (const key of ['grantedRanks', 'purchasedRanks']) {
      if (row[key] != null && (!Number.isFinite(row[key]) || row[key] < 0 || !integer(row[key] * 2))) throw new Error(invalid)
    }
  }
  if (sheet.abilityUses != null && (!object(sheet.abilityUses) || !Object.values(sheet.abilityUses).every(integer))) throw new Error(invalid)
  if (sheet.advancementHistory != null && (!Array.isArray(sheet.advancementHistory) ||
      !sheet.advancementHistory.every(row => object(row) && integer(row.level) && text(row.className) &&
        ['classLevel','hpGain','actionPoints','skillPoints','xp'].every(key => row[key] == null || integer(row[key])) &&
        (row.increase == null || typeof row.increase === 'string')))) throw new Error(invalid)
  const conditions = sheet.conditions ?? []
  if (!unique(conditions.map(row => row.id)) || !conditions.every(row => named(row) && validConditionData(row) &&
      (row.crash == null || validConditionData(row.crash) && text(row.crash.description) &&
        Number.isFinite(row.crash.durationMinutes) && row.crash.crash == null))) throw new Error(invalid)
  const job = sheet.workshop?.project
  if (sheet.workshop != null && (!object(sheet.workshop) || !scalar(sheet.workshop.message) ||
      (job != null && (!named(job) || !['parts','purchase','craft'].includes(job.stage) || !text(job.skill) ||
        !Object.values(job).every(scalar))))) throw new Error(invalid)
  const plan = sheet.initiativePlan
  if (plan != null && (!object(plan) || (plan.before != null && (!text(plan.before) || !text(plan.target))) ||
      (plan.ready != null && (!['Attack','Move'].includes(plan.ready.action) || !text(plan.ready.trigger))))) throw new Error(invalid)
}

function validateEquipment(sheet, known) {
  const ids = sheet.inventory.map(row => row.id)
  const selected = equipmentSelection(sheet)
  const equipped = sheet.equipped
  if (!unique(ids) || !sheet.inventory.every(item => text(item.name) &&
      (item.catalogId == null || text(item.catalogId)) &&
      ['quantity','capacity','loaded'].every(key => item[key] == null || integer(item[key]) && item[key] >= 0)) ||
      (equipped != null && (!object(equipped) || !Array.isArray(equipped.weaponIds) ||
        !unique(equipped.weaponIds) || selected.weaponIds.length !== equipped.weaponIds.length ||
        selected.armorId !== (equipped.armorId ?? null) || equipped.weaponIds.includes(equipped.armorId)))) {
    throw new Error('Check inventory IDs, quantities and equipped item references.')
  }
  const items = new Map(sheet.inventory.map(row => [row.id, row]))
  for (const row of sheet.inventory) {
    if (row.equipment && ![...sheet.attacks, ...(sheet.armor ?? [])].some(profile => profile.id === row.equipment)) {
      throw new Error('Unknown equipment reference for ' + row.name + '.')
    }
    if (!row.futureLoad) continue
    const source = items.get(row.futureLoad.sourceId)
    if (!source?.futureLot || source.id === row.id || source.stockType !== 'ammunition' ||
        !['type','caliber','designation'].every(key => source.futureLot[key] === row.futureLoad[key])) {
      throw new Error('Invalid ammunition link for ' + row.name + '.')
    }
  }
  if (!equipped) return
  const loadout = equipmentLoadout(sheet, [...known.values()])
  for (const id of [...selected.weaponIds, selected.armorId].filter(Boolean)) {
    const row = items.get(id)
    // The linked profile might only exist on the source installation.
    if (row.catalogId && !known.has(row.catalogId)) continue
    const group = selected.armorId === id ? loadout.armor : loadout.weapons
    if (!group.some(entry => entry.item.id === id)) throw new Error('Invalid equipment slot for ' + row.name + '.')
  }
}

export function makeImportedCharacter(preview, id) {
  const sheet = structuredClone(preview.character)
  const plan = sheet.initiativePlan
  if (plan?.before) {
    if (plan.before === sheet.id) plan.before = id
    else {
      delete plan.before
      delete plan.target
    }
  }
  sheet.id = id
  sheet.created = true
  const restored = restoreCreatedCharacter(sheet)
  if (!validCharacter(restored) || restored.inventory.length !== sheet.inventory.length ||
      restored.inventory.some((row, i) => row.id !== sheet.inventory[i].id ||
        row.pl7SourceId !== sheet.inventory[i].pl7SourceId ||
        row.futureLoad?.sourceId !== sheet.inventory[i].futureLoad?.sourceId)) throw new Error('Could not restore inventory links.')
  return restored
}

export function parseCharacterFile(json, catalog) {
  if (new Blob([json]).size > characterFileLimit) throw new Error(tooLarge)
  let file
  try { file = JSON.parse(json) } catch { throw new Error('Choose a valid JSON character file.') }
  if (file?.format !== format) throw new Error('Choose a d20 Modern Fallout character file.')
  if (file.version !== version) throw new Error('This character file version is not supported.')
  const { character, exportedAt } = file
  if (Object.keys(file).length !== 4 || !text(exportedAt) || !Number.isFinite(Date.parse(exportedAt)) ||
      new Date(exportedAt).toISOString() !== exportedAt) throw new Error(invalid)
  const ready = catalog?.status === 'ready'
  const known = new Map(ready ? catalog.items.map(item => [item.id, item]) : [])
  try {
    validateSheet(character)
    validateEquipment(character, known)
    makeImportedCharacter({ character }, 'preview')
  } catch (error) {
    if (error instanceof TypeError || error instanceof RangeError) throw new Error(invalid)
    throw error
  }
  const warnings = []
  const plan = character.initiativePlan
  if (plan?.before && plan.before !== character.id) {
    warnings.push('Initiative order relative to ' + plan.target + ' will be cleared. Set it again after import.')
  }
  const missing = character.inventory.filter(item => item.catalogId && !known.has(item.catalogId))
  if (missing.length) warnings.push((ready ? 'Catalog entries unavailable' : 'Catalog not checked') +
    ' for ' + missing.map(item => item.name).join(', ') + '. Item records will be kept.')
  return { character, exportedAt, warnings }
}

export async function readCharacterFile(file, catalog) {
  if (!file || !Number.isSafeInteger(file.size) || file.size < 0) throw new Error('Choose a character file.')
  if (file.size > characterFileLimit) throw new Error(tooLarge)
  let json
  try { json = await file.text() } catch { throw new Error('Could not read the file. Select it again.') }
  return parseCharacterFile(json, catalog)
}
