import React, { useId, useRef, useState } from 'react'
import { languageExamples } from '../../../../packages/compendium/skills.js'
import { languageTraining } from '../../../../packages/rules/languages.js'
import { OptionDialog } from '../components/option-dialog.jsx'
import './language-picker.css'

export function LanguageSummary({ languages }) {
  return <ul>{languages.map(item => <li key={item.name}>
    {item.name} · {item.spoken === false ? 'Reads and writes only' : item.literate ? 'Speaks, reads and writes' : 'Speaks only'}
    {item.native && ' · Native (free)'}
  </li>)}</ul>
}

function LanguageEditor({ known, rows, selections, remaining, nativeLanguage, grants = [], finish }) {
  const [native, setNative] = useState(nativeLanguage)
  const [items, setItems] = useState(selections)
  const list = useId()
  const prior = native === undefined ? known : [{ name: native, spoken: true, literate: true }, ...grants]
  const { purchases, problem, spent } = languageTraining(rows, items, prior)
  const balance = remaining + languageTraining(rows, selections).spent - spent
  const error = native?.trim() === '' ? 'Enter your native language.'
    : grants.some(item => item.name.toLowerCase() === native?.trim().toLowerCase())
      ? 'Your native language cannot also be an occupation choice.' : problem ||
    (balance < 0 ? 'Refund ' + -balance + ' skill points before applying.' : '')
  function change(index, patch) {
    setItems(items.map((item, i) => index === i ? { ...item, ...patch } : item))
  }
  return <OptionDialog title="Assign languages" onFinish={apply => finish(apply
    ? items.map(item => ({ ...item, name: item.name.trim() })) : null, native?.trim())}
    onKeyDown={event => { if (event.key === 'Enter' && event.target.tagName === 'INPUT') event.preventDefault() }}>
    {apply => <>
      <div className="language-editor">
        <datalist id={list}>{languageExamples.map(name => <option key={name} value={name} />)}</datalist>
        {native !== undefined ? <>
          <label>Native language<input list={list} value={native} onChange={event => setNative(event.target.value)} /></label>
          <p>Native speech and literacy are free. Only purchased ranks count toward Linguist.</p>
          {!!grants.length && <><h4>Occupation languages · Free</h4><LanguageSummary languages={grants} /></>}
        </> : !!known.length && <>
          <h4>Already known</h4>
          <LanguageSummary languages={known.map(item => typeof item === 'string' ? { name: item } : item)} />
        </>}
        <h4>Language training</h4>
        <p>Each selection buys one rank. Choose a suggested language or enter a name approved by your GM.</p>
        {purchases.map(row => <p key={row.id}>{row.name} · {row.cost} point{row.cost === 1 ? '' : 's'} per rank · {row.before + row.ranks} of {row.cap} ranks</p>)}
        {items.map((item, index) => <fieldset key={index}>
          <legend>Language {index + 1}</legend>
          <input list={list} aria-label={'Language ' + (index + 1)} value={item.name}
            onChange={event => change(index, { name: event.target.value })} />
          <div className="language-modes">
            {rows.map(row => <label key={row.id}>
              <input type="checkbox" checked={item[row.mode]} onChange={event => change(index, { [row.mode]: event.target.checked })} />
              {row.name}
            </label>)}
            <button type="button" aria-label={'Remove language ' + (index + 1)}
              onClick={() => setItems(items.filter((_, i) => i !== index))}>Remove</button>
          </div>
        </fieldset>)}
        <button type="button" onClick={() => setItems([...items, { name: '', spoken: false, literate: false }])}>Add language</button>
        <p className="source">D20 Modern Core Rulebook, PDF pp. 47, 71, 74</p>
      </div>
      <div className="rank-footer">
        <div role="status">
          <strong>{spent} points on languages · {balance} remaining</strong>
          {error && <p className="creation-error">{error}</p>}
        </div>
        <button type="button" className="creation-primary" disabled={!!error} onClick={apply}>Apply languages</button>
      </div>
    </>}
  </OptionDialog>
}

export function LanguagePicker(props) {
  const [open, setOpen] = useState(false)
  const trigger = useRef(null)
  return <>
    <button type="button" ref={trigger} aria-haspopup="dialog" onClick={() => setOpen(true)}>Assign languages</button>
    {open && <LanguageEditor {...props} finish={(items, native) => {
      if (items) props.onApply(items, native)
      setOpen(false)
      trigger.current.focus()
    }} />}
  </>
}
