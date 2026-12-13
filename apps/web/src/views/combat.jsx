import React, { useState } from 'react'
import { useCatalog } from '../catalog.js'
import { Disclosure } from '../components/disclosure.jsx'
import { RollButton } from '../components/rolls.jsx'
import { Breakdown, Total } from '../components/totals.jsx'
import { startingSpecies } from '../../../../packages/compendium/character-creation.js'
import { getAbilityCheck } from '../../../../packages/rules/ability-check.js'
import { conditionRows, d20ConditionRows } from '../../../../packages/rules/conditions.js'
import { checkModifier, diceFormula } from '../../../../packages/rules/dice.js'
import { signedModifier } from '../../../../packages/rules/skill-check.js'
import { equipmentLoadout, equipmentSelection } from '../equipment.js'
import { Damage } from './damage.jsx'
import './quick-attacks.css'

const abilityForAttack = { Melee: 'STR', Ranged: 'DEX', Grapple: 'STR' }
const sizes = ['tiny', 'small', 'medium', 'large', 'huge']

const typeTarget = (roll, type) => `${roll}.${type.toLowerCase()}.roll`
const namedTarget = (roll, id) => `${roll}.named.${id}.roll`

function attackCheck(character, species, activeArmor, type, recorded, recordedRows, attackId) {
  const stat = character.combat.find(([label]) => label === type)
  const base = checkModifier(recorded ?? stat?.[1])
  if (base === null) return { modifier: null, rows: [] }

  const ability = getAbilityCheck(character, abilityForAttack[type], activeArmor)
  const bab = checkModifier(character.saves.find(([label]) => label === 'Base Attack Bonus')?.[1])
  const rows = (recordedRows ?? (base === checkModifier(stat?.[1]) ? stat?.[2] : undefined))
    ?.filter(([, value]) => checkModifier(value) !== null) ?? []
  if (!rows.length && ability.base !== null && bab !== null) {
    rows.push(['Base Attack Bonus', bab], ability.rows[0])
    const size = species?.sizeConsequences?.[type === 'Grapple' ? 'grapple' : 'attack']
    if (size) rows.push(['Size modifier', size])
  }
  const unexplained = base - rows.reduce((total, [, value]) => total + checkModifier(value), 0)
  if (unexplained || !rows.length) rows.push([rows.length ? 'Other recorded attack modifiers' : 'Recorded attack modifier', unexplained])
  rows.push(...ability.rows.slice(1))
  const armorPenalty = activeArmor?.attackPenalty ?? 0
  if (armorPenalty) rows.push([`Armor attack penalty (${activeArmor.name})`, armorPenalty])
  const targets = ['stat.base-attack', 'attack.roll']
  if (type) targets.push(typeTarget('attack', type))
  if (attackId) targets.push(namedTarget('attack', attackId))
  const conditions = d20ConditionRows(character, targets)
  rows.push(...conditions)
  return { modifier: base + (ability.adjustment ?? 0) + armorPenalty + conditions.reduce((sum, [, amount]) => sum + amount, 0), rows }
}

function liveCombatStat(stat, attack) {
  return attack.modifier !== checkModifier(stat[1])
    ? [stat[0], signedModifier(attack.modifier), attack.rows.map(([label, value], index) => [label, signedModifier(checkModifier(value)), index])]
    : stat
}

function inventoryAttacks(weapons, species) {
  if (species?.weaponsAllowed === false) return []
  return weapons.map(({ item, profile, legacyId }) => {
    const { attackType = 'Ranged', damage, damageType, proficiency, critical, size } = profile
    const weaponSize = sizes.indexOf(size?.toLowerCase())
    const characterSize = sizes.indexOf(species?.size ?? 'medium')
    const twoHanded = attackType === 'Melee' && weaponSize > characterSize
    return {
      attackType, damage, proficiency,
      damageAbility: attackType === 'Melee' ? 'STR' : undefined, twoHanded,
      summary: damage ? `${damage} base damage` : 'Damage unavailable',
      details: [['Attack type', attackType], ['Base damage', damage], ['Damage type', damageType],
        ['Critical threat', critical], ['Proficiency', proficiency]],
      ...profile,
      id: legacyId ?? item.equipment ?? `inventory-${item.id}`, name: item.name, source: sourceLabel(profile.source),
    }
  })
}

