import { reflexDamage } from './damage.js'

// Future pp. 67, 69. FUTURE-33 resolves the conflicting radius.
// FUTURE-34 limits Reflex to direct damage. Other effects resolve separately.
export const burstProfiles = {
  Concussion: { radius: 10, dice: 4, type: 'nonlethal' },
  EMP: { radius: 20, dice: 5, type: 'electricity' },
  Fireflush: { radius: 10, dice: 3, type: 'fire' },
  Tangler: { radius: 5 },
}

export function burstEffect({ profile, target, attachments, reflex, amount, fortitude, hits, dex }, hero = {}, armor) {
  const { dice, type } = burstProfiles[profile]
  if (profile === 'Tangler') {
    if (![hits, dex].every(n => Number.isSafeInteger(n) && n > 0) || !Number.isSafeInteger(hits * 2)) return {}
    return { penalty: hits * 2, immobilized: hits * 2 >= dex }
  }
  if (profile === 'Concussion' && !['Living', 'Enhanced'].includes(target)) return { immune: true }
  const emp = profile === 'EMP'
  if (emp && ['Living', 'Equipment'].includes(target)) return { immune: true }
  const enhanced = emp && target === 'Enhanced'
  if (enhanced && !(Number.isSafeInteger(attachments) && attachments > 0)) return {}
  const count = enhanced ? Math.min(attachments, dice) : dice
  const result = { count, type }
  if (enhanced && fortitude) {
    result.stun = fortitude === 'pass' ? 'No stun' : 'Stunned for 1d4 rounds'
    if (fortitude === 'one') result.attachmentDamage = attachments
  }
  if (Number.isSafeInteger(amount) && amount >= count && amount <= count * 6 && reflex) {
    result.direct = reflexDamage(hero, armor, amount, reflex === 'pass', true)
  }
  return result
}
