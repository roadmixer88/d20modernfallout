import { dealsHitPointDamage } from './mutation-damage.js'

// D20 Future PDF pp. 201–210 and d20 Apocalypse PDF pp. 39–55, 95–96.
// The published descriptions contain the campaign-adjudicated MP costs.
// A development's exchange allowance never draws on the character's MP bank.
const conflicts = [
  ['Acidic Saliva', 'Venomous Bite'], ['Tail', 'Prehensile Tail'],
  ['Pheromone Attraction', 'Pheromone Repulsion'], ['Skeletal Reinforcement', 'Brittle Bones'],
  ['Ultra Immune System', 'Weak Immune System'],
  ['Scaly Armor', 'Exoskeleton'], ['Scaly Armor', 'Chitin'], ['Exoskeleton', 'Scaly Skin'],
  // Future pp. 208–209. Check coverings in either acquisition order.
  ['Thin Fur Coat', 'Thick Fur Coat'], ['Scaly Skin', 'Chitin'],
  ...['Thin Fur Coat', 'Thick Fur Coat'].flatMap(coat =>
    ['Scaly Skin', 'Scaly Armor', 'Chitin', 'Exoskeleton'].map(other => [other, coat])),
  ...['Thick Hide', 'Very Thick Hide'].flatMap(hide =>
    ['Thin Skin', 'Thick Hide', 'Very Thick Hide', 'Extremely Thick Hide', 'Scaly Armor']
      .filter(name => name !== hide).map(name => [hide, name])),
]
const nameOf = item => item.name ?? item
const psionic = name => name.startsWith('Psionic Talent, ')
const price = item => item.mutationPointCost ?? item.mp ?? item.cost ??
  Number(/, (\d+) MP\b/.exec(item.description)?.[1])
const label = item => nameOf(item) + ' · ' + price(item) + ' MP'

