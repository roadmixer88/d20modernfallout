// Game effects only. Core PDF p. 216, Table 7-11. An asterisk marks a drain check.
// Fallout PDF pp. 85, 88. Keep the scorpion variants distinct.
export const hazardProfiles = [
  { name: 'Radiation sickness', hazard: 'radiation' },
  { name: 'Other ordinary disease', hazard: 'disease', airborne: 'optional' },
  { name: 'Other poison', hazard: 'poison' },
  ...[
    ['Filth fever (rat bite)', 12, '1d3 days', '1d3 Dex and 1d3 Con'],
    ['Anthrax', 16, '1d2 days', '1 Con', '1d4 Con*', 'optional'],
    ['Smallpox (Core)', 15, '2d4 days', '1 Str and 1 Con', '1d2 Str and 1d2 Con', 'optional'],
    ['Pneumonia', 12, '1d4 days', '1 Str', '1d3 Str and 1d3 Con', 'required'],
    ['Hantavirus', 14, '1 day', '1d2 Str', '1d2 Str* and 1d2 Con*'],
    ['Necrotizing fasciitis', 13, '1d6 days', '1 Con', '1d3 Con*'],
    ['West Nile virus', 12, '1d4 days', '1 Dex and 1 Con', '1d2 Dex and 1d2 Con*'],
    ['Salmonellosis', 13, '1 day', '1 Str and 1 Dex', '1 Str and 1d3 Dex'],
  ].map(([name, dc, incubation, initial, secondary = initial, airborne]) =>
    ({ name, hazard: 'disease', dc, incubation, initial, secondary, airborne })),
  { name: 'Lesser rad scorpion', hazard: 'poison', dc: 18, initial: '1d6 Str', secondary: '1d6 Str' },
  { name: 'Greater rad scorpion', hazard: 'poison', dc: 26, initial: '1d8 Str', secondary: '1d8 Str' },
]
