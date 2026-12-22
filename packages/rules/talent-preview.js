import { normalizeGender } from './gender.js'

// Core PDF pp. 21–32 and Fallout PDF pp. 21–22. Test each option
// against the saved character, never against other options in this award.
export function previewTalents(character, state, option) {
  if (option.row.feature !== 'talent') return null
  return talentOptions(character, state.held, option.hero)
}

export function startingTalents(hero, skills, membershipConfirmed) {
  if (!hero) return []
  return talentOptions({ skills }, [], hero, true).map(option => {
    if (option.id === 'fallout.talent.hellfire-and-brimstone-1' && membershipConfirmed) {
      return { ...option, status: 'available', reviewKind: undefined, reason: 'Membership confirmed.' }
    }
    if (option.status === 'review' && hero.talents.includes(option.name) && option.reviewKind === 'character') {
      return { ...option, status: 'conditional', reviewKind: undefined }
    }
    return option
  })
}

function talentOptions(character, held, hero, starting = false) {
  const talents = hero.advancement?.talents ?? []
  const names = new Map(talents.map(t => [t.id, t.name]))
  const byName = new Map(talents.map(t => [t.name, t.id]))
  const owned = new Map()
  for (const talent of character.talents ?? []) {
    const id = names.has(talent.id) ? talent.id : byName.get(talent.name)
    if (!id) continue
    if (!owned.has(id)) owned.set(id, [])
    owned.get(id).push(talent)
  }
  // Core PDF p. 172. Improved Evasion satisfies this prerequisite without
  // granting the Fast Hero talent itself.
  const evasionSource = held.some(c => c.hero.id === 'core.class.infiltrator' && c.levels >= 4)
    ? 'Infiltrator’s Improved Evasion, Core PDF p. 172'
    : held.some(c => c.hero.id === 'future.class.explorer' && c.levels >= 8)
      ? 'Ruins Explorer’s Evasion, Future PDF pp. 24–26 · FUTURE-93' : null
  const substitutesEvasion = !!evasionSource && !owned.has('core.talent.evasion')
  const qualifies = id => owned.has(id) || (id === 'core.talent.evasion' && substitutesEvasion)
  const purchased = id => {
    const skill = character.skills?.find(item => item.id === id)
    return skill?.purchasedRanks ?? ((skill?.ranks ?? 0) - (skill?.grantedRanks ?? 0))
  }

  return talents.map(({ id, name, tree, groups, benefit, repeatable, source, ruling }) => {
    const requirements = []
    const missing = []
    const review = []
    let reviewKind = 'character'
    for (const group of groups) {
      if (group.any && group.any.every(key => names.has(key))) {
        const choices = group.any.map(key => names.get(key))
        const text = choices.length === 1 ? choices[0] : 'one of (' + choices.join(' or ') + ')'
        const substituted = substitutesEvasion && group.any.includes('core.talent.evasion')
        requirements.push(substituted ? text + ' (met by ' + evasionSource + ')' : text)
        if (!group.any.some(qualifies)) {
          // Keep the full list in the expanded details for Damage Reduction.
          missing.push(id.startsWith('core.talent.damage-reduction-') && choices.length > 1
            ? 'one Energy Resistance or Unbreakable talent' : text)
        }
      } else if (group.languages) {
        // Campaign override of Core PDF p. 27. Use paid ranks, excluding native and free grants.
        const text = '1 purchased Speak Language rank or ' + group.languages + ' purchased Read/Write Language ranks'
        requirements.push(text)
        const speech = purchased('core.skill.speak-language')
        const literacy = purchased('core.skill.read-write-language')
        if (speech < 1 && literacy < group.languages) {
          if (starting) review.push('Buy ' + text + '.')
          else missing.push(text)
        }
      } else if (group.membership) {
        requirements.push('Membership in a qualifying religion or organization')
        review.push('Confirm qualifying membership with the GM.')
      } else {
        reviewKind = 'implementation'
        review.push('Check the prerequisite in the source.')
      }
    }
    const result = {
      id, name, tree, benefit,
      requirements: requirements.join(' and ') || 'None listed',
      source: [source.file, 'PDF ' + source.pdfPages.join(', '), ruling].filter(Boolean).join(' · '),
    }
    const prior = owned.get(id) ?? []
    if (prior.length && !repeatable) return { ...result, status: 'owned', reason: 'Already on your sheet.' }
    if (missing.length) return { ...result, status: 'blocked', reason: 'Needs ' + missing.join(' and ') + '.' }
    if (review.length) return { ...result, status: 'review', reviewKind, reason: review.join(' ') }
    if (id === 'core.talent.charm' && prior.length) {
      const genders = prior.filter(t => normalizeGender(t.option)).map(t => t.option.trim())
      if (genders.length < prior.length) return { ...result, status: 'review', reviewKind: 'character',
        reason: 'Restore missing Charm choices in Progression before choosing another.' }
      return { ...result, status: 'available', reason: 'Choose a different specialization. Already chosen · ' + genders.join(', ') + '.' }
    }
    if (id === 'core.talent.savant') {
      const skills = prior.map(t => t.option).filter(Boolean)
      if (skills.length < prior.length) return { ...result, status: 'review', reviewKind: 'character',
        reason: 'Confirm the skills already chosen for Savant before choosing another.' }
      return { ...result, status: 'available', reason: skills.length
        ? 'Choose a different skill. Already chosen · ' + skills.join(', ') + '.' : 'Choose an eligible skill.' }
    }
    return { ...result, status: 'available', reason: repeatable ? 'Repeatable.' : '' }
  })
}
