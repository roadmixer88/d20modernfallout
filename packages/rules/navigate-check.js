// Core PDF p. 69, Fallout pp. 13–14 and Future pp. 9–16.
export const trips = [['A few hours', 20], ['A day or two', 22], ['Up to a week', 25], ['More than a week', 28]]

export function navigatePreview(character, { mode, duration, home, route, sensors, total, recovery, failures }) {
  if (mode === 'Position') return 'DC 15 · Use natural landmarks or stars under a clear night sky. Take 20 allowed.'
  if (mode === 'Branch') return 'DC 20 · Choose a path to a known destination. Later checks may reveal a wrong turn.'
  if (mode === 'Starship') {
    if (route) return 'No course check required.'
    if (!sensors) return 'Require a working Class II sensor array or better.'
  }
  const dc = trips[duration][1]
  const base = 'DC ' + dc + ' · '
  if (!total || !Number.isSafeInteger(Number(total))) return base + 'Enter a whole Navigate total.'
  if (Number(total) >= dc) return base + 'Best reasonable course at normal travel time.'
  if (dc - Number(total) <= 5) return base + 'Double travel time.'
  if (mode === 'Overland' && character.background === 'Tribal' && home)
    return base + 'Tribal home territory prevents getting lost. Double travel time.'
  const lost = base + 'Lost halfway after normal travel time. Recovery DC 20.'
  if (!recovery || !Number.isSafeInteger(Number(recovery))) return lost
  if (Number(recovery) < 20) return lost + ' Add half a day and retry.'
  const count = Number(failures)
  if (!failures || !Number.isSafeInteger(count) || count < 0) return lost + ' Enter prior failed attempts.'
  return lost + ' Recovered. Total time equals twice normal plus ' + count / 2 + ' days.'
}
