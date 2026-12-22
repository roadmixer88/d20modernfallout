import { expect, test, vi } from 'vitest'
import { loadCharacter } from './character-storage.js'
import {
  characterFileLimit, characterFilename, downloadCharacter, makeImportedCharacter,
  parseCharacterFile, readCharacterFile, serializeCharacter,
} from './character-file.js'

const now = new Date('2026-12-18T12:01:02.003Z')
const hero = { ...loadCharacter(), created: true, id: 'old', passiveVersion: 1 }
const file = changes => serializeCharacter({ ...hero, ...changes }, now)
const parse = changes => parseCharacterFile(file(changes))

test('character codec · portable envelope excludes roster, drafts, rolls and turn choices', () => {
  const sheet = JSON.parse(file({ notes: 'Applied', roster: [hero], history: ['roll'], combatChoices: { target: 15 },
    noteDrafts: ['Unapplied'], versions: {}, pending: {} }))
  expect(sheet).toEqual({ format: 'd20-modern-fallout.character', version: 1,
    exportedAt: now.toISOString(), character: { ...JSON.parse(JSON.stringify(hero)), notes: 'Applied' } })
  expect(JSON.parse(serializeCharacter(loadCharacter())).character).toMatchObject({ created: false, sampleOrigin: true })
})

test('character codec · filenames retain Unicode and remove unsafe characters without renaming the hero', () => {
  const name = '../山田 / Éowyn ?*'
  expect(characterFilename(name, now)).toBe('山田-Éowyn-2026-12-18.character.json')
  expect(characterFilename('...:/', now)).toBe('Character-2026-12-18.character.json')
  expect(parse({ name }).character.name).toBe(name)
})

test('character codec · download releases temporary resources even when the click fails', () => {
  const link = { remove: vi.fn(), click: vi.fn().mockImplementationOnce(() => { throw Error('cancel') }) }
  const revoke = vi.fn()
  vi.useFakeTimers()
  vi.stubGlobal('document', { createElement: () => link, body: { append: vi.fn() } })
  vi.stubGlobal('URL', { createObjectURL: () => 'blob:hero', revokeObjectURL: revoke })
  try {
    expect(() => downloadCharacter(hero)).toThrow(/download/)
    expect(downloadCharacter(hero)).toMatch(/\.character\.json$/)
    expect(link.remove).toHaveBeenCalledTimes(2)
    vi.runAllTimers()
    expect(revoke).toHaveBeenCalledTimes(2)
  } finally {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  }
})

test('character codec · preserves references and migrates ranks and totals on an independent copy', () => {
  const preview = parse({ initiativePlan: { before: hero.id, target: hero.name },
    equipped: { weaponIds: ['legacy-0'], armorId: 'legacy-1' },
    skills: [{ name: 'Jump', ranks: 1.5, purchasedRanks: 1.5, total: '+3' }],
    carriedWeight: ['Carried weight', 'wrong'] })
  const result = makeImportedCharacter(preview, 'new')
  expect(result.id).toBe('new')
  expect(result.initiativePlan.before).toBe('new')
  expect(result.skills[0]).toMatchObject({ ranks: 2, purchasedRanks: 2, total: '+4' })
  expect(result.equipped).toEqual(preview.character.equipped)
  expect(result.carriedWeight).toEqual(hero.carriedWeight)
  expect(preview.character.skills[0].ranks).toBe(1.5)
  expect(preview.character.initiativePlan.before).toBe('old')
})

test('character codec · warns about external initiative and catalog links without discarding possessions', () => {
  const inventory = [...hero.inventory, { name: 'Watch', catalogId: 'homebrew.watch', id: 'watch', quantity: 2 }]
  const json = file({ inventory, initiativePlan: { before: 'unrelated', target: 'Ally', replacesTurn: true } })
  const preview = parseCharacterFile(json, { status: 'ready', items: [] })
  expect(preview.warnings.join(' ')).toMatch(/Ally.*Watch/)
  const imported = makeImportedCharacter(preview, 'new')
  expect(imported.initiativePlan).toEqual({ replacesTurn: true })
  expect(imported.inventory.at(-1)).toMatchObject(inventory.at(-1))
  expect(parseCharacterFile(json, { status: 'ready', items: [{ id: 'homebrew.watch' }] }).warnings).toHaveLength(1)
})

