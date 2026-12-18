import { generalFeats, permanentRestrictions } from '../compendium/feat-options.js'
import { featLimit, featSpecialization, parseStartingFeat, prerequisiteChecks } from './starting-feats.js'
import { activeSaveDrawbacks, hasMutation } from './passives.js'
import { heldTraits } from './mutate.js'
import { activeOath, oathName } from './allegiances.js'

const byId = new Map(generalFeats.map(feat => [feat.id, feat]))
const byName = new Map(generalFeats.map(feat => [feat.name, feat]))

function acquired(feats, bonus) {
  const counts = new Map()
  const imported = new Map(bonus?.map(feat => [feat.name, feat.id]))
  for (const { id, name, details } of feats ?? []) {
    const key = byId.get(id)?.id ?? parseStartingFeat(name ?? '').feat?.id ?? byName.get(name)?.id
      ?? imported.get(name) ?? imported.get(name?.replace(/ \([^)]+\)$/, '')) ?? id
    if (!key) continue
    // Saved sheets combine identical grants into a single row.
    const sources = details?.find(([label]) => label === 'Source')?.[1]
    counts.set(key, (counts.get(key) ?? 0) + (sources?.split(', ').length ?? 1))
  }
  return counts
}

function citation(feat, fallback) {
  const source = feat.source ?? fallback
  return [feat.sourcePdf ?? source?.file, source?.pdfPages?.length && 'PDF ' + source.pdfPages.join(', '), feat.ruling]
    .filter(Boolean).join(' · ')
}

