import { ABILITY_KEYS, abilityNames, invalidSkillPurchase, skillPurchaseLimit } from '../../../packages/rules/character-creation.js'
import { signedModifier, skillCheck } from '../../../packages/rules/skill-check.js'
import { startingFeatRankChecks } from '../../../packages/rules/starting-feats.js'
import { livingAnatomyGrant } from '../../../packages/rules/passives.js'
import { creationSkillModifiers } from './character-creation.js'
import { armorSkillRules } from './skill-totals.js'
import { passiveSkillEffects } from '../../../packages/rules/passive-skills.js'

function rankRequirements(draft, context) {
  const { stats, purchases, feats, occupation, featAllowed } = context
  const checks = stats ? startingFeatRankChecks({
    feats, occupation: occupation?.name, featAllowed,
    character: { species: draft.species, className: draft.className, stats, purchases },
  }) : []
  const featWarnings = []
  const bySkill = new Map()
  for (const { feat, skill, met, value, text } of checks) {
    if (!skill) {
      featWarnings.push(feat + ' requires ' + text + '. This skill is unavailable.')
      continue
    }
    const total = skill.ranks + skill.grantedRanks
    const message = feat + ' requires ' + value + ' ' + skill.name + ' ranks · ' + total + ' now'
    const remaining = value - total
    const invalid = invalidSkillPurchase(skill)
    const valid = met && !invalid
    let note = 'rank requirement met'
    if (value > Math.max(skill.cap, skill.grantedRanks)) note = 'above the current cap'
    else if (invalid) note = 'correct the purchased ranks first'
    else if (!met) note = remaining + (remaining === 1 ? ' more rank needed' : ' more ranks needed')
    const line = message + ' · ' + note
    if (!valid) featWarnings.push(line)
    if (!bySkill.has(skill.id)) bySkill.set(skill.id, [])
    bySkill.get(skill.id).push({ line, met: valid })
  }
  return { bySkill, featWarnings }
}

function skillDetails(skill, context, character, invalid) {
  const ranks = skill.ranks + skill.grantedRanks + livingAnatomyGrant(character, skill)
  const details = []
  if (skill.permanent) {
    const viaClass = skill.classSkills.includes(context.heroClass?.id.split('.').at(-1))
    details.push(['Permanent class skill', [context.occupation.name, viaClass && context.heroClass.name + ' Hero'].filter(Boolean).join(' · ')])
  }
  if (skill.alwaysCrossClass) details.push(['Restriction', 'Always cross-class'])
  const abilityMod = context.stats?.modifiers[skill.ability]
  if (!invalid && abilityMod != null && (ranks >= 1 || !skill.trainedOnly || skill.untrainedUse)) {
    const check = skillCheck({ ...skill, abilityMod, ranks }, character.skillModifiers[skill.id], [],
      passiveSkillEffects(character, skill))
    const parts = check.rollRows.map(([label, amount]) => label + ' ' + signedModifier(amount))
    details.push(['Check before equipment', check.total + ' · ' + parts.join(' · ')])
  }
  details.push(['Training', skill.trainedOnly ? 'Trained only' : 'Can be used untrained'])
  if (skill.untrainedUse) details.push(['Untrained exception', skill.untrainedUse])
  details.push(['Armor check penalty', armorSkillRules(skill).note])
  return details
}

export function skillOptions(draft, context) {
  const { bySkill, featWarnings } = rankRequirements(draft, context)
  const character = {
    feats: context.feats.map(([name]) => ({ name })),
    talents: [{ name: draft.talent, option: draft.talentOption }],
    classes: [{ name: draft.className, levels: 1 }],
    skillModifiers: creationSkillModifiers(draft, context),
  }
  const options = context.purchases.map(skill => {
    const { ability, id, ranks, grantedRanks, occupationBonus, cost } = skill
    const checks = bySkill.get(id) ?? []
    const invalid = invalidSkillPurchase(skill)
    const summary = [ability, skill.classContext, cost === 1 ? '1 rank per point' : '0.5 rank per point']
    if (livingAnatomyGrant(character, skill)) summary.push('1 granted by Living Anatomy')
    if (grantedRanks) summary.push(grantedRanks + ' granted by ' + draft.background)
    if (occupationBonus) summary.push('+' + occupationBonus + ' ' + context.occupation.name + ' competence')
    return {
      ...skill, status: 'available', summary: summary.join(' · '),
      searchTerms: [ability, abilityNames[ABILITY_KEYS.indexOf(ability)]],
      details: skillDetails(skill, context, character, invalid),
      assigned: Boolean(ranks || grantedRanks || occupationBonus),
      limit: skillPurchaseLimit(skill), invalid,
      requirements: checks.map(check => check.line).join('. ') || undefined,
      needsRanks: checks.some(check => !check.met),
    }
  })
  return { options, featWarnings }
}