test('character codec · bounds files before reading and accepts large applied notebooks', async () => {
  const text = vi.fn()
  await expect(readCharacterFile({ size: characterFileLimit + 1, text })).rejects.toThrow(/8 MiB/)
  expect(text).not.toHaveBeenCalled()
  const notebook = Array.from({ length: 200 }, (_, i) => ({ id: 'note-' + i, body: 'x'.repeat(10000) }))
  const result = await readCharacterFile(new Blob([file({ notebook })]))
  expect(result.character.notebook).toHaveLength(200)
})

test('character codec · rejects malformed envelopes and broken nested records before preview', () => {
  const conditions = [{ id: 'dose', kind: 'consumable', name: 'Super Stimpack', loss: '1d4-1', durationMinutes: 60 },
    { id: 'chem', kind: 'consumable', name: 'Voodoo', temporaryHp: 0,
      crash: { description: 'Fatigue', durationMinutes: 30, effects: [{ target: 'ability.STR', value: -2 }] } }]
  expect(parse({ conditions }).character.conditions).toEqual(conditions)
  const data = JSON.parse(file({}))
  for (const invalid of ['{', '{}', JSON.stringify({ ...data, version: 2 }),
    JSON.stringify({ ...data, exportedAt: 'yesterday' }), JSON.stringify({ ...data, format: 'equipment' })]) {
    expect(() => parseCharacterFile(invalid)).toThrow()
  }
  for (const changes of [
    { inventory: [...hero.inventory, hero.inventory[0]] },
    { inventory: [{ id: 'x', name: 'Stone', quantity: -1 }] },
    { equipped: { weaponIds: ['missing'] } }, { equipped: { weaponIds: [], armorId: 'missing' } },
    { equipped: { weaponIds: ['legacy-2'] } }, { equipped: { weaponIds: [], armorId: 'legacy-0' } },
    { mutationPoints: {} }, { advancementHistory: [{ level: 2, className: 'Strong', hpGain: {} }] },
    { attacks: [{ ...hero.attacks[0], attackRows: 123 }] }, { attacks: [{ ...hero.attacks[0], summary: 13 }] },
    { armor: [{ ...hero.armor[0], armorRows: [123] }] }, { armor: [{ ...hero.armor[0], summary: {} }] },
    ...[{ durationText: 7 }, { temporaryHp: {} }, { crash: 1 },
      { crash: { durationMinutes: 20, description: 'Fatigue', effects: [1] } }].map(fields =>
      ({ conditions: [{ id: 'one', name: 'condition', kind: 'dose', description: 'one', ...fields }] })),
    { skills: [{ name: 'Jump', ranks: -1 }] }, { classes: [{ name: 'Hero', levels: 0 }] },
    { conditions: [{ id: 'a', name: 'Custom', kind: 'custom', effects: [{ target: 'save.all', value: {} }] }] },
    { abilities: [hero.abilities[0]] }, { hp: 1.5 }, { play: [['Defense', {}]] }, { notebook: [{}] },
  ]) expect(() => parse(changes)).toThrow()
})

test('legacy files can omit advancement history or explicitly record no history', () => {
  expect(parse({ advancementHistory: null }).character.advancementHistory).toBeNull()
  expect(parse({ advancementHistory: undefined }).character.advancementHistory).toBeUndefined()
})

test('Charm specializations must be text when present and legacy blanks can be repaired', () => {
  const charm = { id: 'core.talent.charm', name: 'Charm' }
  for (const option of [null, 4, false, {}, []]) {
    expect(() => parse({ talents: [{ ...charm, option }] })).toThrow(/Charm specialization must be text/)
  }
  for (const option of [undefined, '', '  ', 'Genderfluid']) {
    expect(parse({ talents: [{ ...charm, option }] }).character.talents[0].name).toBe('Charm')
  }
})
