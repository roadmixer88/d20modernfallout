import React from 'react'
import { HazardFollowup } from './hazard-followup.jsx'
import { Survival } from './survival.jsx'
import { Falls } from './falls.jsx'
import { ContactHazards } from './contact-hazards.jsx'
import { Encounter } from './encounter.jsx'
import { Exposure } from './exposure.jsx'
import { Radiation } from './radiation.jsx'
import { Notebook } from './notebook.jsx'
import { Reputation } from './reputation.jsx'
import { activeOath, oathName } from '../../../../packages/rules/allegiances.js'

export function Campaign({ character, activeArmor, onRoll, recordRoll, noteDrafts, onSaveNotebook, onAbandon, onBreakOath }) {
  const oath = activeOath(character)
  const broken = character.feats?.filter(row => row.oathBroken).map(oathName) ?? []
  return (
    <section className="panel" aria-labelledby="section-heading">
      <h2 id="section-heading" tabIndex={-1}>Campaign &amp; notes</h2>
      <p>{character.campaign ?? 'Not recorded'}</p>
      <Reputation key={character.id} character={character} />
      <h3>Allegiances</h3>
      {oath && <details>
        <summary>Primary oath · {oath}</summary>
        <p>Breaking or abandoning this oath permanently ends its benefits. You can keep the allegiance after breaking the oath.</p>
        {onBreakOath && <button type="button" onClick={onBreakOath}>Break oath to {oath}</button>}
      </details>}
      {broken.length > 0 && <p>Broken oaths · {broken.join(', ')}</p>}
      {character.allegiances.length > 3 && <p role="alert">
        This character has more than three allegiances. Review which to abandon with your GM.
      </p>}
      {character.allegiances.length ? <ol>{character.allegiances.map((name, index) => (
        <li key={name}>{name}
          {onAbandon && <details>
            <summary aria-label={'Abandon ' + name}>Abandon allegiance</summary>
            <p>You lose the benefits of this allegiance. You can make a new pledge at level-up.</p>
            <button type="button" onClick={() => onAbandon(index)}>Abandon {name}</button>
          </details>}
        </li>
      ))}</ol> : <p>None recorded. You can pledge an allegiance at level-up.</p>}
      <h3>Languages</h3>
      <ul>{character.languages.length ? character.languages.map(({ name, literate, spoken }) => (
        <li key={name}>{name} · {spoken === false ? 'Reads and writes only' : literate == null ? 'Literacy not recorded' : literate ? 'Reads and writes' : 'Speaks only'}</li>
      )) : <li>None recorded.</li>}</ul>
      <Falls character={character} />
      <ContactHazards key={'contact-' + character.id} character={character} />
      <Survival character={character} activeArmor={activeArmor} />
      <Exposure key={'exposure-' + character.id} character={character} activeArmor={activeArmor} />
      <Radiation key={'radiation-' + character.id} character={character} activeArmor={activeArmor} onRoll={onRoll} recordRoll={recordRoll} />
      <HazardFollowup key={'hazards-' + character.id} character={character} activeArmor={activeArmor} onRoll={onRoll} />
      <Encounter />
      <Notebook character={character} drafts={noteDrafts} onSave={onSaveNotebook} />
    </section>
  )
}