export function resolveEvolutionary(character, grants, draft, catalog) {
  const level = character.classes?.find(c => c.id === 'apocalypse.class.evolutionary' || c.name === 'Evolutionary')?.levels
  const award = grants.features.reduce((sum, f) => sum + (f.mutationPoints ?? 0), 0)
  const exchange = grants.features.find(f => f.development === 'Re-Evolution')
  if (!award && !exchange && !(level >= 2)) return {}
  const bank = (character.mutationPoints ?? 0) + award
  if (!Number.isSafeInteger(bank) || bank < 0) {
    grants.errors.push('Check the recorded Mutation Point balance.')
    return {}
  }
  const records = catalog.mutations ?? []
  const mutations = records.filter(r => r.kind === 'mutation' && Number.isSafeInteger(price(r)))
  const held = [...(character.mutations ?? [])]
  const drawbacks = [...(character.drawbacks ?? [])]
  const incomplete = character.mutations == null || character.mutationHistoryIncomplete
  const changes = { mutationPoints: bank }
  const added = []
  const values = draft.features ?? {}
  function pick(key, prompt, options, optional = false) {
    const choices = optional ? ['None', ...options] : options
    grants.choices.push({ key, label: prompt, options: choices })
    const value = values[key]
    if (optional && (!value || value === 'None')) return
    if (choices.includes(value)) return value
    grants.errors.push('Choose ' + prompt + '.')
  }

  function specialize(key, name) {
    if (psionic(name)) {
      const tier = { Minor: 0, Moderate: 1, Major: 2 }[name.split(', ')[1]]
      const powers = catalog.powers.filter(item => item.notes.some(note => note.includes('level ' + tier)))
      return pick(key + '-power', 'GM-unlocked level ' + tier + ' power', powers.map(item => item.name))
    }
    if (name === 'Energy Absorption' || name === 'Energy Diffusion') {
      const types = ['Acid', 'Cold', 'Electricity', 'Fire', 'Sonic/concussion']
      return pick(key + '-energy', name + ' energy types', [
        ...types, ...types.flatMap((a, i) => types.slice(i + 1).map(b => a + ' and ' + b)),
      ])
    }
    if (name === 'Great Horns') return pick(key + '-shape', 'Great Horns shape', ['Curved', 'Pointed'])
    if (name === 'Adaptive Body') return pick(key + '-type', 'Adaptive Body resistance',
      ['Ballistic', 'Bludgeoning', 'Piercing', 'Slashing'])
  }

  function acquire(key, prompt, available) {
    // Apocalypse p. 59. Existing drawbacks may still be removed. Neither
    // a banked purchase nor a Re-Evolution replacement can add a mutation.
    if (character.feats?.some(f => f.id === 'apocalypse.feat.mutation-immunity' || nameOf(f) === 'Mutation Immunity')) {
      if (values[key] && values[key] !== 'None') grants.errors.push('Mutation Immunity prevents gaining mutations.')
      return 0
    }
    const options = mutations.filter(item => price(item) <= available &&
      (psionic(item.name) || ![...held, ...added].some(other => nameOf(other) === item.name)))
    const value = pick(key, prompt + ' · ' + available + ' MP available', options.map(label), true)
    if (!value) return 0
    const record = options.find(item => label(item) === value)
    const { id, name, description, source } = record
    const option = specialize(key, name)
    const item = { id, name, option, mutationPointCost: price(record), dealsHitPointDamage: !!dealsHitPointDamage(name) }
    // Repeatable powers can have the same name and even the same choice.
    if (psionic(name)) item.featureId = id + ':' + (character.level + 1) + ':' + key
    added.push(item)
    grants.features.push({
      id: item.featureId ?? id, name, option, details: [['Mutation cost', price(record) + ' MP'], ['Benefit', description],
        ['Source', source.file + ' · PDF ' + source.pdfPages.join(', ')]],
    })
    return price(record)
  }

  if (exchange) {
    const removed = new Set()
    // Preserve the identity of multiple selections such as Ability Decay.
    function remove(key, prompt, owned, kind, allowUnrecorded) {
      const candidates = owned.map((item, index) => {
        const record = records.find(r => r.name === nameOf(item)) ?? item
        return { item, index, cost: price(record), text: (index + 1) + '. ' + label(record) }
      }).filter(candidate => Number.isSafeInteger(candidate.cost))
      if (allowUnrecorded) {
        for (const record of records.filter(r => r.kind === kind && !removed.has(r.name) && !owned.some(item => nameOf(item) === r.name))) {
          candidates.push({ item: record, cost: price(record), text: 'GM confirmed · ' + label(record) })
        }
      }
      if (!candidates.length) return 0
      const value = pick(key, prompt, candidates.map(c => c.text), true)
      if (!value) return 0
      const selected = candidates.find(c => c.text === value)
      if (selected.index != null) owned.splice(selected.index, 1)
      const name = nameOf(selected.item)
      removed.add(name)
      exchange.details.push(['Removed ' + kind, name])
      if (selected.item.featureId) grants.replaces.push(selected.item.featureId)
      else if (selected.item.id && !owned.some(item => item.id === selected.item.id)) grants.replaces.push(selected.item.id)
      return selected.cost
    }
    let budget = 0
    for (let i = 1; i <= 3; i++) {
      budget += remove('removeMutation' + i, 'Remove mutation ' + i, held, 'mutation', incomplete)
    }
    budget -= remove('removeDrawback', 'Remove one drawback', drawbacks, 'drawback', character.drawbacks == null)
    if (budget < 0) grants.errors.push('Removing this drawback exceeds the Re-Evolution allowance.')
    else {
      for (let i = 1; i <= 3; i++) {
        budget -= acquire('replacement' + i, 'Replacement mutation ' + i, budget)
      }
    }
    if (character.drawbacks) changes.drawbacks = drawbacks
  }

  if ((award || level >= 2) && character.mutationsEnabled !== false) {
    changes.mutationPoints -= acquire('mutationPurchase', 'Buy one mutation or bank points', bank)
  }
  // Future pp. 204, 206, 210. Removing Fangs can invalidate a retained
  // mutation even if the player buys no replacement (Apocalypse pp. 95–96).
  const names = new Set([...held, ...added, ...drawbacks].map(nameOf))
  if ((added.length || exchange) && (names.has('Acidic Saliva') || names.has('Venomous Bite')) &&
      !names.has('Fangs') && character.species !== 'Deathclaw' && !character.naturalBite) {
    if (incomplete) pick('naturalBite', 'Natural bite required', ['GM confirmed'])
    else grants.errors.push('This mutation requires a natural bite.')
  }
  if (added.length) {
    for (const [a, b] of conflicts) {
      if (names.has(a) && names.has(b) && added.some(item => item.name === a || item.name === b)) {
        grants.errors.push(a + ' and ' + b + ' are incompatible.')
      }
    }
    if (added.some(item => ['Tail', 'Prehensile Tail'].includes(item.name))) {
      if (character.hasTail) grants.errors.push('A tail is already present.')
      else if (character.hasTail == null) pick('noTail', 'No existing tail', ['GM confirmed'])
    }
    if (incomplete || character.drawbacks == null) {
      pick('mutationCompatibility', 'Compatibility with unrecorded mutations and drawbacks', ['GM confirmed'])
    }
  }
  if (added.length || (character.mutations && held.length !== character.mutations.length)) {
    changes.mutations = [...held, ...added]
    if (incomplete) changes.mutationHistoryIncomplete = true
  }
  return changes
}
