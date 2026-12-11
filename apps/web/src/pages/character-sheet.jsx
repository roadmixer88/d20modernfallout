import React, { useLayoutEffect, useRef, useState } from 'react'
import { CharacterHeader } from '../components/character-header.jsx'
import { SectionNav } from '../components/section-nav.jsx'
import { Campaign } from '../views/campaign.jsx'
import { Combat } from '../views/combat.jsx'
import { Gear } from '../views/gear.jsx'
import { Overview } from '../views/overview.jsx'
import { Progression } from '../views/progression.jsx'
import { Skills } from '../views/skills.jsx'
import { applyCharacterEdit, browserStorage, loadCharacter, saveCharacter } from '../character-storage.js'

const views = {
  overview: Overview,
  skills: Skills,
  combat: Combat,
  gear: Gear,
  progression: Progression,
  campaign: Campaign,
}

export function CharacterSheet({ storage = browserStorage() } = {}) {
  const [character, setCharacter] = useState(() => loadCharacter(storage))
  const [location, setLocation] = useState({ section: 'overview' })
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const sheet = useRef(null)
  const View = views[location.section]

  useLayoutEffect(() => {
    if (!location.target) return
    const destination = sheet.current.querySelector(`[id="${location.target}"]`)
      ?? sheet.current.querySelector('#section-heading')
    if (destination.matches('details')) {
      destination.open = true
      destination.querySelector('summary').focus()
    } else {
      destination.focus()
    }
  }, [location])

  function navigate(section, target = 'section-heading') {
    setLocation({ section, target })
  }

  function searchFromPreview(value) {
    setQuery(value)
    setFilter('all')
    navigate('skills', 'skill-search')
  }

  function edit(key, rawValue) {
    const updated = { ...character, temporary: { ...character.temporary } }
    const problem = applyCharacterEdit(updated, key, rawValue)
    if (problem) return { ok: false, message: problem }

    setCharacter(updated)
    return {
      ok: true,
      message: saveCharacter(storage, updated),
      value: key.startsWith('temporary-') ? updated.temporary[key.slice('temporary-'.length)] : updated[key],
    }
  }

  return (
    <div className="sheet" ref={sheet}>
      <CharacterHeader character={character} onNavigate={navigate} onEdit={edit} />
      <SectionNav active={location.section} onNavigate={navigate} />
      <main>
        <View character={character} onNavigate={navigate} onEdit={edit} onPreviewSearch={searchFromPreview}
          query={query} filter={filter} onSearch={setQuery} onFilter={setFilter} />
      </main>
    </div>
  )
}
