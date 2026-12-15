import { livingAnatomyRanks, restorePassives } from '../../../packages/rules/passives.js'
import { sampleCharacter } from './sample.js'
import { restoreNotebook } from './notebook.js'
import { carriedWeight, refreshCatalogGear, restoreInventory } from './character-inventory.js'

const storageKey = 'd20-modern-fallout-rowan-v1'
const createdKey = 'd20-modern-fallout-created-v1'
const editableFields = ['name', 'player', 'occupation', 'appearance', 'hp', 'actionPoints', 'notes']
const progressionFields = ['classBonuses', 'level', 'effectiveLevel', 'xp', 'abilities', 'classes', 'play', 'saves', 'combat',
  'rankCaps', 'skills', 'feats', 'talents', 'specialAbilities', 'advancementHistory', 'languages',
  'mutationHistoryIncomplete', 'mutationPoints', 'mutations', 'drawbacks']

function restoreFavorites(names) {
  return Array.isArray(names) ? [...new Set(names.filter(name => typeof name === 'string' && name.trim()))] : []
}

function restoreSkillModifiers(saved) {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {}
  return Object.fromEntries(Object.entries(saved).flatMap(([id, entries]) => {
    if (!Array.isArray(entries)) return []
    const valid = entries.filter(entry => typeof entry?.source === 'string'
      && entry.source.trim() && Number.isSafeInteger(entry.amount))
    return [[id, valid.map(({ source, amount }) => ({ source, amount }))]]
  }))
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

function validCharacter(record) {
  return record?.created === true && typeof record.id === 'string' && Array.isArray(record.abilities)
    && Array.isArray(record.classes) && Array.isArray(record.inventory)
}

function normalizeOrigin(character) {
  // Normalize only structured origin fields in older rosters, never player text.
  if (character.background === 'Outsider') character.background = 'Wastelander'
  if (character.startingGear?.packageName === 'Outsider') character.startingGear.packageName = 'Wastelander'
  return character
}

function createdSave(storage) {
  try {
    const save = JSON.parse(storage?.getItem(createdKey) ?? 'null')
    const characters = Array.isArray(save?.characters) ? save.characters.filter(validCharacter).map(normalizeOrigin) : []
    return { activeId: save?.activeId, characters }
  } catch {
    return { characters: [] }
  }
}

export function savedCharacters(storage) {
  return createdSave(storage).characters.map(restoreCreatedCharacter)
}

export function removeSavedCharacter(storage, id, roster) {
  const index = roster.findIndex(record => record.created && record.id === id)
  const conflict = { error: 'The saved roster changed. Reload the sheet and check the selected character before removing it.' }
  if (index < 0 || roster.some((record, i) => i !== index && record.id === id)) return conflict
  let remaining = roster.filter(record => record.id !== id)
  const nextIndex = Math.min(index, remaining.length - 1)
  if (storage) {
    try {
      // Read the latest records so deleting one sheet cannot overwrite changes to another.
      const saved = JSON.parse(storage.getItem(createdKey) ?? 'null')
      if (!Array.isArray(saved?.characters) || saved.characters.length !== roster.length ||
        saved.characters.some((record, i) => !validCharacter(record) || record.id !== roster[i].id)) return conflict
      saved.characters.splice(index, 1)
      saved.activeId = saved.characters[nextIndex]?.id ?? null
      remaining = saved.characters.map(normalizeOrigin).map(restoreCreatedCharacter)
      storage.setItem(createdKey, JSON.stringify(saved))
    } catch {
      return { error: 'Could not remove the character. Check browser storage and try again.' }
    }
  }
  return { roster: remaining, character: remaining[nextIndex] ?? loadSample(storage) }
}

// Apply only catalog changes to the latest stored rows. Saving each roster
// member through saveCharacter would also switch the active character.
export function refreshStoredGear(storage, profiles) {
  const refresh = record => Array.isArray(record?.inventory) && record.inventory.every(row => row?.name)
    ? refreshCatalogGear(record, profiles) : record
  try {
    if (!storage) return 'Equipment updated for this session only.'
    const sample = JSON.parse(storage.getItem(storageKey) ?? 'null')
    const updated = refresh(sample)
    if (updated !== sample) storage.setItem(storageKey, JSON.stringify({ ...sample, inventory: updated.inventory }))
    const roster = JSON.parse(storage.getItem(createdKey) ?? 'null')
    if (!Array.isArray(roster?.characters)) return
    const characters = roster.characters.map(refresh)
    if (characters.some((record, i) => record !== roster.characters[i])) {
      storage.setItem(createdKey, JSON.stringify({ ...roster, characters }))
    }
  } catch {
    return 'Equipment updated for this session. Could not save all catalog changes.'
  }
}

function restoreCreatedCharacter(created) {
  const inventory = restoreInventory(created.inventory, [])
  return { ...restorePassives(created), inventory, carriedWeight: carriedWeight(inventory),
    notebook: restoreNotebook(created.notebook),
    favoriteSkills: restoreFavorites(created.favoriteSkills),
    skillModifiers: restoreSkillModifiers(created.skillModifiers) }
}

export function loadCharacter(storage) {
  const { activeId, characters } = createdSave(storage)
  const created = characters.find(record => record.id === activeId) ?? characters[0]
  return created ? restoreCreatedCharacter(created) : loadSample(storage)
}

function loadSample(storage) {
  const character = structuredClone(sampleCharacter)
  character.skillModifiers = {}
  let inventory
  try {
    const saved = JSON.parse(storage?.getItem(storageKey) ?? 'null')
    const progress = saved?.progression
    if (Number.isSafeInteger(progress?.xp) && progress.xp >= 0) character.xp = progress.xp
    if (Number.isInteger(progress?.level) && progress.level > character.level &&
      ['abilities', 'classes', 'play', 'saves', 'combat', 'skills', 'feats', 'talents', 'specialAbilities',
        'advancementHistory'].every(key => Array.isArray(progress[key]))) {
      for (const key of progressionFields) if (key in progress) character[key] = progress[key]
    }
    inventory = saved?.inventory
    if (Number.isSafeInteger(saved?.initiativeCount)) character.initiativeCount = saved.initiativeCount
    if (saved?.abilityUses) character.abilityUses = saved.abilityUses
    if (Array.isArray(saved?.conditions)) character.conditions = saved.conditions
    if (saved?.equipped && typeof saved.equipped === 'object') character.equipped = saved.equipped
    character.favoriteSkills = restoreFavorites(saved?.favoriteSkills)
    character.notebook = restoreNotebook(saved?.notebook)
    character.skillModifiers = restoreSkillModifiers(saved?.skillModifiers)
    for (const key of editableFields) {
      if (typeof saved?.[key] === 'string' || typeof saved?.[key] === 'number') {
        applyCharacterEdit(character, key, String(saved[key]))
      }
    }
    for (const { key } of character.abilities) {
      const score = saved?.temporary?.[key]
      if (typeof score === 'number') applyCharacterEdit(character, `temporary-${key}`, String(score))
    }
  } catch {
    // Keep the sample usable when storage is unavailable.
  }
  character.inventory = restoreInventory(inventory, character.inventory)
  character.carriedWeight = carriedWeight(character.inventory)
  character.skills = livingAnatomyRanks(character)
  return character
}

export function saveCharacter(storage, character, others = []) {
  if (!storage) return 'Saved for this session. Browser storage is unavailable.'
  try {
    if (character.created) {
      const roster = createdSave(storage).characters
      const index = roster.findIndex(record => record.id === character.id)
      if (index === -1) roster.push(character)
      else roster[index] = character
      for (const ally of others) {
        const position = roster.findIndex(record => record.id === ally.id)
        if (position !== -1) roster[position] = ally
      }
      storage.setItem(createdKey, JSON.stringify({ activeId: character.id, characters: roster }))
      return 'Saved.'
    }
    const fields = Object.fromEntries(editableFields.map(field => [field, character[field]]))
    storage.setItem(storageKey, JSON.stringify({
      ...fields,
      notebook: character.notebook,
      progression: Object.fromEntries(progressionFields.map(key => [key, character[key]])),
      temporary: character.temporary,
      inventory: character.inventory,
      equipped: character.equipped,
      conditions: character.conditions,
      abilityUses: character.abilityUses,
      initiativeCount: character.initiativeCount,
      skillModifiers: character.skillModifiers,
      favoriteSkills: character.favoriteSkills,
    }))
    return 'Saved.'
  } catch {
    return 'Saved for this session. Browser storage is unavailable.'
  }
}
