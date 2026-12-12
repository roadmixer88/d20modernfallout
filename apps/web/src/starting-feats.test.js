import { expect, test } from 'vitest'
import { startingFeatProblem } from '../../../packages/rules/starting-feats.js'

const character = {
  species: 'Human', className: 'Strong',
  stats: { scores: { STR: 13, DEX: 12 }, level: 1, bab: 1 },
  purchases: [{ name: 'Treat Injury', ranks: 3, grantedRanks: 1 }],
}

function problem(feats, changes = {}, occupation) {
  return startingFeatProblem({
    feats: feats.map(feat => typeof feat === 'string' ? [feat, 'Starting feat'] : feat),
    character: { ...character, ...changes },
    featAllowed: () => true,
    occupation,
  })
}

test('resolves feat chains in either order without counting unqualified feats', () => {
  expect(problem(['Cleave', 'power attack'])).toBe('')
  expect(problem(['Cleave', 'Power Attack'], {
    stats: { ...character.stats, scores: { STR: 12 } },
  })).toMatch(/requires/)
  expect(problem(['Great Cleave', 'Cleave', 'Power Attack'])).toContain('base attack bonus at least 4')
  expect(problem(['Armor Proficiency (powered)', 'Armor Proficiency (medium)', 'Armor Proficiency (light)'])).toBe('')
})

test('uses purchased and granted ranks and applies the campaign Fast Hero exception', () => {
  expect(problem(['Surgery'])).toBe('')
  expect(problem(['Surgery'], { purchases: [{ name: 'Treat Injury', ranks: 3.5, grantedRanks: 0 }] }))
    .toContain('treat injury ranks at least 4')
  const martialArts = [['Combat Martial Arts', 'Military']]
  const stats = { ...character.stats, bab: 0 }
  expect(problem(martialArts, { className: 'Fast', stats }, 'Military')).toBe('')
  expect(problem(martialArts, { className: 'Smart', stats }, 'Military')).toContain('Go back to Occupation')
})

test('requires eligible weapon proficiency and supports repeatable feats', () => {
  expect(problem([['Simple Weapons Proficiency', 'Class'], 'Weapon Focus (Club)'])).toBe('')
  expect(problem(['Weapon Focus (Club)'])).toContain('proficiency')
  expect(problem(['Weapon Finesse'])).toContain('needs a weapon')
  expect(problem(['Toughness', 'Toughness'])).toBe('')
  expect(problem(['Alertness', 'Alertness'])).toContain('repeating Alertness')
})
