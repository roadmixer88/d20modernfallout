import { disguiseBenefit } from './gender.js'
// Reviewed Core skill chapters 1–3, PDF pp. 50–76. Keep campaign-specific
// corrections and class information alongside these general skill procedures.
const summaries = {
  Balance: 'Move at half speed on success. Moving at full speed costs −5. Failure by 5 or more means a fall. Check again after taking damage.',
  Bluff: 'Oppose Sense Motive in an interaction. Success can produce a belief or a brief action. The target can still refuse a risky request.',
  Climb: 'Failure prevents progress. Missing by 5 or more means a fall unless secured. A climb under 10 feet reduces the DC by 5.',
  'Computer Use': 'Routine tasks need no check. For an unfamiliar system the GM sets the DC and time by its size. Use Research for public information.',
  Concentration: 'Check when a distraction threatens an action that needs full attention. Failure wastes the action. A retry does not undo the consequences.',
  Craft: 'Buy ranks separately for each specialty. Check for the required materials and tools, then roll against the project DC. Failure normally wastes materials.',
  'Decipher Script': 'Simple text is DC 20, standard codes DC 25 and intricate or exotic messages DC 30 or higher. Success conveys the general meaning of about one page per minute.',
  Demolitions: 'The GM makes the relevant secret check. Taking 10 is allowed. Taking 20 is unavailable.',
  Diplomacy: 'Oppose another negotiator or use the starting attitude set by the GM to determine the new attitude. Allow at least one full round. Retrying is usually ineffective.',
  Disguise: disguiseBenefit + ' The GM rolls once in secret against each relevant Spot check. Observers familiar with the person being impersonated check automatically.',
  Drive: 'Routine travel needs no check. A dramatic maneuver may require a move action and a check. Vehicle Expert grants +2.',
  'Escape Artist': 'Escaping a grapple or pin uses an attack action. Escaping a pin still leaves you grappled.',
  Forgery: 'The GM rolls secretly. Both creating and examining a document require literacy in its language.',
  Gamble: 'Resolve an opposed check. A stake at or below Wealth before purchase cannot change Wealth. Otherwise add the excess to the check.',
  'Gather Information': 'Spend 1d4 + 1 hours per attempt. Repeated inquiries can attract attention.',
  'Handle Animal': 'Teaching or training requires ranks. An untrained character can make a Charisma check for a known trick or to push the animal to perform a possible but unfamiliar action.',
  Hide: 'Oppose Spot. Moving at half speed or less has no penalty. Above half speed take −5, or −20 when attacking, running or charging.',
  Intimidate: 'Oppose 1d20 + target level or Hit Dice + applicable Will modifiers against fear. Fear immunity prevents this. Success grants temporary friendly treatment without a lasting attitude change.',
  Investigate: 'Search finds clues. Investigate analyzes them. The base DC is 15. Analysis takes a full round and collection takes 1d4 minutes per object.',
  Jump: 'For every 10 feet of speed below 30 feet take −6. For every 10 feet above 30 feet gain +4. The distance counts toward movement.',
  Knowledge: 'Each specialty is separate. Easy questions are DC 10, basic questions DC 15 and tough questions DC 20–30. An untrained Intelligence check covers common knowledge only.',
  Perform: 'Each specialty is separate. Allow several minutes to an hour or more. You can take 10 but cannot take 20 or retry the same performance for the same audience.',
}

export function withSkillSummary(record) {
  if (record.kind !== 'skill') return record
  const extra = summaries[record.name.split(' (')[0]]
  if (extra) record.description += '. ' + extra
  if (record.name === 'Jump') record.source.pdfPages = [66, 67]
  if (record.name.includes('Language')) {
    record.notes = record.notes.filter(note => !note.startsWith('The hero can automatically'))
    record.notes.push('Where permitted, each additional language costs one rank in this skill. No check is required.')
  }
  return record
}
