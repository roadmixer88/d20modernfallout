import { startingOccupations } from '../compendium/character-creation.js'
import { languageSkills } from '../compendium/skills.js'
import { startingFeatOption } from './starting-feats.js'

// Core PDF pp. 33–35, Future PDF pp. 9–10 and Fallout PDF pp. 6–14.
// Compare the occupation against the character before its benefits are granted.
// Later choices can be edited, so they must not lock the player out here.
export function startingOccupationOptions({ origins, species, background, age, groundTransport,
  heroClass, scores, skills, featAllowed, smartySkill }) {
  if (origins.some(origin => origin.noOccupations)) return []
  const banned = origins.flatMap(origin => origin.barredOccupations ?? [])
  const allowed = origins.find(origin => origin.requiredOccupations)?.requiredOccupations
  const originName = background || species
  const skillChoices = new Map(skills.filter(skill => !skill.alwaysCrossClass).map(skill => [skill.name, skill]))
  const featEligibility = new Map()
  function eligibleFeat(name) {
    if (!featEligibility.has(name)) {
      const option = startingFeatOption(name, {
        feats: [], featAllowed,
        character: { species, className: heroClass?.name, stats: { level: 1, scores, bab: heroClass?.bab }, purchases: [] },
      })
      featEligibility.set(name, option?.canApply ?? false)
    }
    return featEligibility.get(name)
  }
  return startingOccupations.map(item => {
    const { id, name, skillCount, featCount, wealth, reputation, minimumAge, minimumAthleteAbility } = item
    const skills = item.skills.filter(skill => skillChoices.has(skill) || languageSkills.some(row => row.name === skill))
    const overlapSkills = skills.filter(skill => skillChoices.has(skill) &&
      (skill === smartySkill || skillChoices.get(skill).classContext !== 'Cross-class'))
    const listedFeats = item.feats.filter(feat => feat && featAllowed(feat)
      && !(background === 'Paramilitary' && feat === 'Personal Firearms Proficiency'))
    const feats = listedFeats.filter(eligibleFeat)
    const reasons = []
    if (banned.includes(id) || (allowed && !allowed.includes(id))) reasons.push('Unavailable to ' + originName + '.')
    if (minimumAge && age && Number(age) < minimumAge) reasons.push('Minimum age is ' + minimumAge + '.')
    if (minimumAthleteAbility && Math.max(scores.STR, scores.DEX) < minimumAthleteAbility) {
      reasons.push('Requires ' + item.prerequisite + '.')
    }
    if (name === 'Transporter' && !groundTransport) reasons.push('Requires ground transport experience in Identity & origin.')
    if (feats.length < featCount) {
      reasons.push(name === 'Transporter' ? 'Vehicle Expert is unavailable at creation.' : 'Not enough eligible bonus feats.')
    }
    if (skills.length < skillCount) reasons.push('Only ' + skills.length + ' of ' + skillCount + ' required skills are eligible.')
    const missingAge = minimumAge && !age
    const status = reasons.length ? 'blocked' : missingAge ? 'review' : 'available'
    if (missingAge) reasons.push('Enter age in Identity & origin to check age ' + minimumAge + '+.')
    return {
      id, name, status, reason: reasons.join(' '), requirements: item.prerequisite,
      source: item.sourcePdf + ' · PDF ' + item.source.pdfPages.join(', '),
      summary: skillCount + (skillCount === 1 ? ' skill' : ' skills') + (featCount ? ' · 1 bonus feat' : ' · No bonus feat')
        + ' · Wealth +' + wealth + ' · Reputation +' + reputation,
      skills, overlapSkills, feats, listedFeats, searchTerms: [...skills, ...feats],
      skillCount, featCount, wealth, reputation,
    }
  })
}
