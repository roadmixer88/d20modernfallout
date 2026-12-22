import { talentText } from './talent-options.js'
import { genderGuidance } from './gender-guidance.js'
import { campaignFeatText } from './feat-options.js'
import { settingRules } from './setting-reference.js'
import { advancedClassAwards, settingOptions } from './setting-options.js'
import { withSkillSummary } from './skill-summaries.js'
import classTables from '../../rules/converted/core-basic-class-tables.json' with { type: 'json' }
import classFeatures from '../../rules/converted/core-basic-class-features.json' with { type: 'json' }
import coreFeats1 from '../../rules/converted/core-feats-part-1.json' with { type: 'json' }
import coreFeats2 from '../../rules/converted/core-feats-part-2.json' with { type: 'json' }
import coreCombat from '../../rules/converted/core-combat-part-3.json' with { type: 'json' }
import falloutCombat from '../../rules/converted/fallout-player-combat.json' with { type: 'json' }
import apocalypseClasses from '../../rules/converted/apocalypse-class-tables.json' with { type: 'json' }
import pastOptions from '../../rules/converted/past-player-options.json' with { type: 'json' }
import futureClasses from '../../rules/converted/future-player-classes-part-1.json' with { type: 'json' }
import falloutClasses from '../../rules/converted/fallout-player-perks-classes.json' with { type: 'json' }
import bestiary from '../../rules/converted/fallout-bestiary-player-effects.json' with { type: 'json' }
import coreFx from '../../rules/converted/core-player-fx-procedures.json' with { type: 'json' }

function campaignRecord(bundle, id, rulings, eligibility, apply) {
  const record = structuredClone(bundle.records.find(record => record.id === id))
  apply?.(record)
  return { ...record, rulings, eligibility, source: { file: bundle.sourcePdf, ...record.source } }
}

const salvagerDefense = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5]
const salvagerReputation = [0, 0, 1, 1, 1, 2, 2, 2, 3, 3]
const spacecraftFeats = new Set(['aircraft-operation-spacecraft', 'spacer'])

function applyRuleThroughFear(record, bonus) {
  record.description = `As an attack action, grant allies who can hear you a +${bonus} morale bonus on attack rolls, damage rolls, and saving throws for half your Raider Ringleader class level in rounds, rounded down.`
}

