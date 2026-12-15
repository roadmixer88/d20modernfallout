import { communities } from './manual-community-art.js'
import { species } from './manual-species-art.js'

// Transparent line drawings on the reader's paper. Keep labels in the HTML.
// Embedded SVGs see the color scheme of their <img>, including manual overrides.
export const badgeArt = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="80" height="80" color="#4b5928" fill="currentColor">
<style>@media (prefers-color-scheme: dark) { svg { color: #bbc98b } }</style>
<circle cx="40" cy="40" r="37" fill="none" stroke="currentColor" stroke-width="4"/>
<path d="M7 41l10-5v-9h5v7h3V19l4 2 5-4v20h4V25h4V11h2v14h3v14h4V23l7 4v8h5v-4h4v7l6 3-1 4H8zM9 48h32Q27 51 21 67Q12 60 9 48M71 48H51Q39 51 61 65Q68 59 71 48M44 49Q32 55 32 72L41 73Q35 56 44 49M45 52Q42 62 52 71L46 73Q41 59 45 52"/>
</svg>`

// Each drawing has a pen outline, solid ink and optional pencil strokes.
// Work at 120 × 80 with a clear margin around every subject.
const ring = (x, y, r) => `M${x-r} ${y}a${r} ${r} 0 1 1 ${2*r} 0a${r} ${r} 0 1 1 ${-2*r} 0z`
const star = 'M60 17l6 15 17 1-13 11 4 16-14-9-15 9 5-16-13-11 17-1z'
const chapters = {
  'Getting started': [ // dog-eared field guide
    'M33 63Q23 61 28 51L42 9l55 9-14 43-52-7q-5 4 0 7l50 7 2-7M35 54L49 11M54 20l30 5-4 12-30-4zM53 26l18 2',
    'M30 53L42 10l5 1-13 43ZM51 58l12 1-6 14-4-6-7 3z',
  ],
  Characters: [ // portrait card
    'M16 17l85-4q4 0 4 4l2 41-87 6q-4 0-4-4zM23 25l31-2 2 31-31 2zM32 39q0 11 7 10 6-1 6-11M63 25l32-1M64 31h19M64 39l29-1M65 45l13-1',
    'M30 41q-2-16 13-12l5 5-3 6-4-6-11 7M27 55q8-12 23-2z',
    'M79 53l5 3 12-13',
  ],
  Classes: [ // embroidered chevrons
    'M28 25L60 8l32 17-1 27-31 19-31-17zM33 30l27-15 27 14M34 48l26 16 26-16',
    'M34 35l26-14 26 14-1 7-25-12-26 13zM34 48l26-13 26 13-9 5-17-9-17 9z',
  ],
  Skills: [ // raised boot crossing split board
    'M27 7l5 16-4 7 8 22 13-3 4-4q12 1 33-9 6-11-9-10l-16-1-9-6-4-14M32 23l18-6M54 20l-5 7M61 25l-4 6M67 26l-3 6M35 46l12-4M52 41q16-2 34-10M9 57h35l-5 6 10 7-39-1M77 56l34-1M78 57l-8 4 12 2-6 6 34-1M19 63h13M94 61h11',
    'M34 46l14-5 2 7-14 5zM53 41q18-3 34-11l-1 7-32 9z',
    'M50 55l5 6M64 52l-2 7M54 72l4-5',
  ],
  'Feats & perks': [ // medal
    'M36 8h48v18L70 38M50 38L36 26M43 9v15l13 9M76 9v14l-12 10'+ring(60,51,19),
    'M50 9h19v14l-9 6-10-6zM60 38l3 9h10l-8 6 3 9-8-6-8 6 3-9-8-6h10z',
  ],
  Equipment: [ // repaired transistor radio
    'M18 30l77-3 7 5v31l-7 5-77-1zM95 28v39M24 30L47 7M32 29v-8l42-2 1 8M25 40h30M25 45l31-1M25 50h30M25 55l30-1M26 60l28-1M62 34h27v7H62z'+ring(76,54,9),
    'M73 54l9-6-4 9zM95 29l7 3v31l-6 4zM39 24l5-6 7 1-4 5z',
    'M75 33l-1 9M89 17l3-8M96 20l10-5',
  ],
  Combat: [ // boxing glove
    'M28 57l7-17Q31 10 56 8C82 5 95 17 90 31l-5 9Q97 56 65 58l-5 13zM35 43l30 12M83 39q-18-10-16 3M42 46l6-11M44 53l9 4',
    'M28 57l2-5 32 13-2 6zM79 37q-13-4-12 11l-5-7q1-13 17-4',
    'M95 13l7-6M98 20l12-1',
  ],
  Vehicles: [ // tire in motion
    ring(65,39,29)+ring(65,39,18)+ring(65,39,6)+'M61 10Q29 8 28 39q0 26 28 28M20 22l15 1M9 31h14M12 48h14M22 56h12M39 71h67M59 26l2 4M78 36l-4 1M59 51l2-4',
    'M31 29l8-2-2 7-8 1zM29 43l8 1 2 7-8-1zM38 59l7 1 6 5-8-1z'+ring(65,39,3),
  ],
  'Wasteland survival': [ // canteen
    'M49 20V9l21-1v12q26 7 17 41-4 11-30 10Q31 71 31 58q-5-32 18-38M49 16h21M41 25q20 8 38 0M31 41q19-10 28 5 13-16 29-6M39 49l2 10M70 13q14-2 12 14',
    'M49 16h21v5H49zM53 30l14-1-1 16-7 6-6-7z',
  ],
  'Campaigns & factions': [ // crossed pennants
    'M23 10l56 62M97 9L41 71M27 14L56 9l-8 9 9 5-16 7M93 14l-31-5 9 9-8 4 16 8M55 48l8 7M65 48l-8 7',
    'M28 14l8-1 13 13-8 4zM93 14l-31-5 9 9-8 4 16 8z',
  ],
  'Powers & magic': [ // spellbook
    'M60 45q-14-10-37-7L13 60q32-3 47 9 16-12 47-10L96 37q-24-2-36 8v22M14 61v5q27-4 46 6 23-10 47-7v-6M29 45l18 1M27 50l13 1M73 47l16-2M76 52l16-2M39 17l5 7M77 22l7-8',
    'M60 6q1 16 14 16-13 1-14 16-1-15-14-16 14 0 14-16',
    'M27 27l7 1M90 26l6-2',
  ],
  'Future technology': [ // service robot
    'M28 26l62-2 3 37-63 3zM28 36h-8v18h9M92 35h7l1 17-7 1M53 24l-7-11M44 54l31-2M50 53v5M57 53v4M64 53v4M71 53v4M46 64v6h30v-8'+ring(45,10,4)+ring(47,40,8)+ring(73,39,8),
    ring(49,40,4)+ring(75,39,4)+'M22 38h6v14h-6zM93 36h5v14h-5z',
  ],
  'Space travel': [ // planet and distant launch
    'M30 47C15 6 70-7 79 29M78 43Q65 78 36 56M26 39C-16 69 58 52 88 35Q110 21 77 26M41 22l7-4M87 55q5-9 21-10-3 10-16 14zM86 61l-12 8',
    'M11 54q17 4 69-17-33 18-64 20zM96 48l12-3-5 8z',
  ],
}

const shield = 'M34 17L60 9l26 8q3 38-26 54Q31 54 34 17z'
const brim = 'M28 46q1-35 33-35 30 1 31 35M24 46l73-1v8l-73 1z'
const lens = ring(48,32,20)
const eye = 'M29 40q30-33 62 0-30 32-62 0z'+ring(60,40,11)
const wings = 'M40 35L8 27l6 9 19 5-13-1 6 7 15 2M80 35l32-8-6 9-19 5 13-1-6 7-15 2'
const core = {
  'Strong Hero': ['M23 32h74v12H23zM16 23h13v32H16zM91 23h13v32H91z',
    'M30 17h10v44H30zM80 17h10v44H80z','M13 14l6 4M107 15l-5 4'],
  'Fast Hero': ['M12 26h23M7 38h18M19 52h27M51 14l19-2 9 21-14 9-20-16zM75 19l14 22-13 24-6-2 6-22-9-6',
    'M65 40L48 69H30l3-5 11-2 8-26zM53 16l-8 11-17 3 1 5 20-2 12-12z'+ring(78,12,7)],
  'Tough Hero': [brim+'M36 54q25 33 48-1M41 23l9-4M78 12l-8 15 10 1-7 9',
    'M26 47h69v4H26zM39 55l18 11 9 2-11 2z'],
  'Smart Hero': [ring(36,44,18)+ring(84,44,18)+'M54 43q5-7 12 0M18 43l6-24 8-3M102 43l-7-25-8-2M27 42l8-8M75 42l8-8',
    'M16 40h6v7h-6zM98 40h6v7h-6z'],
  'Dedicated Hero': [ring(58,40,28)+ring(58,40,23)+'M46 58l12-23 12-13-7 21zM58 9V5M28 40h-5M89 40h6',
    'M46 58l17-16-8-5z','M55 37l15-15-7 20'],
  'Charismatic Hero': ['M20 24q0-9 9-9h60q10 0 10 10v24q0 7-10 7H50L32 69l3-13Q19 57 20 48z',
    ring(41,36,4)+ring(60,36,4)+ring(79,36,4)],
  Soldier: ['M30 22q6-20 25-12l35 9M31 23l29-4 7 44-31 5zM65 24l23-7 10 39-29 9M43 43l13-2M43 49l13-2M44 55l8-1',
    ring(45,29,4)+'M64 26l6-2 5 37-7 2z'],
  'Martial Artist': ['M17 26q45 9 86 0v17q-26 7-40 2M51 45l-34-2zM47 30l15-5 11 12-10 14-12-5zM57 30l8 12',
    'M50 44L29 59l6 10 22-21zM64 49l13 19 10-6-15-22z'],
  Gunslinger: ['M31 42l5-22q0-11 13-6l11 4 14-5q10-2 10 7l6 22M33 34q26 7 55 0M31 41Q4 26 9 42q44 33 102 1 7-16-21 0M25 46q32 13 70 0',
    'M33 34q25 7 54 0l2 8q-31 8-58 0z'],
  Infiltrator: ['M15 24q45 11 90 0l-8 22q-29 23-37-2-11 25-37 2zM18 31l-9 25 12-5',
    'M28 36l22 3q-8 13-22-3M92 36l-22 3q8 13 22-3'],
  Daredevil: ['M21 47q3-42 42-38 31 3 33 30H67l-8 13 37-2-6 16-53 2zM68 39l-5-12 29-1M40 48h9M76 57l8-1',
    'M58 52l9-13h29l-5 10zM26 34L42 14l7-2-17 27z'],
  Bodyguard: [shield+ring(60,31,8),'M44 49q16-23 32 0l-16 14z'],
  'Field Scientist': ['M49 11h23v6h-5v14l21 32q2 5-6 5H36q-7 0-3-7l20-30V17h-4zM52 17h14M50 45l19 1'+ring(60,37,3),
    'M48 50q5 3 24 0l9 13H39z'],
  'Field Medic': ['M21 25l77-2 1 43-78 1zM43 24v-9q0-5 6-5h21q6 0 6 5v8M49 24v-8h21v7M31 25v40M89 24v41',
    'M23 32h7v8h-7zM90 32h8v8h-8z','M56 32h8v9h9v8h-9v9h-8v-9h-9v-8h9zM58 34l4 22M49 45h22'],
  Investigator: [lens+ring(48,32,16)+'M38 31l9-9M61 47l8 7 6-7-9-7','M68 56l8-10 21 17-8 9z'],
  Techie: ['M47 34L80 65l10-9-34-32Q56 9 39 8l9 12-9 8-12-9q0 18 20 15z'+ring(79,55,3),
    'M48 30l3-3 22 20-3 3z'],
  Personality: ['M45 25q0-17 15-17t15 17v11q0 16-15 16T45 36zM37 32q0 26 23 26t23-26M60 59v9M42 69h36M46 22h9M46 29h9M46 36h9M65 22h9M65 29h9M65 36h9',
    'M43 69l9-5h16l10 5z'],
  Negotiator: ['M14 19h53v26H43L29 55V45H14zM67 33h37v24H90v12L75 57H53V45M25 29h30M25 35h17',
    ring(74,46,3)+ring(84,46,3)+ring(94,46,3)],
  'Shadow Slayer': ['M70 9a32 32 0 1 0 18 50Q47 64 70 9M43 42l4 5',
    'M70 9Q27 15 40 51q-3-26 30-42M78 17l4 9 10 3-10 3-4 9-3-9-10-3 10-3z'],
  Occultist: [eye+'M60 6v11M37 12l7 10M83 12l-7 10M60 64v10M37 68l7-10M83 68l-7-10',ring(60,40,6)],
  Telepath: ['M43 66l-1-12q-18-27 5-39 25-8 26 16l7 11-8 1-2 11-12 1v11M83 25q10 9 2 17M91 18q16 14 3 30'+ring(51,33,8),
    'M34 35q-3-23 22-22 12 1 14 10l-18-5-13 7z'+ring(51,33,3)],
  'Battle Mind': [brim+'M42 54l-5 13M77 54l5 13','M62 15L47 33h12l-3 10 17-18H61zM27 52h66l-2 5H30z'],
  Mage: ['M34 45Q56 12 85 7L69 25l14 22q40 9 9 17-28 8-70-4-23-10 12-15M34 45q30 12 49 2',
    'M39 38q20 10 39 1l5 8q-20 10-49-2zM56 26l2 6 7 2-7 1-2 5-2-6-6-2 6-1z'],
  Acolyte: ['M48 36q14 4 24 0v28H48zM32 64h56l-9 6H39zM60 39v-9M60 30q-12-3 0-22 14 19 0 22M39 16l7 6M81 16l-7 6',
    'M49 37l5 2v23h-5zM57 29l3-9 4 9z'],
}

export function manualArt({ title, cell }) {
  const drawing = communities[title] ?? chapters[title] ?? core[title] ?? wasteland[title] ?? future[title] ?? past[title] ?? species[title]
  if (!drawing) throw new Error('Missing manual illustration for ' + title)
  const [line, ink, pencil] = drawing
  return `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160" viewBox="0 0 120 80" fill="none" stroke-linejoin="round" stroke-linecap="round">
<style>svg { color: #211f19 } @media (prefers-color-scheme: dark) { svg { color: #f4e8d2 } .pencil { stroke: #f18c76 } }</style>
<path d="${line}" stroke="currentColor" stroke-width="${cell ? 3.4 : 2.2}"/>${ink ? `<path d="${ink}" fill="currentColor"/>` : ''}${pencil ? `<path class="pencil" d="${pencil}" stroke="#a23927" stroke-width="2.5"/>` : ''}
</svg>`
}

const skull = 'M42 45Q26 10 60 11q32-1 19 34l-8 6v12H49V51zM55 56v7M64 56v7'
const sockets = ring(48,35,6)+ring(71,35,6)+'M60 40l-5 8h10z'
const claw = 'M28 26Q45 4 55 21l16 4 20 17-11 15-7-8-15 9-15 11 2-17-12-14zM41 29Q31 21 35 7l13 14M75 45l-17 5'
const boot = 'M30 10l31 2-1 27q8 11 27 12 10 1 9 15l-66 1 1-21zM45 21h16M46 28h14M46 35h13'
const paw = ring(35,34,7)+ring(51,21,7)+ring(70,21,7)+ring(85,34,7)+'M38 59Q60 17 82 59q4 12-22 6-24 6-22-6z'
const chip = 'M35 17h50v46H35zM44 17V8M55 17V8M66 17V8M77 17V8M44 63v9M55 63v9M66 63v9M77 63v9M35 29h-9M35 42h-9M35 54h-9M85 29h9M85 42h9M85 54h9'
const wasteland = {
  Moreau: ['M37 33L29 9l24 11h14L91 9l-8 25-4 20-19 14-20-16zM43 32l9 5M77 32l-9 5M60 47v8l-7 3M60 55l7 3','M52 44h16l-8 8zM35 16l10 9-7 2zM85 16l-10 9 7 2z'],
  Human: ['M21 69q5-14 28-17l2-7q-15-23 0-32 22-10 24 12l-7 21 2 7q24 3 28 16M46 54l14 12 14-12M52 32h2M64 32h2M56 40h7','M44 33q-7-25 18-25 15 1 13 21l-9-10-19 6z'],
  Ghoul: [skull+'M45 21l8 5 4-5M72 15l-4 8M33 69l15-7M71 62l16 8',sockets],
  'Super Mutant': ['M12 66l14-23 14-4 4-23 30-3 8 27 15 4 11 22M40 39l6 17 25 1 11-17M49 46h21M37 51l10 14M82 51l-9 14','M42 24l16 5-2 4-14-3zM78 24l-16 5 2 4 14-3zM54 40l5-6 7 6z'],
  Deathclaw: [claw,'M55 28l12 5-9 2zM76 39l7 3-5 2zM34 37l-13 2 14 5-9 7 16 1z'],
  Knight: ['M36 25Q57-5 83 24l-2 33-22 12-20-13zM36 25l24 6 23-7M60 33v35M47 42v9M53 43v11M69 43v11M75 42v9','M37 26l23 5 23-6-1 7-22 6-22-5z'],
  Paladin: [shield,'M54 17h12v10h10v10H66v20l-6 5-6-5V37H44V27h10z'],
  Scribe: ['M33 69Q57 13 93 10L78 34l-17 5 9 1-21 12zM32 69l46-47M24 70h65','M48 46q14-33 45-36L63 27z'],
  Overseer: [eye+ring(60,40,31),'M55 30h10v20H55zM35 16l6-5 3 6-6 4z'],
  'Vault Security Officer': [shield+ring(60,36,16)+ring(60,36,5),'M58 21h4v10h-4zM47 45l9-8 3 4-10 7zM72 45l-9-8-3 4 10 7z'],
  'Old Ass Ghoul': [skull+'M23 26h75M33 24l10-16 31 1 14 16M42 49l-19 8v7',sockets+'M31 26l8-10h43l6 9z'],
  'Glowing One': [skull+'M28 13l7 8M85 20l8-9M21 40h11M88 40h11M29 64l8-9M83 55l9 9', 'M60 40l-5 8h10z',ring(48,35,5)+ring(71,35,5)],
  'Scourge of the Wastes': ['M15 60l79-42M28 15l70 45M27 24L9 30l9-18zM101 50l8 17-17 2z','M36 20l7-10 4 17zM79 27l3-17 9 12zM48 43l-2 19-9-12zM69 47l13 15 4-12z'],
  Commander: ['M20 23l41-14 39 15-14 18H34zM33 44q26 39 54 0M50 22h20l-10 9z','M30 36h60l-4 10H34zM38 48q22 13 44 0-21 27-44 0'],
  'Cult of Tech': [chip,'M56 24h8v10h9v8h-9v13h-8V42h-9v-8h9z'],
  Warlord: ['M26 16l21 18 12-24 14 24 21-18-11 43H36zM34 49h52M36 63h48',ring(60,40,5)+'M35 51h50l-2 8H37z'],
  'Master Tech': [chip+'M46 47V30h17M74 33v17H58',ring(45,49,4)+ring(75,31,4)+ring(63,30,3)+ring(58,50,3)],
  'Raider Ringleader': [ring(59,40,22)+ring(59,40,29),'M55 20l5-15 5 15zM80 34l19 6-19 6zM55 60l5 15 5-15zM38 34l-19 6 19 6zM51 34h17L54 47z'],
  Shaman: [ring(60,29,21)+'M41 19l38 17-20-28-1 42 20-30-37 17 18 13M46 45v16M60 49v18M74 45v16',
    'M46 55q-8 4-2 14l4-9zM60 60q8 7 0 13zM74 55q8 4 2 14l-4-9z'],
  Chieftain: ['M34 52L16 26l19 4 7 12-8-28 16 9 10 17 1-32 13 10-5 22 20-24 2 15-8 13 21-10-15 24M31 53l59-1v12H31z',
    'M34 53l8 11 7-11 8 11 8-11 8 11 9-11z'],
  'Hunter/Warrior': [paw,'M30 24l-3-11 8 9zM49 11l1-7 4 7zM67 11l4-7 1 7zM86 24l6-11-1 11z'],
  Wanderer: [boot+'M17 72h84','M31 60h65v7H54l-2-3-4 4H30zM34 12h10l-1 29H33z'],
  'Den Mother': [paw,ring(51,54,6)+ring(69,54,6)],
  'Alpha Male': ['M26 65L42 11l7 8-10 46zM51 65l12-56 8 10-8 46zM76 65l11-50 7 8-7 42z','M29 62l13-47-6 47zM54 62l10-47-4 47zM79 62l9-42-4 42z'],
  'Enclave Enhanced Deathclaw': [claw+'M41 24l25-3 9 15-29 6zM34 56l11-6 10 10-9 9z','M44 26l21-2 6 10-24 5z','M52 31h12'],
  Peacekeeper: ['M30 67Q75 48 86 10M73 33q-7-20 19-25-2 20-19 25M45 58q-18 4-22-15 19-3 22 15M60 49q15-9 26 3-18 12-26-3',
    'M55 52Q35 37 53 22q14 17 2 30M70 39Q86 22 99 34 87 47 70 39'],
}
const globe = ring(60,40,27)+'M33 40h54M39 24q21 8 42 0M39 56q21-8 42 0M60 13q-24 28 0 54 24-26 0-54z'
const crest = ring(60,40,19)
const helix = 'M41 9q0 17 19 30 19 12 19 32M79 9q0 17-19 30-19 12-19 32M42 15h36M48 25h24M48 54h24M42 64h36'
const future = {
  Ambassador: [globe+'M19 40q1 26 27 31M101 40q-1 26-27 31','M23 54Q5 45 19 31zM35 66Q17 66 16 53zM97 54q18-9 4-23zM85 66q18 0 19-13z'],
  Dogfighter: [wings+crest,'M60 24l11 25-11-6-11 6z'],
  Dreadnought: ['M26 19l34-9 34 9-6 41-28 10-28-10zM36 20v32l24 9 24-9V20M60 61v9','M42 22l18-5 18 5v15l-18 7-18-7zM51 48l9 2 9-2-9 8z'],
  Engineer: [ring(60,40,10)+'M50 20V9h20v11l10 6 9-5 8 15-10 5v7l8 6-9 13-11-7-5 2v9H50v-9l-7-3-9 6-9-13 9-6V36l-9-5 8-13 9 6z',ring(60,40,5)],
  Explorer: [ring(60,40,30)+'M36 57l18-27 8 10 9-15 15 30M34 49h50'+ring(49,22,4),'M41 49l13-19-1 12-5 7zM60 49l11-24-2 15-4 9z'],
  'Field Officer': [wings+crest+'M49 47l11-7 11 7','M48 35l12-8 12 8-1 6-11-7-11 7z'],
  'Helix Warrior': [helix,'M40 9q0 18 20 31 16 13 17 31h5Q79 47 61 37 44 25 44 9z'],
  'Space Monkey': [ring(60,40,31)+ring(60,40,25)+'M40 48q7 11 20 3 13 8 20-3M53 35l5 4M67 35l-5 4M29 33h-8v18h9M91 33h8v18h-9','M40 29q17-15 39-4-26-4-39 4M54 46h12l-6 4z'],
  Swindler: ['M23 19l39-8 7 14 24 7-12 39-41-11 8-34 21-1M25 20l9 42 9-5M55 31l5 2M76 63l4-1','M69 35l7 15-13 7-5-14z'],
  Technosavant: [chip+ring(60,40,15),'M49 34l10 6-10 6 3-6zM61 45h10v3H61z'],
  Tracer: [ring(60,40,25)+ring(60,40,12)+'M60 40L85 15M60 10v9M29 40h8M60 60v9M82 40h9',ring(46,28,3)+ring(74,47,3),'M60 40l15-21'],
  Xenophile: [globe+'M32 34Q0 70 72 43q50-22 16-22',ring(94,31,5)],
  Bughunter: [ring(60,40,30)+'M48 34q12-25 24 0 8 25-12 25T48 34M48 36l-8-8M47 43h-9M48 49l-6 6M72 36l8-8M73 43h9M72 49l6 6M57 24l-5-6M63 24l5-6','M60 26q25 16 1 32z','M37 62l47-44'],
  'Dimension Ranger': ['M27 12l45 3v47l-45 5zM45 27l49-8v45l-49-6zM27 12l18 15M72 15l22 4M72 62l22 2M27 67l18-9','M46 28l24-4v35l-24-2z'],
  Purifier: ['M43 65Q25 46 51 23l-2 14Q66 26 58 8q24 10 19 31l8-7Q94 57 68 68z','M55 66Q41 54 62 38l-2 13 12-7q4 18-9 23z'],
  'Concord Administrator': ['M35 13h50v54H35zM43 22h32M43 30h23M43 38h26M46 50h12'+ring(73,54,13),'M67 65l-2 9 8-5 9 4-2-9z','M66 54l5 5 9-12'],
  'Star Law Officer': [ring(60,40,30),star],
  'Nuclear Nomad': [boot+ring(47,50,10),'M31 61h65v6H30zM39 47l6-4 2 6zM49 49l3-6 4 6zM47 51l5 6h-9z'],
  'Mecha Jockey': ['M27 18l32-9 33 9-10 39-22 13-22-13zM27 32L9 18l7 25 18 9M91 32l18-14-7 25-18 9M45 51l15-11 15 11M54 54v6M60 50v14M66 54v6','M33 24l27 7 26-7-4 13-22 2-22-2z'],
}
const hat = 'M30 46l7-26q4-13 23-5 18-9 23 4l7 27M29 46Q7 43 11 52q46 23 97 0 5-9-18-6z'
const badge = 'M60 8l10 15h18l-9 17 9 17H70L60 72 50 57H32l9-17-9-17h18z'
const past = {
  'Past Explorer': ['M25 12l22 8 25-9 24 8-3 47-23-7-25 10-24-8zM47 20l-2 49M72 11l-2 48M30 51l6-10 4 8M78 21l9 5',
    'M28 50l8-9-2 9z','M37 56l7-3M48 50l7-3M58 42l6-3M67 36l6 2M78 33l9 11M88 33L78 44'],
  Musketeer: [hat+'M68 41Q84 5 107 7L96 19h6L72 41M72 36L99 11','M31 39h58l1 7H30z'],
  'Past Shaman': ['M25 38Q9 16 35 9l-4 19 14 5 15-7 16 6 14-7-5-16q29 9 9 30L77 49l-9 20H52L43 49zM60 31v17',
    'M35 36l17 5-5 7zM85 36l-17 5 5 7zM60 53l-5 10h10z'],
  Sorcerer: [ring(60,34,24)+'M39 61h42l7 8H32zM44 49l-7 10M76 49l7 10M44 31q1-10 12-14',
    'M61 19Q60 33 46 34q14 0 15 16 1-16 15-16-14 0-15-15'],
  'Flying Ace': [wings+ring(60,40,11)+'M13 55l26 2M81 57l26-2',
    'M60 40Q48 8 60 7q12 0 0 33 12 32 0 33-12 0 0-33'+ring(60,40,5)],
  Gangster: [hat+'M39 22q21 8 41 0M33 35h54','M32 35h55l3 12H30zM26 57q33 4 68 0-31 13-68 0'],
  Scientist: ['M28 9h16v7h-3v43q-6 14-11 0V16h-2zM52 9h16v7h-3v43q-6 14-11 0V16h-2zM76 9h16v7h-3v43q-6 14-11 0V16h-2zM20 36h80M23 36v32h74V36',
    'M31 48h9v11q-5 10-9 0zM55 28h9v31q-5 10-9 0zM79 44h9v15q-5 10-9 0z'],
  'Frontier Marshal': [badge+ring(60,40,14),ring(60,8,3)+ring(60,72,3)+ring(32,23,3)+ring(88,23,3)+ring(32,57,3)+ring(88,57,3)],
  Mesmerist: [ring(61,49,19)+ring(61,49,15)+ring(61,26,4)+'M61 22L39 8M61 49l6-9M61 49l-10 2M28 43q-3 10 4 18M91 38q6 10 1 22',
    ring(61,49,3)+'M57 23h8v6h-8z'],
  Spiritualist: ['M24 28q1-15 16-15t15 15v28H24zM62 35q1-13 15-13t15 13v23H62zM19 63h80M37 24v20M30 31h14M71 36h13M71 43h8',
    'M23 52h33v5H23zM62 53h31v5H62z'],
  'Road Warrior': [ring(60,40,31)+ring(60,40,25)+ring(60,40,7),'M35 34l22 3 1 7-23-3zM85 34l-22 3-1 7 23-3zM56 45h8l2 19H54z'],
  Salvager: ['M25 28h69v37H25zM25 41h69M43 28V16h32v12M50 28v-6h18v6M32 48v12M87 48v12',
    'M53 35h13v13H53zM28 60h64v5H28z'],
  'Department-7': [shield,'M44 25h32v7L57 57h-9l17-25H44z'],
  'The Establishment': ['M19 30l41-20 41 20zM22 35h76M22 62h76M16 68h88M30 37v21M52 37v21M75 37v21M94 37v21',
    'M31 36h6v23h-6zM51 36h6v23h-6zM71 36h6v23h-6zM91 36h5v23h-5z'],
  'Federal Emergency Management Agency': [ring(60,40,31)+'M60 13l25 43H35z','M57 29h6v7h7v6h-7v7h-6v-7h-7v-6h7z'],
  'Nautilus Club': ['M88 61Q68 78 44 65C8 42 40-4 73 12c35 16 9 58-15 43-20-12 0-33 12-19q7 10-5 9M41 63l14-11M30 43l20-3M40 20l15 11M61 10l1 19M83 19L72 31',
    'M86 45l10 9-9 8-10-10z'],
  'Six-Fingered Hand': ['M43 68L20 40q-1-9 8-5l10 10-5-24q2-8 8-2l6 16-3-23q3-8 9-2l4 23V9q5-8 9 0v25l6-21q7-6 9 1l-5 25 9-15q9-5 9 3L82 56l-9 12zM42 46q12 0 16 13',
    'M49 65h26l-3 5H47z'],
  Enforcers: [shield+'M45 20v20l15 17 15-17V20',ring(60,33,8)],
  'Epoch Legion': ['M36 12h48v6H36zM36 63h48v6H36zM42 18q1 16 14 22-14 9-14 23M78 18q-1 16-14 22 14 9 14 23',
    'M48 25h24L60 39zM46 61l14-11 14 11z'],
  'Government of New Texas': ['M19 13h82v53H19zM53 13v53M53 39h48','M36 24l4 10h11l-9 7 3 12-9-7-9 7 3-12-9-7h11zM53 39h47v26H53z'],
  'Wasteland Marauders': [skull+'M27 15l3 11-15 4 14 5-3 10M94 15l-3 11 15 4-14 5 3 10',sockets+'M37 26h46l-3-8H40z'],
  'Mutant Arm of Radillos': ['M16 56l12-20 28-22 14 2 21 19 12 16-20 12H35zM28 44l24-15 22 2 19 15M38 55l16-12h19l12 12M58 19l-3 9M72 20v10',
    'M22 60l31-9 24 2 14 8z'],
  Lawbringer: [badge,'M57 27h6v23h-6zM44 31h32v4H44zM49 48h22v5H49z'],
  'Adeptus Dei': [ring(60,40,30)+ring(60,40,24),'M56 20h8v11h11v8H64v20h-8V39H45v-8h11z'],
  'The Kin': [ring(47,32,20)+ring(73,32,20)+ring(60,50,20),ring(60,39,5)],
  Tyrannis: [shield,'M42 26l11 10 7-14 7 14 11-10-5 21H47zM47 50h26v5H47z'],
  Evolutionary: [helix+'M24 57l5-10 5 10M87 32l5-10 5 10',ring(29,40,4)+ring(92,15,4),'M34 39l16-1M72 35l12-13'],
}
