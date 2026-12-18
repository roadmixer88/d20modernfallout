import { test, expect } from 'vitest'
import { caseInventory, missingCases } from '../../../scripts/regression-cases.js'

test('The regression gate detects a lost parameter case even with a surviving matching title', () => {
  const title = '490a-H6 load'
  const suite = { name: 'load.test.js', assertionResults: [{ fullName: title, status: 'passed' }] }
  const current = caseInventory([suite])
  const previous = caseInventory([suite, suite])
  expect(missingCases(previous, current)).toEqual(['load.test.js ' + title])
  expect(missingCases(current, previous)).toEqual([])
})

test.each(['skipped','todo','pending','failed'])('The regression gate rejects a %s test', status => {
  expect(() => caseInventory([{ name: 'suite.test.js', assertionResults: [{ fullName: 'case', status }] }])).toThrow(status)
})
