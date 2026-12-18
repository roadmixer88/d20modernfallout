import { inventoryProfiles } from '../../../packages/compendium/inventory-profiles.js'
import { firearmProfile } from '../../../packages/compendium/pl7-firearms.js'
import { gravityProfile } from '../../../packages/compendium/gravity-weapons.js'
import { hasProficiency } from '../../../packages/rules/passives.js'
import { startingSpecies } from '../../../packages/compendium/character-creation.js'
import { STARTING_GEAR_ITEMS } from '../../../packages/compendium/starting-equipment.js'
import { armorCheckPenalty } from '../../../packages/rules/passive-combat.js'
import { weaponRestriction } from '../../../packages/rules/weapon-restrictions.js'
import { eligibleWeapon, matchingCaliber } from '../../../packages/rules/future-ammo.js'
import { armorFitting, armorProtection } from '../../../packages/rules/armor-fitting.js'
import { prototypeProfile } from '../../../packages/rules/prototype-armor.js'

const campaign = inventoryProfiles().filter(item => ['armor', 'weapon'].includes(item.stockUnit))
const startingWeapons = Object.values(STARTING_GEAR_ITEMS).filter(item => item.attackType)
const nameKey = name => name?.trim().toLowerCase()

// Fill gaps in old saves without replacing their attack modifiers, damage or identity.
export function withWeaponStats(attack) {
  return mergeWeaponStats(attack, startingWeapons.find(w => nameKey(w.name) === nameKey(attack.name)))
}

function mergeWeaponStats(attack, source) {
  if (!source) return attack
  const updated = { ...attack }
  for (const field of ['attackType', 'size', 'rangeIncrementFeet', 'rateOfFire', 'weaponGroup', 'damageType', 'magazineType', 'ammunition']) {
    if (source[field] != null && updated[field] == null) {
      const label = field === 'size' ? 'Size' : field === 'attackType' ? 'Range' : null
      const saved = label && attack.details?.find(([key]) => key === label)?.[1]
      updated[field] = saved || source[field]
    }
  }
  return updated
}

function isLinked(item, profile) {
  return Boolean((item.equipment && item.equipment === profile.id) || (item.id && item.id === profile.inventoryId))
}

export function equipmentSelection(character, inventory = character.inventory) {
  const owned = (inventory ?? []).filter(item => item.quantity !== 0 && item.id && item.carryStatus !== 'stored')
  const saved = character.equipped
  const weaponIds = Array.isArray(saved?.weaponIds)
    ? owned.filter(item => saved.weaponIds.includes(item.id)).map(item => item.id)
    : owned.filter(item => character.attacks?.some(attack => isLinked(item, attack))).map(item => item.id)
  const armorId = saved
    ? owned.find(item => item.id === saved.armorId)?.id
    : owned.find(item => character.armor?.some(armor => isLinked(item, armor)))?.id
  return { weaponIds, armorId: armorId ?? null }
}

export function equipmentLoadout(character, catalogItems = []) {
  const selected = equipmentSelection(character)
  const catalog = new Map([...campaign, ...catalogItems].map(profile => [profile.id, profile]))
  // New homebrew must never turn unrelated free-form inventory into armor by name.
  const recognizedArmor = [...catalog.values()].filter(item => item.stockUnit === 'armor' && !item.id.startsWith('homebrew.'))
  const species = startingSpecies.find(item => item.name === character.species)
  const weapons = []
  const armor = []
  for (const item of character.inventory ?? []) {
    if (item.scratchArmor || item.stockType || item.stockUnit === 'finished-dose' || item.stockUnit === 'item') continue
    const record = firearmProfile(item) ?? gravityProfile(item.prototypeWeapon) ?? item.customEquipment ?? catalog.get(item.catalogId)
    if (!record && item.catalogId?.startsWith('homebrew.')) continue
    const legacyArmor = character.armor?.find(armor => isLinked(item, armor))
    const armorProfile = record?.stockUnit === 'armor' ? record
      : !item.customEquipment && recognizedArmor.find(profile => nameKey(profile.name) === nameKey(item.name))
    if (armorProfile) {
      const { blocked, fitting } = armorFitting(species?.name, armorProfile, item)
      const profile = fitting?.stripped ? { ...armorProfile, strengthBonus: 0 }
        : prototypeProfile(armorProfile, item, parseInt(character.play?.find(([key]) => key === 'Speed')?.[1], 10))
      armor.push({ item, profile, baseProfile: armorProfile, legacyId: legacyArmor?.id, blocked, fitting,
        equipped: !blocked && selected.armorId === item.id })
      continue
    }
    const legacy = character.attacks?.find(attack => isLinked(item, attack))
    const source = record?.stockUnit === 'weapon' ? { attackType: 'Ranged', ...record }
      : startingWeapons.find(weapon => (weapon.catalogId && weapon.catalogId === item.catalogId)
        || nameKey(weapon.name) === nameKey(item.name))
    const profile = legacy ? (source ? mergeWeaponStats(legacy, source) : withWeaponStats(legacy)) : source
    if (!profile) continue
    const incompatible = item.futureLoad && (!eligibleWeapon(item, profile) || !matchingCaliber(item, profile, item.futureLoad))
    const blocked = incompatible ? 'Weapon profile changed. Unload special rounds before firing.' : weaponRestriction(species, profile)
    weapons.push({ item, profile, legacyId: legacy?.id, blocked, equipped: !blocked && selected.weaponIds.includes(item.id) })
  }

  const worn = armor.find(entry => entry.equipped)
  return { weapons, armor, activeArmor: worn ? armorEffects(character, worn) : null }
}

function armorEffects(character, { item, profile, legacyId, fitting }) {
  const legacyArmor = character.armor?.find(armor => armor.id === legacyId)
  const proficient = Boolean(hasProficiency(character, profile.proficiency)
    || legacyArmor?.details?.some(([label, value]) => label === 'Proficient' && value === 'Yes'))
  const powered = profile.category === 'powered'
  const protection = fitting?.stripped ? {} : armorProtection(profile)
  const matchingHelmet = Boolean(protection.helmetBonus && item.matchingHelmet === true)
  const poweredPenalty = powered && !proficient ? -4 : 0
  const basePenalty = poweredPenalty || (!proficient || powered ? profile.armorPenalty : 0)
  return {
    ...profile,
    fitting,
    matchingHelmet,
    ...(matchingHelmet || protection.electricalBonus ? protection : {}),
    id: item.id, legacyId, name: item.name, proficient, powered,
    equipmentBonus: proficient ? profile.equipmentBonus : profile.nonproficientBonus,
    armorPenalty: armorCheckPenalty(character, basePenalty - (fitting?.deathclaw ? 2 : 0)),
    attackPenalty: poweredPenalty,
    abilityScorePenalty: poweredPenalty,
    strengthScoreBonus: proficient ? profile.strengthBonus : 0,
  }
}
