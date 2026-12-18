// Run in the project root on both Windows and Linux. Never reuse a stale test result.
import { mkdirSync, mkdtempSync, copyFileSync, unlinkSync, rmdirSync, readFileSync, writeFileSync } from 'node:fs'
import { caseInventory, missingCases } from './regression-cases.js'
import { resolve } from 'node:path'
import { spawnSync } from 'node:child_process'

mkdirSync('reports', { recursive: true })
const directory = mkdtempSync(resolve('reports/run-'))
const output = resolve(directory, 'vitest.json')
const result = spawnSync(process.execPath, [
  resolve('node_modules/vitest/vitest.mjs'), 'run', '--maxWorkers=4',
  '--reporter=default', '--reporter=json', '--outputFile.json=' + output,
], { stdio: 'inherit' })
if (result.error) throw result.error
if (result.status !== 0) process.exit(result.status ?? 1)
copyFileSync(output, 'reports/vitest.json')
unlinkSync(output)
rmdirSync(directory)
process.argv.push('--results')
await import('./rules-coverage.js')
const baseline = 'docs/regression-cases.json'
const cases = caseInventory(JSON.parse(readFileSync('reports/vitest.json', 'utf8')).testResults)
const previous = JSON.parse(readFileSync(baseline, 'utf8'))
const missing = missingCases(previous, cases)
const added = missingCases(cases, previous)
if (process.argv.includes('--update-tests')) {
  if (missing.length) console.warn('Review removed or renamed regression cases before accepting this update.\n' + missing.join('\n'))
  console.log(added.length + ' added, ' + missing.length + ' removed from the regression inventory.')
  writeFileSync(baseline, JSON.stringify(cases, null, 2) + '\n')
} else {
  if (missing.length) throw Error('Missing regression tests. Restore them or review intentional replacements with npm run coverage:baseline.\n' + missing.join('\n'))
  if (added.length) throw Error('Pin new tests with npm run coverage:baseline and review the diff.')
}
