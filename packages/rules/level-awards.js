import { basicClasses } from '../compendium/character-creation.js'
import { damagingMutations } from './mutation-damage.js'
import { activeOath, oathName } from './allegiances.js'
import { levelSkillOptions } from '../compendium/skills.js'
import { abilityModifier } from './character-creation.js'
import { previewFeats } from './feat-preview.js'
import { applyExchange, checkDependencies, mutate } from './mutate.js'
import { previewTalents } from './talent-preview.js'
import { normalizeGender } from './gender.js'
import { featSpecialization, parseStartingFeat, recordedFeatParameter } from './starting-feats.js'

function selectable(item) {
  if (item.status !== 'review') return item
  const unsupported = ['adjudication', 'implementation'].includes(item.reviewKind)
  return { ...item, status: unsupported ? 'blocked' : 'conditional' }
}

// Only test against recorded purchases and an actual other award. The ordinary
// preview also considers future spending and hypothetical picks (Core pp. 77–78).
function featList(key, character, state, option, increase) {
  const next = { ...state.next, classSkillMaxRanks: 0 }
  if (!increase) next.abilityIncreaseNumber = null
  if (key === 'bonus') next.featNumbers = []
  else option = { ...option, row: { ...option.row, feature: '' } }
  return previewFeats(character, { ...state, next }, option, increase)[key]?.map(selectable)
}

function talentParameter(selected, character, increase) {
  const choice = basicClasses.flatMap(hero => hero.talentOptions)
    .find(t => t.id === selected.id)?.choices?.[0]
  if (choice?.id === 'gender') return { specialization: 'Gender' }
  let count = 1
  if (selected.id === 'core.talent.cool-under-pressure') {
    const wisdom = character.abilities?.find(a => a.key === 'WIS')?.score
    if (!Number.isInteger(wisdom)) return { error: 'Record Wisdom to choose Cool Under Pressure skills.' }
    const guided = character.classes.some(hero => hero.name === 'Chieftain')
    count = 3 + abilityModifier(wisdom + Number(increase === 'WIS') + (guided ? 2 : 0))
    if (count <= 0) return {}
  } else if (choice?.id !== 'skill') return {}
  const skills = levelSkillOptions(character).filter(skill => {
    if (skill.alwaysCrossClass && selected.name === 'Smarty Pants 1') return false
    const id = skill.id.split('.').at(-1)
    return !choice?.options || choice.options.some(key =>
      key.endsWith('.*') ? id.startsWith(key.slice(0, -2) + '-') : id === key)
  })
  return { specialization: 'Skill', choices: skills.map(skill => skill.name), count }
}

function featParameter(selected, character, option) {
  if (selected.id === 'core.feat.wild-talent') return { specialization: 'GM-approved power' }
  const imported = option.hero.advancement?.bonusFeats?.find(f => f.id === selected.id)
  if (imported?.selection?.uniqueBy === 'allegiance') {
    const previous = character.feats.map(oathName).filter(Boolean).map(name => name.toLowerCase())
    return { specialization: 'Allegiance', choices: activeOath(character) ? [] :
      character.allegiances?.filter(name => !previous.includes(name.toLowerCase())) }
  }
  if (imported?.selection?.uniqueBy === 'mutation') {
    return { specialization: 'Mutation', choices: damagingMutations(character.mutations) }
  }
  const { feat } = parseStartingFeat(selected.name)
  if (!feat || !featSpecialization(feat)) return {}
  const parameter = recordedFeatParameter(feat, character)
  return parameter ? { specialization: parameter.label, choices: parameter.options, count: parameter.count } : {}
}

const split = value => value.split(',').map(s => s.trim())

