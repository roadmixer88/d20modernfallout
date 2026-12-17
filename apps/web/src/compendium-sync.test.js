import { expect, test } from 'vitest'
import { findCampaignRule } from '../../../packages/compendium/campaign-rules.js'
import past from '../../../rules/converted/past-player-options.json'
import maneuvers from '../../../rules/converted/future-tech-player-starship-maneuvers.json'

test('Past PDF pp. 35–36 and PAST-01 place Sweep at different levels', () => {
  const table = past.records.find(record => record.id === 'past.table.table-2-16-the-explorer')
  expect(table.rows.slice(0, 2).map(row => row.features)).toEqual(['Track', 'Trailblazing, sweep'])
  const explorer = findCampaignRule('past.class.explorer')
  expect(explorer.progression.rows.slice(0, 2).map(row => row.featureChoice)).toEqual(['Track, sweep', 'Trailblazing'])
})

test('FUTURE-15 requires the opposing check and the size-adjusted DC for a damaging sideswipe', () => {
  const action = maneuvers.records.find(record => record.id === 'future-tech.action.starship-sideswipe')
  expect(action.campaignCheck).toMatchObject({ basePilotDC: 15, mustWinOpposedPilotCheck: true, damageOnFailure: false })
  expect(maneuvers.records.find(record => record.id === action.campaignCheck.modifiersTable).rows.length).toBeGreaterThan(0)
})
