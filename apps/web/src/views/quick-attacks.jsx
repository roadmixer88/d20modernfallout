import React, { useState } from 'react'
import { startingSpecies } from '../../../../packages/compendium/character-creation.js'
import { signedModifier } from '../../../../packages/rules/skill-check.js'
import { RollButton } from '../components/rolls.jsx'
import { equipmentLoadout, equipmentSelection } from '../equipment.js'
import { AttackOptions } from './attack-options.jsx'
import { pendingAttack } from '../../../../packages/rules/injury-recovery.js'
import { attackCheck, namedAttacks, Strike, weaponProfile, weaponRolls } from './attack-profiles.jsx'
import './quick-attacks.css'
import { combatActionBlock } from '../../../../packages/rules/total-defense.js'

export function QuickAttacks({ character, equipment, onRoll, onNavigate, combatChoices, onCombatChange }) {
  const [local, setLocal] = useState({})
  character = { ...character, combatChoices: onCombatChange ? combatChoices : local }
  onCombatChange ??= setLocal
  const [expanded, setExpanded] = useState(false)
  const species = startingSpecies.find(species => species.name === character.species)
  const { weapons, activeArmor, catalog } = equipment ?? equipmentLoadout(character)
  const combatLink = onNavigate && <button type="button" className="text-button quick-combat-link"
    onClick={() => onNavigate('combat', 'attack-setup')}>Open Combat</button>
  if (combatActionBlock(character)) {
    return <>
      <Strike {...{ character, species, activeArmor, onCombatChange }} profiles={[]} />
      {combatLink}
    </>
  }
  const attacks = namedAttacks(character, species, weapons)
  const profiles = attacks.map(weapon => weaponProfile(character, species, activeArmor, weapon))
  const { weaponIds, armorId } = equipmentSelection(character)
  const needsCatalog = character.inventory?.some(item =>
    item.catalogId && (item.id === armorId || weaponIds.includes(item.id)))
  const loading = needsCatalog && catalog?.status === 'loading'

  const strike = <Strike {...{ character, species, activeArmor, onRoll, onCombatChange, profiles }} />
  return <section className="quick-attacks" aria-labelledby="quick-attacks-heading">
    <div className="quick-attack-heading">
      <h3 id="quick-attacks-heading">Attacks</h3>
      {combatLink}
    </div>
    {loading && <p role="status">Loading equipped items…</p>}
    {needsCatalog && catalog?.status === 'error' && (
      <p>Some equipped items may be missing. <button type="button" onClick={catalog.retry}>Retry catalog</button></p>
    )}
    {(expanded ? profiles : profiles.slice(0, 2)).map(profile => (
      <div className="quick-attack" key={profile.weapon.inventoryId ?? profile.weapon.id}>
        <strong>{profile.weapon.name}</strong>
        <div className="quick-attack-actions">{weaponRolls(profile, character, onRoll, onCombatChange, true).actions}</div>
      </div>
    ))}
    {attacks.length > 2 && (
      <button type="button" className="text-button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? 'Show fewer attacks' : 'Show all attacks'}
      </button>
    )}
    {!attacks.length && !loading && !pendingAttack(character) && <>
      <div className="quick-attack-actions">{character.combat.map(([type, recorded]) => {
        const attack = attackCheck(character, species, activeArmor, type, recorded)
        return <RollButton key={type} onRoll={onRoll} label={`${type} attack`} {...attack}>
          {type} {signedModifier(attack.modifier)}
        </RollButton>
      })}</div>
      <button type="button" className="text-button" onClick={() => onNavigate('gear')}>Equip in Gear</button>
    </>}
    {onRoll ? <AttackOptions {...{ character, onCombatChange, attacks, species }}>{strike}</AttackOptions> : strike}
  </section>
}
