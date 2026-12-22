import { deathclawPath } from '../compendium/deathclaw-paths.js'
import { classRequirements } from '../compendium/class-entry.js'

const slug = value => String(value ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const id = entry => entry.id?.split('.').at(-1)
const nameOf = entry => typeof entry === 'string' ? entry : entry.name ?? ''

function has(entries, name) {
  const target = slug(name)
  return entries?.some(item => id(item) === target ||
    slug(nameOf(item).replace(/\s+\(.+\)$/, '')) === target) ?? false
}

const threshold = (label, current, amount) => ({
  label: label + ' · current ' + (current ?? 'unknown'),
  met: Number.isFinite(current) && current >= amount,
})

// Core PDF pp. 40–42, 165–166. Check entry before adding this class's row,
// ranks or awards. Continuing a class does not repeat its entry checks.
export function classEntry(character, state, option, facts = {}) {
  const { hero, continuing } = option
  const skills = character.skills ?? []
  function external(key, label, known) {
    if (typeof known === 'boolean') return { label, met: known }
    return { key, label, met: facts[key] === true ? true : null }
  }
  function match(key, label, value, required) {
    return external(key, label, value ? slug(value) === slug(required) : null)
  }
  function check({ kind, names, name, amount, other }) {
    switch (kind) {
      case 'attack':
        return threshold('Base attack bonus +' + amount, state.current?.attack, amount)
      case 'skill':
      case 'perform': {
        const options = names?.map(slug)
        const eligible = skills.filter(entry => {
          const key = id(entry) ?? slug(entry.name)
          return kind === 'perform' ? key.startsWith('perform-') : options.includes(key)
        })
        const highest = Math.max(0, ...eligible.map(s => s.ranks ?? 0))
        const label = names?.join(' or ') ?? 'Perform (any specialty)'
        return threshold(label + ' ' + amount + ' ranks', highest, amount)
      }
      case 'totalRanks':
        return threshold(amount + ' total skill ranks', skills.reduce((sum, s) => sum + (s.ranks ?? 0), 0), amount)
      case 'feats':
      case 'talents':
      case 'specialAbilities':
        return { label: name, met: has(character[kind], name) }
      case 'talentCount':
        return threshold(amount + ' ' + name, names.filter(n => has(character.talents, n)).length, amount)
      case 'species':
        return match('species', 'Species · ' + name, character.species, name)
      case 'background':
        if (character.species && character.species !== 'Human') return { label: name + ' background', met: false }
        return match('background', name + ' background', character.background, name)
      case 'exclusivePath':
        return { label: 'No levels in ' + other.name,
          met: !character.classes?.some(row => row.levels > 0 && deathclawPath(row)?.id === other.id) }
      case 'allegiance': {
        // Allegiances are free text. A faction's name alone cannot establish
        // that it is primary or that it qualifies in this campaign.
        const allegiance = character.primaryAllegiance
        const recorded = character.allegiances?.map(nameOf).filter(n => n.trim())
        const label = 'Primary allegiance to ' + name
        const display = allegiance || recorded?.join(', ')
        return external('primaryAllegiance', display ? label + ' · ' + display : label,
          !display && recorded ? false : null)
      }
      case 'localCode':
        return external('localCode', 'Adopt a locally accepted code of law', character.localCodeAccepted)
      case 'mutationCount': {
        const count = character.mutations?.length
        return count == null ? external('mutationCount', 'At least two mutations')
          : threshold('At least two mutations', count, 2)
      }
      case 'mutationCost': {
        // MP spent on mutations is separate from the remaining MP balance.
        const costs = character.mutations?.map(m => m.mutationPointCost ?? m.mp ?? m.cost)
        const label = 'Mutations totaling at least 8 MP'
        return costs?.every(Number.isFinite)
          ? threshold(label, costs.reduce((sum, cost) => sum + cost, 0), 8) : external('mutationCost', label)
      }
      default:
        return { label: 'Entry requirements unavailable', met: false }
    }
  }

  const checks = hero.basic || continuing ? [] : classRequirements(hero).map(check)
  if (hero.id === 'apocalypse.class.evolutionary') {
    checks.push(external('mutationsEnabled', 'Mutation options enabled', character.mutationsEnabled))
  }
  return { checks, eligible: checks.every(item => item.met === true) }
}