function awardSlot(key, title, options, character, option, draft) {
  const pick = draft[key]
  const selected = options.find(item => item.id === pick?.id)
  const slot = { key, title, options, selected, count: 1 }
  if (!selected) return { ...slot, error: 'Choose a ' + title.toLowerCase() + '.' }
  if (!['available', 'conditional'].includes(selected.status)) {
    return { ...slot, error: selected.name + ' · ' + selected.reason }
  }
  const talent = key === 'talent'
  Object.assign(slot, talent ? talentParameter(selected, character, draft.increase)
    : featParameter(selected, character, option))
  if (slot.error) return slot
  if (slot.specialization) {
    const gender = slot.specialization === 'Gender'
    const previous = (talent ? character.talents : character.feats).flatMap(entry => {
      if (gender) return entry.id === selected.id || entry.name === selected.name ? [normalizeGender(entry.option ?? '')] : []
      const parsed = talent ? {} : parseStartingFeat(entry.name)
      if (entry.name !== selected.name && parsed.feat?.id !== selected.id) return []
      return split(entry.option ?? parsed.option ?? '').map(name => name.toLowerCase())
    })
    slot.choices = slot.choices?.filter(name => name && !previous.includes(name.toLowerCase()))
    if (slot.choices && slot.choices.length < slot.count) {
      return { ...slot, error: 'No eligible specialization available for ' + selected.name + '.' }
    }
    const values = slot.count === 1 ? [pick.option?.trim() ?? ''] : split(pick.option ?? '')
    if (gender && values[0] && previous.includes(normalizeGender(values[0]))) {
      return { ...slot, error: 'Choose a different gender for ' + selected.name + '. You already have this specialization.' }
    }
    if (new Set(values).size !== slot.count || values.length !== slot.count ||
      values.some(name => !name || previous.includes(name.toLowerCase()) || (slot.choices && !slot.choices.includes(name)))) {
      return { ...slot, error: 'Complete the ' + slot.specialization.toLowerCase() + ' selection for ' + selected.name + '.' }
    }
    slot.value = values.join(', ')
  }
  if (selected.status === 'conditional' && pick.confirmed !== true) {
    return { ...slot, error: 'Confirm eligibility for ' + selected.name + '.' }
  }
  return slot
}

function record({ selected, value, title }, state, option) {
  const { id, name, benefit, source } = selected
  const details = [['Source', title + ' · Level ' + state.next.level], ['Class', option.hero.name]]
  if (benefit) details.push(['Benefit', benefit])
  if (selected.status === 'conditional') details.push(['Eligibility', 'Confirmed'])
  details.push(['Reference', source])
  return { id, name, option: value, details }
}

export function levelAwards(character, state, option, draft = {}, rows = []) {
  const feats = [...(character.feats ?? [])]
  const talents = [...(character.talents ?? [])]
  const sheet = { ...character, feats, talents }
  const slots = []
  const hero = option.hero.name + (option.hero.basic ? ' Hero' : '')
  const choices = previewTalents(sheet, state, option)
  if (choices) slots.push(awardSlot('talent', hero + ' talent', choices.map(selectable), sheet, option, draft))

  function featSlot(key, target) {
    const list = featList(key, target, state, option, draft.increase)
    if (list) return awardSlot(key, key === 'general' ? 'General feat' : hero + ' bonus feat', list, target, option, draft)
  }
  const bonus = featSlot('bonus', sheet)
  const general = featSlot('general', sheet)
  // Only a fully qualified choice can unlock another. Avoid circular grants.
  for (const [slot, other] of [[bonus, general], [general, bonus]]) {
    if (!slot) continue
    slots.push(other && !other.error
      ? featSlot(slot.key, { ...sheet, feats: [...feats, record(other, state, option)] }) : slot)
  }
  const mutation = slots.find(s => !s.error && s.selected.id === 'fallout.feat.mutate')
  const exchange = mutation && mutate(sheet, rows, draft.exchange)
  if (exchange?.replacement) {
    mutation.value = exchange.from + ' → ' + exchange.to
    feats.push(...exchange.grants)
    const before = { ...sheet, feats: [...feats, ...slots.filter(s => !s.error && s.key !== 'talent')
      .map(s => record(s, state, option))] }
    const after = applyExchange(before, exchange)
    if (exchange.allowed) {
      const general = featList('general', after, { ...state, next: { ...state.next, featNumbers: [1] } }, option, draft.increase)
      const options = general.filter(f => exchange.allowed.some(item => item.id === f.id))
      const extra = awardSlot('traitFeat', exchange.to + ' feat', options, after, option, draft)
      slots.push(extra)
      if (!extra.error) {
        exchange.replacement.option = extra.selected.name + (extra.value ? ' (' + extra.value + ')' : '')
        after.feats.push(record(extra, state, option))
      }
    }
    checkDependencies(before, after, exchange, state, option, draft)
  }
  const errors = [...slots.map(slot => slot.error).filter(Boolean), ...(exchange?.errors ?? [])]
  if (!errors.length) {
    for (const slot of slots) {
      const entries = slot.key === 'talent' ? talents : feats
      entries.push(record(slot, state, option))
    }
  }
  return { errors, feats, talents, slots, exchange }
}
