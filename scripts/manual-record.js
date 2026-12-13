// The catalog stores plain text, including GM-supplied strings. Escape it at
// the boundary, before inserting Markdown list markers or table delimiters.
function text(value) {
  return String(value).trim().replace(/\s+/g, ' ')
    .replace(/[\\|&<>*_\x60~#\[\]!]/g, char => '&#' + char.charCodeAt(0) + ';')
    .replace(/^([-+=])(?=\s|$)/, '\\$1')
    .replace(/^(\d+)([.)])(?=\s)/, '$1\\$2')
}

const field = (title, value) => `**${text(title)}** · ${text(value)}`
const label = key => key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase())
const words = key => key.replaceAll('-', ' ').replace(/\b\w/g, c => c.toUpperCase())

function cell(value, key) {
  if (value == null) return '—'
  if (Array.isArray(value)) return value.map(part => cell(part, key)).join(key === 'attack' ? '/' : ', ') || '—'
  if (typeof value === 'number' && value > 0 && !['level', 'note', 'meleeNotes', 'rangedNotes'].includes(key)) {
    return '+' + value
  }
  return text(value)
}

function table(columns, rows) {
  const line = cells => '| ' + cells.join(' | ') + ' |'
  return [
    line(columns.map(key => text(label(key)))),
    line(columns.map(() => '---')),
    ...rows.map(row => line(columns.map(key => cell(row[key], key)))),
  ].join('\n')
}

function classDetails(record) {
  const { advancement, progression, notes } = record
  const parts = []
  if (!record.description) {
    const human = advancement.humanSkillBase == null ? '' : ` (${advancement.humanSkillBase} for Humans)`
    parts.push(text(`Advanced class · Hit Die ${record.hitDie} · Base skill points ${advancement.skillBase}${human}`))
  }
  if (advancement.requirements && !notes.some(note => note.startsWith('Entry requirements'))) {
    parts.push(field('Entry requirements', advancement.requirements))
  }
  parts.push(field('Base action points', advancement.actionBase))
  if (record.classSkills) {
    const skills = record.classSkills.map(key => {
      const [name, specialty] = key.split('.')
      const skill = name === 'read-write-language' ? 'Read/Write Language' : words(name)
      return specialty && specialty !== '*' ? `${skill} (${specialty.replaceAll('-', ' ')})` : skill
    })
    parts.push(field('Class skills', skills.join(', ')))
  }
  if (advancement.talents?.length) {
    parts.push(field('Talents', advancement.talents.map(t => t.name).join(', ')))
  }
  if (advancement.bonusFeats.length && !notes.some(note => /bonus feat/i.test(note))) {
    const levels = record.featureChoiceLists?.bonusFeat?.levels
    const title = levels ? 'Bonus feats at levels ' + levels.join(', ') : 'Bonus feats'
    parts.push(field(title, advancement.bonusFeats.map(feat => feat.name).join(', ')))
  }
  parts.push(...notes.map(text))
  const rows = progression.rows.map(({ level, printedAttack, effects, featureChoice }) => {
    // Source books differ in their use of the .base and .bonus suffixes.
    const bonus = prefix => effects.find(effect => effect.target.startsWith(prefix))?.value
    return {
      level, attack: printedAttack, fortitude: bonus('save.fortitude'), reflex: bonus('save.reflex'),
      will: bonus('save.will'), defense: bonus('defense.'), reputation: bonus('reputation.'), feature: featureChoice,
    }
  })
  parts.push(table(['level', 'attack', 'fortitude', 'reflex', 'will', 'defense', 'reputation', 'feature'], rows))
  return parts
}