function sourceLabel(source) {
  if (!source || typeof source === 'string') return source
  return source.pdfPages?.length ? `${source.file} · PDF p. ${source.pdfPages.join(', ')}` : source.file
}

function naturalAttacks(species) {
  return (species?.naturalAttacks ?? []).map(({ form, damage, threatRange }) => ({
    id: `natural-${form.replaceAll(' ', '-')}`, name: form[0].toUpperCase() + form.slice(1), attackType: 'Melee',
    damage, damageAbility: 'STR', summary: `${damage} base damage`,
    details: [['Attack type', 'Natural melee'], ['Critical threat', threatRange.join('–')]],
    source: `${species.sourcePdf} · PDF p. ${species.source.pdfPages.join(', ')}`,
  }))
}

function damageCheck(character, activeArmor, weapon, type, damage) {
  const ability = weapon.damageAbility && getAbilityCheck(character, weapon.damageAbility, activeArmor)
  const legacyStrength = !weapon.damage && type === 'Melee' ? getAbilityCheck(character, 'STR', activeArmor) : undefined
  const rows = ability ? [...ability.rows] : legacyStrength?.rows.slice(1) ?? []
  let modifier = ability ? ability.modifier : legacyStrength?.adjustment ?? 0
  if (weapon.twoHanded && modifier > 0) {
    const bonus = Math.floor(modifier / 2)
    rows.push(['Two-handed Strength bonus', bonus])
    modifier += bonus
  }
  if (type === 'Melee' && character.specialAbilities?.some(({ name }) => name === 'Heavy Handed')) {
    rows.push(['Heavy Handed', 2])
    if (modifier !== null) modifier += 2
  }
  const targets = ['roll.all', 'damage.roll', namedTarget('damage', weapon.id)]
  if (type) targets.push(typeTarget('damage', type))
  const conditions = conditionRows(character, targets)
  if (diceFormula(damage)?.sides === 20) {
    const custom = character.conditions?.filter(condition => condition.kind === 'custom')
    conditions.push(...conditionRows({ conditions: custom }, ['roll.d20']))
  }
  rows.push(...conditions)
  if (modifier !== null) modifier += conditions.reduce((sum, [, amount]) => sum + amount, 0)
  return { modifier, rows }
}

function damageFormula(damage, modifier) {
  const formula = diceFormula(damage)
  if (!formula || modifier === null) return 'unavailable'
  const total = formula.adjustment + modifier
  return `${formula.count}d${formula.sides}${total ? signedModifier(total) : ''}`
}

function weaponRolls(character, species, activeArmor, weapon, onRoll, showTotals = false) {
  const range = weapon.details?.find(([label]) => label === 'Range')?.[1]
  const type = weapon.attackType ?? (range === 'Melee' || range === 'Ranged' ? range : undefined)
  const summary = weapon.summary ?? ''
  const attackBonus = weapon.attackModifier ?? summary.match(/([+−-]?\d+)\s+attack\b/i)?.[1]
  const damage = weapon.damage ?? summary.match(/(\d*d\d+(?:\s*[+−-]\s*\d+)?)\s+damage\b/i)?.[1]
  const attack = attackCheck(character, species, activeArmor, type, attackBonus, weapon.attackRows, weapon.id)
  if (weapon.proficiency && character.created && !character.feats?.some(feat => feat.name === weapon.proficiency)) {
    attack.rows.push(['Weapon nonproficiency', -4])
    if (attack.modifier !== null) attack.modifier -= 4
  }
  const damageRoll = damageCheck(character, activeArmor, weapon, type, damage)
  const attackTotal = signedModifier(attack.modifier)
  const damageTotal = damageFormula(damage, damageRoll.modifier)
  const actions = onRoll && <>
    <RollButton onRoll={onRoll} label={`${weapon.name} attack`} {...attack}>
      {showTotals ? `Attack ${attackTotal}` : 'Attack'}
    </RollButton>
    <RollButton onRoll={onRoll} label={`${weapon.name} damage`} dice={damage ?? null}
      {...damageRoll} minimum={1}>
      {showTotals ? `Damage ${damageTotal}` : 'Damage'}
    </RollButton>
  </>
  const critical = summary.split(' · ').find(part => part.includes('critical'))
  return { actions, summary: [`${attackTotal} attack`, `Damage ${damageTotal}`, critical].filter(Boolean).join(' · ') }
}

