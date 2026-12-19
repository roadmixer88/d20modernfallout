import React, { useRef, useState } from 'react'
import { OptionDialog } from './option-dialog.jsx'

export function RosterControls({ character, roster, status, onCreate, onSwitch, onRemove, ...fileProps }) {
  const [removing, setRemoving] = useState(false)
  const [filesOpen, setFilesOpen] = useState(false)
  const [Files, setFiles] = useState(null)
  const [failed, setFailed] = useState(false)
  const trigger = useRef(null)

  function closeFiles() {
    setFilesOpen(false)
    trigger.current.focus()
  }

  function toggleFiles() {
    if (filesOpen) return closeFiles()
    setFilesOpen(true)
    if (!Files) {
      setFailed(false)
      import('./character-files.jsx').then(module => setFiles(() => module.CharacterFiles), () => setFailed(true))
    }
  }
  const names = roster.map(row => row.name)
  function rosterLabel(index) {
    const name = names[index]
    return names.indexOf(name) === names.lastIndexOf(name) ? name : `${name} (slot ${index + 1})`
  }

  function finishRemoval(confirmed) {
    setRemoving(false)
    if (confirmed) onRemove()
  }

  return (
    <div className="creation-entry">
      <button id="create-character" type="button" onClick={onCreate}>Create character</button>
      {roster.length > 1 && <label>Active character <select value={character.id ?? ''} onChange={event => onSwitch(event.target.value)}>
        {roster.map((record, index) => <option key={record.id} value={record.id}>{rosterLabel(index)}</option>)}
      </select></label>}
      <button ref={trigger} type="button" aria-controls="character-files" aria-expanded={filesOpen}
        onClick={toggleFiles}>Character files</button>
      {character.created && <button type="button" aria-haspopup="dialog" className="remove-character"
        onClick={() => setRemoving(true)}>Remove character</button>}
      {removing && <OptionDialog title="Remove saved character?" onFinish={finishRemoval}>
        {finish => <div className="remove-character-confirm">
          <strong>{rosterLabel(roster.findIndex(row => row.id === character.id))}</strong>
          <p>{[character.player && 'Player ' + character.player, 'Level ' + character.level,
            character.classes.map(entry => entry.name).join(', '), character.species].filter(Boolean).join(' · ')}</p>
          <p>Removing this character also deletes their gear, notes and saved conditions from this browser. This cannot be undone.</p>
          {roster.length === 1 && <p>The sample character will open.</p>}
          <button type="button" onClick={finish}>Permanently remove</button>
        </div>}
      </OptionDialog>}
      {status && <span id="roster-status" className="status" role="status" tabIndex={-1}>{status}</span>}
      <div id="character-files" hidden={!filesOpen} onKeyDown={event => {
        if (event.key === 'Escape' && !event.defaultPrevented) closeFiles()
      }}>
        {filesOpen && (Files
          ? <Files key={character.id} character={character} onDone={() => setFilesOpen(false)} {...fileProps} />
          : <span role="status">{failed ? 'Could not load character files. Close and reopen to retry.' : 'Loading character files…'}</span>)}
      </div>
    </div>
  )
}