const catalog = [
  campaignRecord(classTables, 'core.table.fast-hero-progression', ['CORE-02'], 'class-feature', record => {
    record.rows.find(row => row.level === 7).defense = 6
    record.notes = []
  }),
  campaignRecord(classFeatures, 'core.talent.linguist', ['CORE-05'], 'selectable', record => {
    record.prerequisites = { op: 'any', args: [
      { op: 'gte', args: [{ ref: 'skill.speak-language.purchasedRanks' }, 1] },
      { op: 'gte', args: [{ ref: 'skill.read-write-language.purchasedRanks' }, 3] },
    ] }
    record.effects[0].value = { ref: 'class.smart.level' }
    record.description = talentText(record).benefit
    record.manualResolution[0].reason = 'Classify the language and adjudicate its basic meaning.'
  }),
  campaignRecord(coreFeats1, 'core.feat.combat-martial-arts', ['CORE-13'], 'selectable', record => {
    record.prerequisites = {
      op: 'any',
      args: [record.prerequisites, { op: 'gte', args: [{ ref: 'class.fast.level' }, 1] }],
    }
    record.rulesText = campaignFeatText(record)
  }),
  campaignRecord(coreFeats2, 'core.feat.two-weapon-fighting', ['CORE-21'], 'selectable', record => {
    record.effects = []
    record.rulesText = campaignFeatText(record)
  }),
  campaignRecord(coreFeats2, 'core.feat.improved-two-weapon-fighting', ['CORE-21'], 'selectable', record => {
    const scope = { attackMode: 'two-weapon-fighting', offHandWeapon: 'light' }
    record.effects.push(
      { op: 'set', target: 'attack.twoWeapon.primaryPenalty', value: 0, scope },
      { op: 'set', target: 'attack.twoWeapon.offHandPenalty', value: 0, scope },
    )
    record.rulesText = campaignFeatText(record)
  }),
  campaignRecord(coreCombat, 'core.rule.two-weapon-penalties', ['CORE-21'], 'campaign-procedure', record => {
    record.rulesText = 'Select the applicable row of Table 5-3 and apply its penalties once. Count unarmed strikes and the extra attack from a double weapon as light off-hand weapons. Improved Two-Weapon Fighting sets both penalties to 0 with a light off-hand weapon, with the separate −5 modifier on the second off-hand attack.'
  }),
  campaignRecord(coreCombat, 'core.table.two-weapon-fighting-penalties', ['CORE-21'], 'campaign-procedure'),
  campaignRecord(falloutCombat, 'fallout.table.attack-roll-modifiers', ['FALLOUT-14'], 'campaign-procedure', record => {
    record.rows.find(row => row.circumstance === 'Prone').ranged = 0
    record.rows.find(row => row.circumstance === 'Firing a longarm at >10 ft.').circumstance = 'Firing a longarm at an adjacent opponent'
    record.notes.pop()
  }),
  campaignRecord(falloutCombat, 'fallout.table.defense-modifiers', ['FALLOUT-14', 'FALLOUT-15'], 'campaign-procedure'),
  campaignRecord(apocalypseClasses, 'apocalypse.table.salvager', ['APOCALYPSE-04'], 'class-feature', record => {
    record.columns.push('defense', 'reputation')
    for (const row of record.rows) {
      row.defense = salvagerDefense[row.level - 1]
      row.reputation = salvagerReputation[row.level - 1]
    }
    record.notes[1] = 'Campaign Defense and Reputation use the Core Techie progressions (Core Rulebook, PDF p. 179).'
  }),
  campaignRecord(pastOptions, 'past.class.explorer', ['PAST-01', 'PAST-02', 'PAST-03'], 'selectable', record => {
    record.name = 'Expedition Explorer'
    record.advancement = advancedClassAwards(record)
    const rows = record.progression.rows
    rows.find(row => row.level === 1).featureChoice = 'Track, sweep'
    rows.find(row => row.level === 2).featureChoice = 'Trailblazing'
    const capstone = rows.find(row => row.level === 10)
    capstone.effects.find(effect => effect.target === 'defense.class').value = 7
    capstone.effects.find(effect => effect.target === 'reputation.bonus').value = 5
  }),
  campaignRecord(pastOptions, 'past.rule.explorer-bonus-feat', ['PAST-03'], 'class-feature', record => {
    record.notes.push('Aircraft Operation must be for an eligible conventional aircraft type.')
  }),
  campaignRecord(futureClasses, 'future.class.explorer', ['PAST-03'], 'selectable', record => {
    record.name = 'Ruins Explorer'
    // Future PDF pp. 24–26. One of the three alternative specialties suffices.
    record.advancement = advancedClassAwards(record,
      'Knowledge (earth and life sciences) 6 ranks, Knowledge (history, physical sciences or theology and philosophy) 4 ranks, Search 4 ranks, Survival 6 ranks and the Aware talent.')
    const bonusFeat = record.featureChoiceLists.bonusFeat
    bonusFeat.options = bonusFeat.options.filter(feat => !spacecraftFeats.has(feat))
  }),
  campaignRecord(falloutClasses, 'fallout.rule.raider-ringleader-level-5', ['FALLOUT-31'], 'class-feature', record => {
    applyRuleThroughFear(record, 1)
  }),
  campaignRecord(falloutClasses, 'fallout.rule.raider-ringleader-level-8', ['FALLOUT-31'], 'class-feature', record => {
    applyRuleThroughFear(record, 2)
  }),
  campaignRecord(falloutClasses, 'fallout.rule.shaman-level-5', ['FALLOUT-32'], 'class-feature', record => {
    record.description = 'After a successful Treat Injury check to restore HP, spend one dose of Healing Powder to restore an additional 1d8 HP. A patient can benefit once per 24 hours. This use waives the powder’s usual −1 penalty on attack rolls and skill checks.'
  }),
  campaignRecord(falloutClasses, 'fallout.rule.enclave-enhanced-deathclaw-level-1', ['FALLOUT-34'], 'class-feature', record => {
    record.description = 'Gain +1d4+1 Intelligence and native literacy. Unlock Read/Write Language and Speak Language as separate skills for purchasing additional languages.'
  }),
  campaignRecord(bestiary, 'fallout.rule.bestiary-rad-scorpion-squeeze', ['FALLOUT-24'], 'npc-only', record => {
    record.notes = ['Deal the listed damage from both claws and one sting, including the normal poison save.']
  }),
  campaignRecord(coreFx, 'core.feat.wild-talent', ['CORE-34'], 'progression-gated', record => {
    record.unlock = 'wild-talent'
  }),
]

for (const record of [...settingRules, ...settingOptions(catalog).map(withSkillSummary)]) {
  const guidance = genderGuidance[record.id]
  catalog.push(guidance ? { ...record, notes: [...record.notes, ...guidance] } : record)
}
const byId = new Map(catalog.map(record => [record.id, record]))

export function listCampaignRules() {
  return structuredClone(catalog)
}

export function findCampaignRule(id) {
  return structuredClone(byId.get(id))
}
