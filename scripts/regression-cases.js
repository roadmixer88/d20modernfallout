import { relative } from 'node:path'

// Keep repeated parameterized cases, even if their printed names coincide.
export function caseInventory(suites) {
  const files = {}
  for (const suite of suites) {
    const file = relative(process.cwd(), suite.name).replaceAll('\\', '/')
    const names = files[file] ??= []
    for (const test of suite.assertionResults) {
      if (test.status !== 'passed') throw Error(file + ' ' + test.status + ' ' + test.fullName)
      names.push(test.fullName)
    }
    names.sort()
  }
  return Object.fromEntries(Object.keys(files).sort().map(file => [file, files[file]]))
}

export function missingCases(baseline, current) {
  const missing = []
  for (const [file, names] of Object.entries(baseline)) {
    const remaining = [...(current[file] ?? [])]
    for (const name of names) {
      const index = remaining.indexOf(name)
      if (index < 0) missing.push(file + ' ' + name)
      else remaining.splice(index, 1)
    }
  }
  return missing
}
