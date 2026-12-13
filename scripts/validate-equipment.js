import { closeSync, openSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline/promises'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { customFile, loadEquipmentCatalog, nameKey } from '../packages/compendium/equipment-catalog.js'
import { parseEquipment } from '../packages/compendium/custom-equipment.js'

const usage = `Usage: node scripts/validate-equipment.js [--json] <file.json> [more.json ...]
       node scripts/validate-equipment.js --append <file.json> [more.json ...]
       node scripts/validate-equipment.js --update <homebrew-id> <file.json>
       node scripts/validate-equipment.js --catalog [--json] [catalog.json]`

function suggestId(item, ids) {
  const slug = nameKey(item.name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item'
  const base = `homebrew.${item.stockUnit}.${slug}`
  let id = base
  for (let suffix = 2; ids.has(id); suffix++) id = base + '-' + suffix
  ids.add(id)
  return id
}

function review(file, names, ids, current) {
  try {
    const stat = statSync(file)
    if (!stat.isFile()) throw new Error('Expected a regular JSON file.')
    if (stat.size > 65536) throw new Error('File exceeds 64 KiB.')
    const text = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(file))
    const item = parseEquipment(text, current?.stockUnit, { strict: true })
    const key = nameKey(item.name)
    if (names.has(key) && (!current || key !== nameKey(current.name))) {
      throw new Error(`Duplicate name ${JSON.stringify(item.name)} in ${names.get(key)}.`)
    }
    names.set(key, JSON.stringify(file))
    const warnings = item.weightLb == null ? ['Weight missing. Carried totals will be incomplete.'] : []
    return { file, valid: true, warnings, suggestedId: current?.id ?? suggestId(item, ids), item }
  } catch (error) {
    return { file, valid: false, error: error.message }
  }
}

function showChanges({ id, source, ...previous }, next) {
  const fields = new Set([...Object.keys(previous), ...Object.keys(next)])
  const changes = [...fields].filter(key => previous[key] !== next[key])
  if (!changes.length) return false
  console.log(`Changes to ${JSON.stringify(previous.name)} (ID stays ${id}):`)
  for (const key of changes) {
    const before = JSON.stringify(previous[key]) ?? '(unset)'
    const after = JSON.stringify(next[key]) ?? '(removed)'
    console.log(`  ${key}: ${before} -> ${after}`)
  }
  if (changes.some(key => ['name', 'weightLb', 'magazineCapacity', 'ammunition'].includes(key))) {
    console.log('Saved inventory will refresh linked fields when players reload the updated catalog.')
    if (previous.magazineCapacity > (next.magazineCapacity ?? 0)) {
      console.log('Warning: Loaded counts above the new capacity will be reduced to fit.')
    }
  }
  return true
}

async function approve(question, destination) {
  console.log('Catalog:', destination)
  const prompt = createInterface({ input: process.stdin, output: process.stdout })
  const controller = new AbortController()
  prompt.once('SIGINT', () => controller.abort())
  prompt.once('close', () => controller.abort())
  try {
    const answer = await prompt.question(`${question}? [y/N] `, { signal: controller.signal })
    return /^(y|yes)$/i.test(answer.trim())
  } catch (error) {
    if (error.name === 'AbortError') return false
    throw error
  } finally {
    prompt.close()
  }
}

function saveApproved(destination, original, entries, updateId) {
  // Use the raw file, since the server adds source metadata when loading it.
  const raw = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(original))
  if (updateId) {
    const index = raw.findIndex(entry => entry.id === updateId)
    if (index === -1) throw new Error('Missing custom item ' + updateId)
    raw[index] = entries[0]
  } else {
    raw.push(...entries)
  }
  const staged = destination + '.tmp'
  const fd = openSync(staged, 'wx', statSync(destination).mode)
  try {
    try {
      writeFileSync(fd, JSON.stringify(raw, null, 2) + '\n')
    } finally {
      closeSync(fd)
    }
    loadEquipmentCatalog(staged)
    if (!original.equals(readFileSync(destination))) throw new Error('Catalog changed during review. Run the command again.')
    renameSync(staged, destination)
  } catch (error) {
    unlinkSync(staged)
    throw error
  }
}