// Vehicle descriptions already contain the complete crew and movement summary.
function equipment(item) {
  const fields = []
  function add(title, value, suffix = '') {
    if (value != null && value !== '') fields.push('- ' + field(title, value + suffix))
  }
  add('Progress Level', item.progressLevel)
  add('Stock sources', item.stockSources?.join(', '))
  if (item.stockUnit !== 'reference') add('Unit', item.stockUnit.replaceAll('-', ' '))
  add('Pack quantity', item.packQuantity)
  add('Price', item.price)
  add('Weight', item.weightLb, ' lb')
  add('Size', item.size)
  add('Proficiency', item.proficiency)
  add('Armor category', item.category)
  add('Armor type', item.type)
  add('Defense bonus', item.equipmentBonus)
  add('Nonproficient Defense bonus', item.nonproficientBonus)
  add('Maximum Dexterity bonus', item.maxDexBonus)
  add(item.category === 'powered' ? 'Proficient armor check penalty' : 'Armor check penalty', item.armorPenalty)
  add('Proficient Strength bonus', item.strengthBonus)
  add('Move Silently penalty', item.moveSilentlyPenalty)
  add('Speed', item.speedFeet, ' ft')
  add('Damage reduction', item.dr)
  add('Action', item.action)
  add('Attack type', item.attackType)
  add('Damage', [item.damage, item.damageType].filter(Boolean).join(' '))
  add('Critical', item.critical)
  add('Range increment', item.rangeIncrementFeet, ' ft')
  add('Rate of fire', item.rateOfFire)
  add('Magazine capacity', item.magazineCapacity)
  add('Magazine type', item.magazineType)
  add('Ammunition', item.ammunition)
  add('Target', item.target)
  add('Area', item.areaFeet, ' ft')
  add('Reflex DC', item.reflexDC)
  add('Save', item.save)
  if (item.singleUse) add('Single use', 'Yes')
  add('Special', item.special)
  add('Effect', item.effect)
  add('Duration', item.durationMinutes, ' min')
  add('Chem family', item.families?.join(', ') || item.family)
  add('Addiction chance', item.addictionChancePercent, '%')
  add('Reuse interval', item.reuseIntervalHours, ' hr')
  add('Withdrawal', item.withdrawal)
  add('Withdrawal duration', item.withdrawalDuration)
  if (!item.withdrawalDuration) add('Withdrawal duration', item.withdrawalDurationMinutes, ' min')
  add('Condition', item.conditionText)
  add('Crash', item.crash?.description)
  add('Repeat use', item.repeatUse)
  if (item.recipe) {
    add('Crafting', `DC ${item.recipe.craftDc} · ${item.recipe.setup}`)
    add('Recipe inputs', item.recipe.inputs.join(', '))
  }
  return fields.join('\n')
}

export function recordMarkdown(record) {
  const parts = []
  if (record.classRef) parts.push(field('Class', `${words(record.classRef.split('.').at(-1))} level ${record.classLevel}`))
  if (record.trigger) parts.push(field('Trigger', record.trigger))
  // The overrides below carry structured requirements instead of prose.
  if (record.id === 'core.talent.linguist') {
    const count = record.prerequisites.args[0].args[1]
    parts.push(field('Prerequisite', `A rank in Speak Language or Read/Write Language for each of ${count} different languages.`))
  }
  if (record.id === 'core.feat.two-weapon-fighting') {
    parts.push(field('Prerequisite', `Dexterity ${record.prerequisites.args[1]}`))
  }
  if (record.id === 'core.feat.improved-two-weapon-fighting') {
    const [dexterity, , attack] = record.prerequisites.args
    parts.push(field('Prerequisites', `Dexterity ${dexterity.args[1]}, Two-Weapon Fighting, base attack bonus +${attack.args[1]}`))
  }
  if (record.unlock === 'wild-talent') {
    const { maximum, windowHours } = record.uses
    parts.push(text(`A progression feature or GM-approved milestone must unlock this feat before selection. Choose one level ${record.choices[0].powerLevel} power. Track its ${maximum} free uses per ${windowHours} hours separately from class powers.`))
  }
  if (record.rulesText || record.description) parts.push(text(record.rulesText || record.description))
  if (record.entries?.length) parts.push(record.entries.map(([title, detail]) => '- ' + field(title, detail)).join('\n'))
  if (record.stockUnit) parts.push(equipment(record))
  if (record.rows) parts.push(table(record.columns, record.rows))
  if (record.progression) parts.push(...classDetails(record))
  else parts.push(...(record.notes ?? []).map(text))
  parts.push(...(record.footnotes ?? []).map(text))
  return parts.filter(Boolean).join('\n\n')
}
