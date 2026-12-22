import { deathclawPath } from '../../../packages/compendium/deathclaw-paths.js'
import { checkModifier } from '../../../packages/rules/dice.js'
import { signedModifier } from '../../../packages/rules/skill-check.js'
import { livingAnatomyRanks, restorePassives } from '../../../packages/rules/passives.js'
import { sampleCharacter } from './sample.js'
import { clearFatalAttack } from '../../../packages/rules/injury-recovery.js'
import { wreckKey } from '../../../packages/rules/salvage-identity.js'
import { restoreNotebook } from './notebook.js'
import { carriedWeight, prepareInventoryRow, refreshCatalogGear, restoreInventory } from './character-inventory.js'

const storageKey = 'd20-modern-fallout-rowan-v1'
const createdKey = 'd20-modern-fallout-created-v1'
const sampleVersion = Symbol('sample')
export const unsafeSave = 'Session only. Could not read saved characters safely. Check browser storage before reloading.'
const conflict = 'Session only. The saved character changed in another tab. Check your edits before reloading.'
const unavailable = 'Saved for this session. Browser storage is unavailable.'
const editableFields = ['name', 'gender', 'player', 'occupation', 'appearance', 'hp', 'actionPoints', 'notes']
const progressionFields = ['classBonuses', 'level', 'effectiveLevel', 'xp', 'abilities', 'classes', 'play', 'saves', 'combat',
  'rankCaps', 'skills', 'feats', 'talents', 'specialAbilities', 'advancementHistory', 'languages',
  'mutationHistoryIncomplete', 'mutationPoints', 'mutations', 'drawbacks']

function restoreFavorites(names) {
  return Array.isArray(names) ? [...new Set(names.filter(name => typeof name === 'string' && name.trim()))] : []
}

function validSkillModifiers(saved) {
  return saved && typeof saved === 'object' && !Array.isArray(saved)
    && Object.values(saved).every(entries => Array.isArray(entries)
      && entries.every(entry => typeof entry?.source === 'string'
        && entry.source.trim() && Number.isSafeInteger(entry.amount)))
}

function validNotebook(entries) {
  const restored = restoreNotebook(entries)
  // Older notes may omit fields. A supplied value must survive restoration.
  return restored && restored.length === entries.length && restored.every((note, i) =>
    Object.keys(note).every(key => entries[i][key] === undefined || entries[i][key] === note[key]))
}

function validRankCaps(caps) {
  return Number.isSafeInteger(caps?.class) && caps.class >= 0
    && Number.isFinite(caps.crossClass) && caps.crossClass >= 0
}

