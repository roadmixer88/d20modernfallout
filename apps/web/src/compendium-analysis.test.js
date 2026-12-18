// Vitest uses apps/web as its root. These tests run the Node analysis entry point.
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { buildIndex, search, summarize } from '../../../packages/compendium/analysis/index.js'
import { progression } from '../../../packages/compendium/analysis/progression.js'
import { listCampaignRules } from '../../../packages/compendium/campaign-rules.js'
import { listCampaignEquipment } from '../../../packages/compendium/campaign-equipment.js'

const index = buildIndex()
const find = filters => search(index, filters)
const fact = (id, mechanic) => find({ id, mechanic })[0].facts[0]
const cli = (file, ...args) => JSON.parse(execFileSync(process.execPath, [
  fileURLToPath(new URL('../../../scripts/' + file + '.js', import.meta.url)), '--json', ...args,
], { encoding: 'utf8' }))

describe('source analysis pilot', () => {
  it('keeps evidence, citations and reversible source links without expanding campaign catalogs', () => {
    expect(index.size).toBe(3879)
    expect(find({ pilot: true })).toHaveLength(168)
    expect(listCampaignRules()).toHaveLength(963)
    expect(listCampaignEquipment().filter(item => !item.id.startsWith('homebrew.'))).toHaveLength(233)
    for (const entry of find({ pilot: true })) {
      expect(entry.source.pdfPages.length).toBeGreaterThan(0)
      for (const f of entry.facts) expect(f.evidence).toBeDefined()
      for (const link of entry.links) {
        expect(index.get(link.id).links.some(l => l.id === entry.id && l.relation === link.relation)).toBe(true)
      }
    }
  })

  it('retains the 26 reviewed gaps and distinguishes source grants from effective awards', () => {
    const reviewed = find({ reviewed: true })
    expect(reviewed).toHaveLength(15)
    expect(reviewed.flatMap(e => e.facts)).toHaveLength(26)
    expect(find({ uncertain: true })).toHaveLength(0)
    expect(fact('apocalypse.class.lawbringer', 'action-points')).toMatchObject({
      operation: 'grant', effectiveOperation: 'add', effectiveLevelRef: 'character.level.after',
    })
    expect(fact('future.class.mecha-jockey', 'hit-points')).toMatchObject({ hitDie: 'd10', minimum: 1 })
    expect(fact('past.class.gangster', 'bonus-feats').requiresPrerequisites).toBe(true)
  })

  it('classifies the complete source and both campaign collections independently', () => {
    const results = find({})
    expect(results).toHaveLength(3879)
    expect(results.filter(e => e.effects.length)).toHaveLength(1840)
    expect(summarize(results).effects).toBe(10354)
    expect(find({ id: 'future-tech.equipment.plasma-grenade' })[0].effects).toContainEqual(
      expect.objectContaining({ operation: 'set', target: 'attack.burst-radius-feet', formula: 5 }))
    expect(results.every(e => e.classification.topic && e.classification.subject && e.classification.basis)).toBe(true)
    expect(search(buildIndex('rules'))).toHaveLength(963)
    const indexedEquipment = search(buildIndex('equipment'))
    expect(indexedEquipment.map(item => item.id).sort()).toEqual(listCampaignEquipment().map(item => item.id).sort())
    expect(find({ mechanic: 'effect', target: 'attack.base' }).length).toBeGreaterThan(0)
  })

  it('groups all three AP aliases and flags ambiguous timing without guessing on new formulas', () => {
    const awards = find({ mechanic: 'action-points' })
    expect(summarize(awards).groups['action-points']).toMatchObject({
      records: 78, reviewed: 10, flagged: 0, patterns: { 'base 5': 6, 'base 6': 67, 'base 7': 5 },
    })
    expect(new Set(awards.map(e => e.facts[0].sourceTarget)).size).toBe(3)
    const effect = structuredClone(fact('core.class.strong-hero', 'action-points').evidence)
    effect.value.args[1].args[0].args[1] = 3
    const [unknown] = progression({ kind: 'class', onGainLevel: [effect] })
    expect(unknown.base).toBeUndefined()
    expect(unknown.uncertainty).toMatch(/Unrecognized/)
    expect(find({ mechanic: 'action-points', ruling: 'CORE-01' })).toEqual([])
  })

  it('normalizes effects without filling in absent stacking or conflating derived awards', () => {
    const gains = find({ mechanic: 'effect', trigger: 'level-gained', target: 'action-points.current' })
    expect(gains).toHaveLength(78)
    expect(new Set(gains.flatMap(e => e.effects.map(f => f.sourceTarget))).size).toBe(3)
    const repair = { mechanic: 'effect', target: 'skill.repair.check', modifier: 'competence' }
    expect(find(repair)).toHaveLength(5)
    expect(find({ ...repair, stacking: 'highest' })).toEqual([])
    expect(find({ ...repair, mechanic: 'skill-bonuses', stacking: 'highest' })).toHaveLength(5)
    expect(find({ mechanic: 'effect', trigger: 'level-gained', target: 'hit-points.maximum' })).toHaveLength(77)
    for (const target of ['save.fortitude.base', 'save.reflex.base', 'save.will.base',
      'attack.base', 'defense.class', 'reputation.base']) {
      const rows = find({ mechanic: 'effect', trigger: 'class-level-row', target })
      expect(rows).toHaveLength(78)
      expect(rows.flatMap(entry => entry.effects)).toHaveLength(735)
    }
    expect(find({ id: 'core.class.strong-hero', target: 'attack.base' })[0].effects[1].formula).toBe(2)
  })

  it('distinguishes first level, incomplete class data and capped recovery', () => {
    expect(find({ mechanic: 'hit-points', kind: 'class' })).toHaveLength(78)
    expect(fact('core.class.strong-hero', 'hit-points')).toMatchObject({ minimum: 1, firstLevelMaximum: 8 })
    expect(fact('future.class.mecha-jockey', 'hit-points').encoding).toBe('hit-die')
    expect(find({ topic: 'recovery' })).toHaveLength(6)
    expect(find({ ruling: 'CORE-04' }).map(x => x.id)).toEqual(['core.talent.second-wind'])
    expect(fact('core.talent.second-wind', 'hit-points').cap).toBe('hit-points.maximum')
    expect(fact('future.trait.mutation-second-wind', 'hit-points').minimum).toBe(1)
    expect(find({ related: 'core.rule.natural-healing' })[0].id).toBe('fallout.feat.faster-healing')
  })

  it('retains typed skill modifiers, conditions and stacking references', () => {
    const repairs = find({ related: 'core.skill.repair' })
    expect(repairs).toHaveLength(5)
    for (const { facts: [f] } of repairs) {
      expect(f).toMatchObject({ type: 'competence', stacking: 'highest', stackingRef: 'core.rule.skill-modifier-stacking' })
      expect(f.condition).toBeTruthy()
      expect(f.evidence.bonusType).toBe(f.type)
    }
    expect(fact('core.rule.techie-jury-rig', 'skill-bonuses').bonus.byClassLevel[7]).toBe(4)
    expect(fact('apocalypse.rule.salvager-jury-rig', 'skill-bonuses').bonus.byClassLevel[7]).toBe(3)
    expect(find({ related: 'core.skill.gamble' })[0].facts).toHaveLength(1)
    expect(find({ ruling: 'CORE-12' })[0].facts).toHaveLength(2)
    expect(fact('core.feat.windfall', 'skill-bonuses').stacking).toBe('sum')
  })

  it('connects class lists to grants and preserves exceptional levels and unknown prerequisites', () => {
    const feats = find({ mechanic: 'bonus-feats' })
    expect(feats.filter(e => e.name === 'Bonus Feat')).toHaveLength(58)
    expect(summarize(feats).groups['bonus-feats']).toMatchObject({ reviewed: 6, flagged: 0, patterns: { class: 76, rule: 70 } })
    expect(fact('future.class.dogfighter', 'bonus-feats').levels).toEqual([1, 3, 6, 9])
    expect(fact('core.class.strong-hero', 'bonus-feats').levels).toEqual([2, 4, 6, 8, 10])
    expect(find({ related: 'core.feat.toughness' })[0].facts.map(f => f.mechanic)).toEqual(['bonus-feats'])
    for (const { facts: [grant] } of feats.filter(e => e.kind === 'rule')) {
      const owner = fact(grant.owner, 'bonus-feats')
      expect(owner.levels).toEqual(expect.arrayContaining(grant.levels))
      expect(owner.options).toEqual(grant.options)
    }
  })

  it('keeps four Darkvision records distinct at the CLI, including the unpublished spell', () => {
    const rows = cli('analyze-rules', '--mechanic', 'darkvision')
    expect(rows).toHaveLength(4)
    expect(rows.filter(x => x.publications.length).map(x => x.kind)).toEqual(['power', 'trait'])
    expect(rows.filter(x => x.facts[0].rulings?.includes('CORE-46')).map(x => x.id)).toEqual(['core.spell.darkvision'])
    expect(cli('find-rule', '--kind', 'class', 'Strong Hero')[0].record.id).toBe('core.class.strong-hero')
  })
})