function namedAttacks(character, species, weapons, includeUnequipped = false) {
  const linkedIds = new Set(weapons.flatMap(({ item, profile }) => [item.equipment, profile.id]).filter(Boolean))
  const standalone = character.attacks.filter(attack => !linkedIds.has(attack.id) && !attack.inventoryId && !attack.catalogId)
  const selected = includeUnequipped ? weapons : weapons.filter(entry => entry.equipped)
  return [...standalone, ...naturalAttacks(species), ...inventoryAttacks(selected, species)]
}

export function combatConditionTargets(character, equipment = equipmentLoadout(character)) {
  const species = startingSpecies.find(species => species.name === character.species)
  // Retain options for owned items even while unequipped. Rolls still use only the active loadout.
  const attacks = namedAttacks(character, species, equipment.weapons, true)
  const targets = character.combat.flatMap(([type]) => [
    { group: 'Combat', label: `${type} attacks`, target: typeTarget('attack', type) },
    ...(type === 'Grapple' ? [] : [{ group: 'Combat', label: `${type} damage`, target: typeTarget('damage', type) }]),
  ])
  for (const { id, name } of attacks) {
    const label = attacks.some(other => other.name === name && other.id !== id) ? `${name} (${id})` : name
    for (const roll of ['attack', 'damage']) {
      targets.push({ group: 'Individual attacks', label: `${label} ${roll}`, target: namedTarget(roll, id) })
    }
  }
  return targets
}

export function QuickAttacks({ character, equipment, onRoll, onNavigate }) {
  const [expanded, setExpanded] = useState(false)
  const species = startingSpecies.find(species => species.name === character.species)
  const { weapons, activeArmor, catalog } = equipment ?? equipmentLoadout(character)
  const attacks = namedAttacks(character, species, weapons)
  const { weaponIds, armorId } = equipmentSelection(character)
  const needsCatalog = character.inventory?.some(item =>
    item.catalogId && (item.id === armorId || weaponIds.includes(item.id)))
  const loading = needsCatalog && catalog?.status === 'loading'

  return <section className="quick-attacks" aria-labelledby="quick-attacks-heading">
    <h3 id="quick-attacks-heading">Attacks</h3>
    {loading && <p role="status">Loading equipped items…</p>}
    {needsCatalog && catalog?.status === 'error' && (
      <p>Some equipped items may be missing. <button type="button" onClick={catalog.retry}>Retry catalog</button></p>
    )}
    {(expanded ? attacks : attacks.slice(0, 2)).map(weapon => (
      <div className="quick-attack" key={weapon.id}>
        <strong>{weapon.name}</strong>
        <div className="quick-attack-actions">{weaponRolls(character, species, activeArmor, weapon, onRoll, true).actions}</div>
      </div>
    ))}
    {attacks.length > 2 && (
      <button type="button" className="text-button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? 'Show fewer attacks' : 'Show all attacks'}
      </button>
    )}
    {!attacks.length && !loading && <>
      <div className="quick-attack-actions">{character.combat.map(([type, recorded]) => {
        const attack = attackCheck(character, species, activeArmor, type, recorded)
        return <RollButton key={type} onRoll={onRoll} label={`${type} attack`} {...attack}>
          {type} {signedModifier(attack.modifier)}
        </RollButton>
      })}</div>
      <button type="button" className="text-button" onClick={() => onNavigate('gear')}>Equip in Gear</button>
    </>}
  </section>
}