export function browserStorage() {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function applyCharacterEdit(character, key, rawValue) {
  const value = rawValue.trim()
  if (key === 'hp' || key === 'actionPoints') {
    if (!value || !Number.isSafeInteger(Number(value))) return 'Enter a whole number.'
    character[key] = Number(value)
  } else if (key.startsWith('temporary-')) {
    const ability = key.slice('temporary-'.length)
    if (!character.abilities.some(({ key }) => key === ability)) return 'Unknown ability.'
    if (value && !Number.isSafeInteger(Number(value))) return 'Enter a whole number or leave blank.'
    character.temporary[ability] = value ? Number(value) : null
  } else if (key === 'occupation') {
    if (!character.occupationOptions.includes(value)) return 'Choose an occupation from the list.'
    character.occupation = value
  } else if (editableFields.includes(key)) {
    if (key === 'name' && !value) return 'Enter a character name.'
    character[key] = key === 'appearance' || key === 'notes' ? rawValue : value
  } else {
    return 'Unknown character field.'
  }
  return ''
}

const namedLists = ['abilities', 'classes', 'skills', 'feats', 'talents', 'specialAbilities', 'attacks', 'armor', 'languages']
const tableLists = ['play', 'saves', 'combat']
const sheetLists = ['abilities', 'classes', 'skills', 'attacks', 'inventory', 'languages', 'allegiances', ...tableLists]

function validSalvage(row) {
  return typeof row?.name === 'string' && row.name.trim() && typeof row.type === 'string' &&
    Number.isSafeInteger(row.total) && Number.isSafeInteger(row.minutes) && row.minutes > 0
}

function validResources(saved) {
  const whole = value => Number.isSafeInteger(value) ||
    typeof value === 'string' && value.trim() !== '' && Number.isSafeInteger(Number(value))
  return ['hp', 'actionPoints'].every(key => saved[key] === undefined || whole(saved[key])) &&
    (saved.temporary === undefined || saved.temporary !== null && typeof saved.temporary === 'object' &&
      !Array.isArray(saved.temporary) && Object.values(saved.temporary).every(score => score === null || whole(score)))
}

function validRows(saved) {
  const rows = (key, valid) => saved[key] === undefined || Array.isArray(saved[key]) && saved[key].every(valid)
  const details = value => value == null || Array.isArray(value) && value.every(Array.isArray)
  const namedTrait = item => typeof item === 'string' ? item.trim() : typeof item?.name === 'string' && item.name.trim()
  return validResources(saved) && rows('mutations', namedTrait) && rows('drawbacks', namedTrait)
    && namedLists.every(key => rows(key, item => typeof item?.name === 'string' && item.name.trim() && details(item.details)))
    && tableLists.every(key => rows(key, row => Array.isArray(row) && typeof row[0] === 'string' && details(row[2])))
    && rows('saves', ([label, value, breakdown]) => label !== 'Wealth' ||
      (value === null || checkModifier(value) !== null) &&
      (!breakdown || breakdown.every(([source, amount]) => typeof source === 'string' && checkModifier(amount) !== null)))
    && (saved.advancementHistory == null || rows('advancementHistory', row => Number.isSafeInteger(row?.level) &&
      typeof row.className === 'string' && row.className.trim() &&
      ['classLevel','hpGain','actionPoints','skillPoints','xp'].every(key => row[key] == null || Number.isSafeInteger(row[key])) &&
      (row.increase == null || typeof row.increase === 'string')))
    && rows('abilities', ability => typeof ability.key === 'string')
    && rows('conditions', condition => condition && typeof condition === 'object' &&
      (condition.kind !== 'custom' && condition.effects == null ||
        Array.isArray(condition.effects) && condition.effects.every(effect => effect && typeof effect === 'object')))
    && (saved.notebook === undefined || validNotebook(saved.notebook))
    && (saved.skillModifiers === undefined || validSkillModifiers(saved.skillModifiers))
    && (saved.rankCaps === undefined || validRankCaps(saved.rankCaps))
    && rows('favoriteSkills', name => typeof name === 'string')
    && rows('allegiances', name => typeof name === 'string')
    && rows('salvaged', validSalvage)
    && (saved.salvageCheck === undefined || validSalvage(saved.salvageCheck))
    && (saved.salvageMessage === undefined || typeof saved.salvageMessage === 'string')
    && (saved.senseMutation === undefined || (typeof saved.senseMutation?.subject === 'string' &&
      Number.isSafeInteger(saved.senseMutation.total)))
    && rows('hunterTraps', trap => typeof trap?.name === 'string' && trap.name.trim() &&
      typeof trap.profile === 'string' && ['active', 'disabled', 'triggered'].includes(trap.status) &&
      (trap.status !== 'triggered' || (Number.isInteger(trap.count) && Array.isArray(trap.damage) &&
        trap.damage.every(Number.isFinite))))
    && rows('inventory', item => item && prepareInventoryRow(item).row)
}

export function validCharacter(record) {
  return record?.created === true && typeof record.id === 'string' && record.id.trim()
    && typeof record.name === 'string' && record.name.trim()
    && record.rankCaps !== undefined && sheetLists.every(key => Array.isArray(record[key])) && validRows(record)
}

function normalizeOrigin(character) {
  // Normalize only structured origin fields in older rosters, never player text.
  if (character.background === 'Outsider') character.background = 'Wastelander'
  if (character.startingGear?.packageName === 'Outsider') character.startingGear.packageName = 'Wastelander'
  return character
}

// A missing key is safe to initialize. Any other unreadable value must survive
// the next write, even when we can display some of its characters.
function readRoster(storage) {
  try {
    const raw = storage?.getItem(createdKey)
    if (raw == null) return { characters: [] }
    const saved = JSON.parse(raw)
    if (!Array.isArray(saved?.characters)) return { characters: [], unsafe: true }
    const ids = new Set()
    const characters = saved.characters.filter(record => {
      if (!validCharacter(record) || ids.has(record.id)) return false
      ids.add(record.id)
      return true
    })
    return { saved, characters, unsafe: characters.length !== saved.characters.length }
  } catch {
    return { characters: [], unsafe: true }
  }
}

function validProgression(progress) {
  if (!progress || typeof progress !== 'object' || Array.isArray(progress) || !validRows(progress)) return false
  if (progress.xp != null && (!Number.isSafeInteger(progress.xp) || progress.xp < 0)) return false
  if (progress.level === undefined || progress.level === sampleCharacter.level) return true
  return Number.isSafeInteger(progress.level) && progress.level > sampleCharacter.level &&
    ['abilities', 'classes', 'play', 'saves', 'combat', 'skills', 'feats', 'talents', 'specialAbilities',
      'advancementHistory'].every(key => Array.isArray(progress[key]))
}

function readSample(storage) {
  const raw = storage?.getItem(storageKey)
  if (raw == null) return {}
  const saved = JSON.parse(raw)
  if (!saved || typeof saved !== 'object' || Array.isArray(saved) || !validRows(saved) ||
    ('progression' in saved && !validProgression(saved.progression))) {
    throw new Error('Invalid sample save')
  }
  return saved
}

export function savedCharacters(storage) {
  return readRoster(storage).characters.map(restoreCreatedCharacter)
}

// Compare the affected members only, before applying restoration defaults.
// Versions stay in memory. Never mark another tab's edits as our own.
function changed(versions, id, record) {
  return versions && versions.get(id) !== JSON.stringify(record)
}

export function selectSavedCharacter(storage, id, blocked, versions) {
  if (!storage) return unavailable
  const { saved, characters, unsafe } = readRoster(storage)
  if (blocked.roster || unsafe) return unsafeSave
  const next = characters.find(record => record.id === id)
  if (!next || changed(versions, id, next)) return conflict
  try {
    // Selecting an existing character does not save its in-memory fields.
    if (saved.activeId !== id) storage.setItem(createdKey, JSON.stringify({ ...saved, activeId: id }))
    return 'Saved.'
  } catch {
    return unavailable
  }
}

export function removeSavedCharacter(storage, id, roster, blocked = {}, { versions, pending, sample } = {}) {
  const index = roster.findIndex(record => record.created && record.id === id)
  const conflict = { error: 'The saved roster changed. Reload the sheet and check the selected character before removing it.' }
  if (index < 0 || roster.some((record, i) => i !== index && record.id === id)) return conflict
  const remaining = roster.filter(record => record.id !== id)
  const nextIndex = Math.min(index, remaining.length - 1)
  // A failed creation has no stored version. Removing it is local only.
  if (storage && (!versions || versions.has(id))) {
    try {
      // Read the latest records so deleting one sheet cannot overwrite changes to another.
      const { saved, unsafe } = readRoster(storage)
      if (blocked.roster || unsafe) return { error: 'Could not remove the character. ' + unsafeSave }
      const storedIds = new Set(roster.filter(record => !versions || versions.has(record.id)).map(record => record.id))
      if (!saved || saved.characters.length !== storedIds.size ||
        saved.characters.some(record => !storedIds.has(record.id))) return conflict
      const storedIndex = saved.characters.findIndex(record => record.id === id)
      if (changed(versions, id, saved.characters[storedIndex])) return conflict
      saved.characters.splice(storedIndex, 1)
      const nextId = remaining[nextIndex]?.id
      saved.activeId = storedIds.has(nextId) ? nextId : saved.characters[0]?.id ?? null
      const serialized = JSON.stringify(saved)
      // Adopt fresh survivors unless this session has unsaved changes to them.
      // The caller passes a private version map and discards it on failure.
      saved.characters.forEach(record => {
        if (pending?.has(record.id) || versions && !changed(versions, record.id, record)) return
        versions?.set(record.id, JSON.stringify(record))
        const position = remaining.findIndex(member => member.id === record.id)
        remaining[position] = restoreCreatedCharacter(record)
      })
      storage.setItem(createdKey, serialized)
      versions?.delete(id)
    } catch {
      return { error: 'Could not remove the character. Check browser storage and try again.' }
    }
  }
  if (remaining.length || sample) return { roster: remaining, character: remaining[nextIndex] ?? sample, blocked }
  const fallback = loadSample(storage, versions)
  return { roster: [], character: fallback.character, blocked: { ...blocked, ...fallback.blocked } }
}

// Apply only catalog changes to the latest stored rows. Saving each roster
// member through saveCharacter would also switch the active character.
export function refreshStoredGear(storage, profiles, blocked = {}, versions) {
  const refresh = record => Array.isArray(record?.inventory) && record.inventory.every(row => row?.name)
    ? refreshCatalogGear(record, profiles) : record
  try {
    if (!storage) return 'Equipment updated for this session only.'
    if (blocked.sample || blocked.roster) return unsafeSave
    const sample = readSample(storage)
    const { saved: roster, unsafe } = readRoster(storage)
    if (unsafe) return unsafeSave
    const updated = refresh(sample)
    if (updated !== sample) {
      if (versions?.has(sampleVersion) && changed(versions, sampleVersion, sample)) return conflict
      const serialized = JSON.stringify({ ...sample, inventory: updated.inventory })
      storage.setItem(storageKey, serialized)
      if (versions?.has(sampleVersion)) versions.set(sampleVersion, serialized)
    }
    if (!roster) return
    const characters = roster.characters.map(refresh)
    const updates = characters.filter((record, i) => record !== roster.characters[i])
    if (updates.length) {
      if (characters.some((record, i) => record !== roster.characters[i] &&
        changed(versions, record.id, roster.characters[i]))) return conflict
      storage.setItem(createdKey, JSON.stringify({ ...roster, characters }))
      for (const record of updates) versions?.set(record.id, JSON.stringify(record))
    }
  } catch {
    return 'Equipment updated for this session. Could not save all catalog changes.'
  }
}

function restoreInitiativePlan(plan) {
  if (!plan || typeof plan !== 'object') return
  const { ready, before, target, delayed, replacesTurn } = plan
  return {
    ...(typeof before === 'string' && typeof target === 'string' && { before, target }),
    ...(delayed === true && { delayed }),
    ...(replacesTurn === true && { replacesTurn }),
    ...(ready && ['Attack', 'Move'].includes(ready.action) && typeof ready.trigger === 'string' &&
      { ready: { action: ready.action, trigger: ready.trigger, nextRound: !!ready.nextRound } }),
  }
}

// Migrate after capturing the original storage version. Old checks counted
// only whole ranks, so rounding up also adds one to a stored check total.
function restoreWholeRanks(character) {
  for (const skill of character.skills) {
    if (typeof skill.ranks !== 'number' || skill.ranks % 1 !== 0.5) continue
    skill.ranks = Math.ceil(skill.ranks)
    if (typeof skill.purchasedRanks === 'number') skill.purchasedRanks = Math.ceil(skill.purchasedRanks)
    const total = checkModifier(skill.total)
    if (total !== null) skill.total = signedModifier(total + 1)
  }
}

export function restoreCreatedCharacter(created) {
  for (const row of created.classes ?? []) {
    const path = deathclawPath(row)
    if (path) row.name = path.name
  }
  for (const row of created.advancementHistory ?? []) {
    const path = deathclawPath({ name: row.className })
    if (path) row.className = path.name
  }
  restoreWholeRanks(created)
  if (created.initiativePlan) created.initiativePlan = restoreInitiativePlan(created.initiativePlan)
  normalizeOrigin(created)
  for (const key of ['hp', 'actionPoints']) {
    if (typeof created[key] === 'string') created[key] = Number(created[key])
  }
  for (const [key, value] of Object.entries(created.temporary ?? {})) {
    if (typeof value === 'string') created.temporary[key] = Number(value)
  }
  const inventory = restoreInventory(created.inventory, [])
  return clearFatalAttack({ ...restorePassives(created), inventory, carriedWeight: carriedWeight(inventory),
    notebook: restoreNotebook(created.notebook),
    favoriteSkills: restoreFavorites(created.favoriteSkills),
    skillModifiers: created.skillModifiers ?? {} })
}

export function loadCharacter(storage) {
  return loadSheet(storage).character
}

export function loadSheet(storage) {
  const { saved, characters, unsafe } = readRoster(storage)
  const versions = new Map(characters.map(record => [record.id, JSON.stringify(record)]))
  const roster = characters.map(restoreCreatedCharacter)
  const active = roster.find(record => record.id === saved?.activeId) ?? roster[0]
  const { character, blocked } = active ? { character: active } : loadSample(storage, versions)
  // A transient read failure may have left defaults in memory. Do not let a
  // later successful read authorize replacing that key from this session.
  return { character, roster, versions, blocked: { ...blocked, roster: unsafe } }
}

function loadSample(storage, versions) {
  const character = structuredClone(sampleCharacter)
  character.skillModifiers = {}
  let inventory
  const blocked = {}
  try {
    const saved = readSample(storage)
    versions?.set(sampleVersion, JSON.stringify(saved))
    const progress = saved?.progression
    if (Number.isSafeInteger(progress?.xp) && progress.xp >= 0) character.xp = progress.xp
    if (progress?.level > character.level) {
      for (const key of progressionFields) if (key in progress) character[key] = progress[key]
    }
    inventory = saved?.inventory
    if (Number.isSafeInteger(saved?.initiativeCount)) {
      character.initiativeCount = saved.initiativeCount
      if (saved.initiativePlan) character.initiativePlan = restoreInitiativePlan(saved.initiativePlan)
      if (Number.isSafeInteger(saved.initiativeModifier)) character.initiativeModifier = saved.initiativeModifier
    }
    for (const key of ['workshop', 'salvaged', 'salvageCheck', 'salvageMessage', 'senseMutation']) {
      if (saved?.[key] !== undefined) character[key] = saved[key]
    }
    if ((saved?.workshop || saved?.salvaged) && progress?.saves) character.saves = progress.saves
    // At Rowan's original level only restore the recorded Wealth row. Other
    // unadvanced totals continue to follow the current sample defaults.
    const wealth = progress?.saves?.find(row => row[0] === 'Wealth')
    if (wealth && progress.level === sampleCharacter.level) {
      character.saves = character.saves.map(row => row[0] === 'Wealth' ? wealth : row)
    }
    if (Number.isSafeInteger(saved?.cyberneticAttachments)) character.cyberneticAttachments = saved.cyberneticAttachments
    if (saved?.abilityUses) character.abilityUses = saved.abilityUses
    if (saved?.hunterTraps) character.hunterTraps = saved.hunterTraps
    if (Array.isArray(saved?.conditions)) character.conditions = saved.conditions
    if (saved?.equipped && typeof saved.equipped === 'object') character.equipped = saved.equipped
    character.favoriteSkills = restoreFavorites(saved?.favoriteSkills)
    if (saved?.allegiances) character.allegiances = saved.allegiances
    if (saved?.injuryRecovery) character.injuryRecovery = saved.injuryRecovery
    character.notebook = restoreNotebook(saved?.notebook)
    character.skillModifiers = saved.skillModifiers ?? {}
    for (const key of editableFields) {
      if (typeof saved?.[key] === 'string' || typeof saved?.[key] === 'number') {
        applyCharacterEdit(character, key, String(saved[key]))
      }
    }
    for (const { key } of character.abilities) {
      const score = saved?.temporary?.[key]
      if (score != null) applyCharacterEdit(character, `temporary-${key}`, String(score))
    }
  } catch {
    blocked.sample = true
  }
  character.inventory = restoreInventory(inventory, character.inventory)
  character.carriedWeight = carriedWeight(character.inventory)
  restoreWholeRanks(character)
  character.skills = livingAnatomyRanks(character)
  return { character: clearFatalAttack(character), blocked }
}

export function saveCharacter(storage, character, others = [], blocked = {}, versions) {
  if (!storage) return unavailable
  try {
    if (character.created) {
      const { saved, characters: roster, unsafe } = readRoster(storage)
      if (blocked.roster || unsafe || !validCharacter(character) || others.some(ally => !validCharacter(ally))) return unsafeSave
      const changes = [character, ...others]
      if (new Set(changes.map(member => member.id)).size !== changes.length) return conflict
      for (const member of changes) {
        const index = roster.findIndex(record => record.id === member.id)
        // A previously saved member missing from storage is a deletion. A new
        // ally whose creation failed has neither a stored row nor a version.
        if (changed(versions, member.id, roster[index])) return conflict
        if (index !== -1) roster[index] = member
        else if (member === character || versions) roster.push(member)
        else return conflict
      }
      // Different tabs may have awarded the same wreck to different heroes.
      // Per-character versions alone cannot detect that conflict.
      const wrecks = roster.flatMap(member => member.salvaged?.map(row => wreckKey(row.name)) ?? [])
      if (new Set(wrecks).size !== wrecks.length) return conflict
      storage.setItem(createdKey, JSON.stringify({ ...saved, activeId: character.id, characters: roster }))
      for (const member of changes) versions?.set(member.id, JSON.stringify(member))
      return 'Saved.'
    }
    if (blocked.sample || !validResources(character)) return unsafeSave
    const saved = readSample(storage)
    if (changed(versions, sampleVersion, saved)) return conflict
    const fields = Object.fromEntries(editableFields.map(field => [field, character[field]]))
    const serialized = JSON.stringify({
      ...saved,
      ...fields,
      notebook: character.notebook,
      progression: Object.fromEntries(progressionFields.map(key => [key, character[key]])),
      temporary: character.temporary,
      inventory: character.inventory,
      equipped: character.equipped,
      conditions: character.conditions,
      workshop: character.workshop,
      hunterTraps: character.hunterTraps,
      salvaged: character.salvaged,
      salvageCheck: character.salvageCheck,
      salvageMessage: character.salvageMessage,
      senseMutation: character.senseMutation,
      cyberneticAttachments: character.cyberneticAttachments,
      abilityUses: character.abilityUses,
      initiativeCount: character.initiativeCount,
      initiativeModifier: character.initiativeModifier,
      initiativePlan: character.initiativePlan,
      skillModifiers: character.skillModifiers,
      favoriteSkills: character.favoriteSkills,
      allegiances: character.allegiances,
      injuryRecovery: character.injuryRecovery,
    })
    storage.setItem(storageKey, serialized)
    versions?.set(sampleVersion, serialized)
    return 'Saved.'
  } catch {
    return unavailable
  }
}