// Core PDF pp. 21–22, 77–78. Evaluate both awards independently before
// considering a prerequisite that the other award could supply.
export function previewFeats(character, state, option, increase) {
  const { next, held } = state
  const { hero, row, projected } = option
  const bonus = /\bbonus[ -]feats?\b/i.test(row.feature) ? hero.advancement?.bonusFeats ?? [] : null
  const general = next.featNumbers.length ? generalFeats : null
  if (!bonus && !general) return { bonus, general }

  const counts = acquired(character.feats, bonus)
  // Future PDF pp. 207–208. The grant lasts only while the mutation is held.
  if (hasMutation(character, 'Hypersensitivity')) counts.set('core.feat.blind-fight', 1)
  const known = new Set(counts.keys())
  const barred = permanentRestrictions(character)
  const scores = {}
  for (const { key, score } of character.abilities ?? []) {
    if (Number.isInteger(score)) scores[key] = score + (next.abilityIncreaseNumber && increase === key ? 1 : 0)
  }
  // Guided by Ancestors applies to feats, not the permanent Wisdom score (Fallout PDF p. 40).
  if (scores.WIS != null && (hero.name === 'Chieftain' || held.some(c => c.hero.name === 'Chieftain'))) scores.WIS += 2
  const context = {
    stats: { level: next.level, bab: projected.attack, scores },
    className: held.some(c => c.hero.name === 'Fast') ? 'Fast' : hero.name,
    species: character.species ?? '',
    allegiances: character.allegiances,
    mutations: character.mutations,
    purchases: (character.skills ?? []).map(({ name, ranks }) => ({ name, ranks, grantedRanks: 0 })),
  }

  const drawbacks = activeSaveDrawbacks(character)
  function evaluate(reference, otherSlot) {
    const feat = byId.get(reference.id) ?? reference
    const { id, name, benefit } = feat
    const result = { id, name, benefit, source: citation({ ...feat, ruling: reference.ruling ?? feat.ruling }, hero.source) }
    const status = (status, reason) => ({ ...result, status, reason })
    const count = counts.get(id) ?? 0
    if (id === 'fallout.feat.mutate' && !heldTraits(character).length) {
      return status('blocked', 'Requires a starting trait to replace.')
    }
    const conflict = drawbacks.find(drawback => drawback.incompatible === name)
    if (conflict) return status('blocked', 'Incompatible with ' + conflict.name + '.')
    if (feat.prerequisites == null) {
      if (count) return status('owned', 'Already on your sheet.')
      result.reviewKind = reference.reviewKind ?? 'implementation'
      return status('review', reference.restriction ?? 'Prerequisite checks are unavailable.')
    }
    const item = { feat, option: '' }
    const checks = prerequisiteChecks(item, context, known)
    result.requirements = checks.map(check => check.text).join(', ') || 'None listed'
    if (count >= featLimit(feat)) return status('owned', count > 1 ? 'Selection limit reached (' + count + ').' : 'Already on your sheet.')
    if (barred.has(id.split('.').at(-1))) return status('blocked', 'Permanently barred by your origin.')

    const missing = []
    const review = []
    let reviewKind = 'choice'
    function needsData(reason) {
      if (reviewKind !== 'implementation') reviewKind = 'character'
      review.push(reason)
    }
    if (feat.restriction) review.push(feat.restriction)
    if (name === 'Windfall' && (!character.species || (character.species === 'Human' && !character.background))) {
      needsData('Confirm origin restrictions.')
    }
    const specialization = featSpecialization(feat)
    if (specialization) review.push('Check ' + (count ? 'a different ' : 'an eligible ') + specialization.toLowerCase() + '.')
    if (feat.selection?.uniqueBy === 'allegiance' && activeOath(character)) {
      return status('blocked', 'The current oath must be broken before choosing a different allegiance.')
    }
    if (count && feat.selection?.uniqueBy === 'allegiance') {
      const prior = character.feats.filter(row => oathName(row))
      if (!prior.length || prior.some(row => !row.oathBroken)) needsData('Confirm the previous oath was broken and the new allegiance is different.')
      else if (!character.allegiances?.some(name => !prior.some(row => oathName(row).toLowerCase() === name.toLowerCase()))) {
        return status('blocked', 'Choose a different allegiance after breaking the previous oath.')
      }
    } else if (count && feat.selection?.uniqueBy === 'mutation') {
      review.push('Confirm a different eligible ' + feat.selection.uniqueBy + '.')
    }
    for (const { ref = '', value, ability, met, text, reviewKind: kind } of checks) {
      if (kind === 'implementation') {
        reviewKind = kind
        review.push('Check the source for ' + text + '.')
      } else if (met == null) needsData('Confirm ' + text + '.')
      else if (ref.startsWith('character.race') && !context.species) needsData('Confirm species for ' + text + '.')
      else if (ability && scores[ability] == null) needsData('Check ' + text + '.')
      else if (met) continue
      else if (ref === 'character.weaponProficiencies') review.push('Confirm ' + text + '.')
      else if (ref.startsWith('skill.') && value <= next.classSkillMaxRanks) review.push('Check after skill spending · ' + text + '.')
      else if (ability && next.abilityIncreaseNumber && !increase && scores[ability] + 1 >= value) {
        review.push('Pending ability increase · ' + text + '.')
      } else missing.push({ ref, value, text })
    }
    if (missing.length === 1 && missing[0].ref === 'character.feats' && otherSlot?.has(missing[0].value)) {
      review.push('Requires ' + missing.pop().text + ' from the other feat choice first.')
    }
    if (missing.length) return status('blocked', 'Needs ' + missing.map(check => check.text).join(', ') + '.')
    if (review.length) return { ...status('review', review.join(' ')), reviewKind }
    return status('available', count ? 'Repeatable · already taken ' + count + ' time(s).' : '')
  }

  const assess = list => list?.map(feat => evaluate(feat)) ?? null
  const classOptions = assess(bonus)
  const generalOptions = assess(general)
  function reconsider(list, results, other) {
    if (!results || !other) return results
    const available = new Set(other.filter(item => item.status === 'available').map(item => item.id))
    return results.map((item, index) => item.status === 'blocked' ? evaluate(list[index], available) : item)
  }
  return {
    bonus: reconsider(bonus, classOptions, generalOptions),
    general: reconsider(general, generalOptions, classOptions),
  }
}
