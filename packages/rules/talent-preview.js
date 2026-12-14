// Core PDF pp. 21–32 and Fallout PDF pp. 21–22. Test each option
// against the saved character, never against other options in this award.
export function previewTalents(character, state, option) {
  if (option.row.feature !== 'talent') return null
  return talentOptions(character, state.held, option.hero)
}

export function startingTalents(hero, languages, membershipConfirmed) {
  if (!hero) return []
  return talentOptions({ languages }, [], hero).map(option => {
    if (option.id === 'fallout.talent.hellfire-and-brimstone-1' && membershipConfirmed) {
      return { ...option, status: 'available', reviewKind: undefined, reason: 'Membership confirmed.' }
    }
    if (option.status === 'review' && hero.talents.includes(option.name) && option.reviewKind === 'character') {
      const reason = option.id === 'core.talent.linguist'
        ? 'Record training in three different languages in Starting choices.' : option.reason
      return { ...option, status: 'conditional', reviewKind: undefined, reason }
    }
    return option
  })
}

function talentOptions(character, held, hero) {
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
  const languages = new Set((character.languages ?? []).map(language =>
    (language.name ?? language).trim().toLowerCase()).filter(Boolean))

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
        const text = '1 rank in Speak Language or Read/Write Language for each of ' + group.languages + ' different languages'
        requirements.push(text)
        // Older sheets can omit languages the character only reads.
        if (languages.size < group.languages) review.push('Confirm ' + text + '. Recorded languages · ' + languages.size + '.')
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