function ActiveArmor({ activeArmor, profile }) {
  const { id, legacyId, name, equipmentBonus, proficient, armorPenalty, attackPenalty,
    maxDexBonus, speedFeet, weightLb, dr, source } = activeArmor
  const activeRows = [
    ['Equipment bonus', equipmentBonus == null ? null : signedModifier(equipmentBonus)],
    ['Proficient', proficient ? 'Yes' : 'No'],
    ['Armor penalty', armorPenalty == null ? null : signedModifier(armorPenalty)],
    ['Max Dex', maxDexBonus],
    ['Speed', speedFeet == null ? null : `${speedFeet} ft`],
  ]
  if (attackPenalty) activeRows.push(['Attack penalty', signedModifier(attackPenalty)])
  if (dr != null) activeRows.push(['Damage reduction', dr])
  if (weightLb != null) activeRows.push(['Weight', `${weightLb} lb`])
  const overridden = new Set(activeRows.map(([label]) => label))
  const details = (profile?.details ?? []).filter(([label]) => !overridden.has(label))
  const type = activeArmor.type ?? activeArmor.category
  if (type && !details.some(([label]) => label === 'Type')) details.unshift(['Type', type])
  return <Disclosure id={`equipment-${legacyId ?? `inventory-${id}`}`} label={name}
    summary={equipmentBonus == null ? 'Equipped' : `${signedModifier(equipmentBonus)} equipment bonus`}>
    <Breakdown rows={[...activeRows, ...details]} source={sourceLabel(source)} />
  </Disclosure>
}

export function Combat({ character, onRoll, loadCatalog, equipment, onDamageChange }) {
  const species = startingSpecies.find(species => species.name === character.species)
  const fallbackCatalog = useCatalog(equipment ? undefined : loadCatalog)
  const { weapons, armor, activeArmor, catalog = fallbackCatalog } = equipment ?? equipmentLoadout(character, fallbackCatalog.items)
  const attacks = namedAttacks(character, species, weapons)
  const armorProfile = character.armor?.find(({ id }) => id === activeArmor?.legacyId)
    ?? armor.find(({ item }) => item.id === activeArmor?.id)?.profile
  return (
    <section className="panel" aria-labelledby="section-heading">
      <h2 id="section-heading" tabIndex={-1}>Combat</h2>
      <div className="stats">{character.combat.map(stat => {
        const [type, recorded] = stat
        const attack = attackCheck(character, species, activeArmor, type, recorded)
        const actions = onRoll && <RollButton onRoll={onRoll} label={`${type} attack`} {...attack} />
        return <Total key={type} stat={liveCombatStat(stat, attack)} actions={actions} />
      })}</div>
      <h3 id="attacks" tabIndex={-1}>Attacks and weapons</h3>
      {attacks.length ? attacks.map(weapon => (
        <Disclosure key={weapon.id} id={`equipment-${weapon.id}`} label={weapon.name}
          {...weaponRolls(character, species, activeArmor, weapon, onRoll)}>
          <Breakdown rows={weapon.details ?? []} source={weapon.source} />
        </Disclosure>
      )) : <p>None recorded.</p>}
      {loadCatalog && catalog.status === 'loading' && <p role="status">Loading inventory equipment…</p>}
      {loadCatalog && catalog.status === 'error' && (
        <p>Inventory equipment unavailable. <button type="button" onClick={catalog.retry}>Retry catalog</button></p>
      )}
      <h3 id="armor" tabIndex={-1}>Armor and protective items</h3>
      {activeArmor ? <ActiveArmor activeArmor={activeArmor} profile={armorProfile} /> : <p>No armor equipped.</p>}
      {onDamageChange && <Damage character={character} activeArmor={activeArmor} onDamageChange={onDamageChange} />}
    </section>
  )
}
