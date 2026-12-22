import React, { useId, useState } from 'react'
import './character-options.css'

const groups = {
  available: 'Available',
  conditional: 'Additional requirements',
  review: 'Requires review',
  blocked: 'Requirements not met',
  owned: 'Already acquired',
}

const reviewLabels = {
  character: 'Character information required',
  implementation: 'Implementation required',
  adjudication: 'Adjudication required',
  choice: 'Pending choice',
}

function Option({ option, effectLabel, renderDetails, followUp }) {
  const { name, status, reason, requirements, benefit, source } = option
  return <details data-status={status} open={Boolean(followUp)}>
    <summary>
      <span>
        {name}
        {option.tree && <small>{option.tree}</small>}
        {option.summary && <small>{option.summary}</small>}
        {reason && <small>{reviewLabels[option.reviewKind] && <strong>{reviewLabels[option.reviewKind]} · </strong>}{reason}</small>}
      </span>
    </summary>
    <div className="disclosure-body">
      {followUp}
      {requirements && <p><strong>Requirements</strong> · {requirements}</p>}
      {benefit && <p><strong>{effectLabel}</strong> · {benefit}</p>}
      {renderDetails?.(option)}
      {source && <p className="source">Source · {source}</p>}
      {!requirements && !benefit && !source && !renderDetails && <p>No further details recorded.</p>}
    </div>
  </details>
}

// Custom controls support numeric allocations without implying radio or checkbox selection.
export function CharacterOptions({ title, description, options, selectedId, selectedIds, selectionLimit,
  onSelect, compact = false, embedded = false, effectLabel = 'Benefit', searchPrompt, renderDetails, renderFollowUp,
  showAvailabilityFilter = true, renderControls, groupLabels = groups, emptyMessage = 'No option list is available for review.' }) {
  const [query, setQuery] = useState('')
  const [availableOnly, setAvailableOnly] = useState(false)
  const id = useId()
  const selected = options.find(option => option.id === selectedId)
  const multiple = Array.isArray(selectedIds)
  const atLimit = multiple && selectedIds.length >= selectionLimit
  const search = query.trim().toLowerCase()
  const searchLabel = searchPrompt ?? (options.some(option => option.tree) ? 'Search by name or tree' : 'Search by name')
  const visible = options.filter(option =>
    (!availableOnly || option.status === 'available') &&
    (option.name.toLowerCase().includes(search) || option.tree?.toLowerCase().includes(search)
      || option.searchTerms?.some(term => term.toLowerCase().includes(search))))
  const matches = Object.groupBy(visible, option => option.group ?? option.status)

  const body = <div className="disclosure-body">
    {description && <p>{description}</p>}
    {!options.length ? <p role="status">{emptyMessage}</p> : <>
      {!compact && <div className="option-filters">
        <label>{searchLabel}
          <input type="search" aria-label={searchLabel + ' · ' + title}
            onKeyDown={event => { if (event.key === 'Enter') event.preventDefault() }}
            value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        {showAvailabilityFilter && <label className="available-only">
          <input type="checkbox" checked={availableOnly} onChange={event => setAvailableOnly(event.target.checked)} />
          Show available only
        </label>}
        <p role="status" className="status">
          {visible.length ? `Showing ${visible.length} of ${options.length}`
            : search ? 'No matches. Try another name or clear the filters.' : 'No options are currently marked available.'}
        </p>
      </div>}
      <div className={onSelect ? 'option-picker' : undefined}
        role={renderControls ? 'group' : onSelect ? (multiple ? 'group' : 'radiogroup') : undefined}
        aria-label={onSelect || renderControls ? title : undefined}>
        {Object.entries(groupLabels).map(([group, label]) => matches[group] && (
          <section key={group} aria-labelledby={id + group}>
            <h5 id={id + group}>{label} · {matches[group].length}</h5>
            {matches[group].map(option => {
              if (renderControls) return <div className="option-controls-row" key={option.id}>
                <Option option={option} effectLabel={effectLabel} renderDetails={renderDetails} />
                {renderControls(option)}
              </div>
              const checked = multiple ? selectedIds.includes(option.id) : selectedId === option.id
              const disabled = !['available', 'conditional'].includes(option.status) || atLimit
              if (!onSelect) return <Option key={option.id} option={option} effectLabel={effectLabel} renderDetails={renderDetails} />
              return <div className="option-row" key={option.id}>
                <label>
                  <input type={multiple ? 'checkbox' : 'radio'} name={id} value={option.id} aria-label={option.name}
                    checked={checked} disabled={disabled && !(multiple && checked)}
                    onChange={event => onSelect(option, event.target.checked)} />
                </label>
                <Option option={option} effectLabel={effectLabel} renderDetails={renderDetails}
                  followUp={checked && renderFollowUp?.(option)} />
              </div>
            })}
          </section>
        ))}
      </div>
      {selected && !visible.includes(selected) && renderFollowUp?.(selected)}
    </>}
  </div>
  if (compact && !embedded) return <fieldset className="character-options compact-options">
    <legend>{title}</legend>{body}
  </fieldset>
  if (embedded) return <div className="character-options embedded-options">{body}</div>
  return <details className="character-options" open={onSelect ? true : undefined}>
    <summary>
      <span>{title}</span>
      <strong>{multiple ? selectedIds.length + ' selected'
        : selected?.name ?? (options.length + (options.length === 1 ? ' option' : ' options'))}</strong>
    </summary>
    {body}
  </details>
}