export async function main(argv, destination = customFile) {
  let args
  try {
    args = parseArgs({ args: argv, allowPositionals: true, options: {
      help: { type: 'boolean', short: 'h' }, json: { type: 'boolean' }, catalog: { type: 'boolean' },
      append: { type: 'boolean' }, update: { type: 'string', multiple: true },
    } })
  } catch (error) {
    console.error(error.message, '\n' + usage)
    return 2
  }
  const { values, positionals } = args
  const updating = values.update !== undefined
  const updateId = values.update?.[0]
  const writing = values.append || updating
  const invalidMode = (writing && (values.json || values.catalog)) || (updating && values.append)
  const invalidFiles = updating ? values.update.length !== 1 || !updateId.trim() || positionals.length !== 1
    : values.catalog ? positionals.length > 1 : !positionals.length
  if (values.help || invalidMode || invalidFiles) {
    console.log(usage)
    console.log('Validation is read-only by default. Use --append for additions or --update ID for one replacement.')
    console.log('Each write mode requires confirmation and cannot be combined with other modes or --json.')
    console.log('Use --catalog to check the approved JSON array. No command deploys to the server.')
    return values.help ? 0 : 2
  }
  let catalog
  let original
  try {
    if (writing) original = readFileSync(destination)
    catalog = loadEquipmentCatalog(values.catalog ? positionals[0] ?? destination : destination, original)
  } catch (error) {
    if (values.json) console.log(JSON.stringify([{ valid: false, error: error.message }]))
    else console.error('INVALID catalog — ' + error.message)
    return 1
  }
  if (values.catalog) {
    const count = catalog.custom.length
    if (values.json) console.log(JSON.stringify([{ valid: true, count }]))
    else console.log(`VALID catalog — ${count} custom, ${catalog.items.length} total`)
    return 0
  }
  const current = updating ? catalog.custom.find(entry => entry.id === updateId) : undefined
  if (updating && !current) {
    console.error(`Unknown custom equipment ID ${JSON.stringify(updateId)}. Only existing homebrew entries can be updated.`)
    return 1
  }
  const ids = new Set(catalog.byId.keys())
  const results = positionals.map(file => review(file, catalog.names, ids, current))
  if (values.json) {
    console.log(JSON.stringify(results, null, 2))
  } else {
    for (const result of results) {
      const file = JSON.stringify(result.file)
      if (!result.valid) {
        console.error(`INVALID ${file} — ${result.error}`)
        continue
      }
      console.log(`VALID ${file}`)
      for (const warning of result.warnings) console.log('Warning:', warning)
      console.log(JSON.stringify({ id: result.suggestedId, ...result.item }, null, 2))
    }
  }
  if (results.some(result => !result.valid)) {
    if (values.append) console.error('Nothing appended. Correct the invalid files and try again.')
    return 1
  }
  if (!writing) return 0
  if (updating && !showChanges(current, results[0].item)) {
    console.log('No changes. Catalog left unchanged.')
    return 0
  }
  try {
    const batch = results.length === 1 ? 'this item' : `all ${results.length} items`
    const question = updating ? `Update ${current.id}` : `Append ${batch}`
    if (!await approve(question, destination)) {
      console.log(updating ? 'Canceled. Nothing updated.' : 'Canceled. Nothing appended.')
      return 0
    }
    saveApproved(destination, original, results.map(({ suggestedId, item }) => ({ id: suggestedId, ...item })), updateId)
    const action = updating ? `Updated ${current.id}` : `Appended ${results.length} ${results.length === 1 ? 'item' : 'items'}`
    console.log(`${action}. Deploy the updated catalog and restart the Node API.`)
    return 0
  } catch (error) {
    console.error(updating ? 'Could not update:' : 'Could not append:', error.message)
    return 1
  }
}

if (import.meta.main ?? process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2))
}
