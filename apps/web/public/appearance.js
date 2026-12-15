// Both the static manual and the React sheet load this before first paint.
{
  const key = 'field-manual-2277.appearance'
  function restoreAppearance() {
    let mode
    try { mode = localStorage.getItem(key) } catch { /* Follow the system. */ }
    document.documentElement.dataset.appearance = mode === 'dark' || mode === 'light' ? mode : 'system'
  }
  restoreAppearance()

  class AppearancePicker extends HTMLElement {
    connectedCallback() {
      this.innerHTML = `
    <button type="button" aria-haspopup="menu" aria-controls="appearance-menu" aria-expanded="false"></button>
    <div id="appearance-menu" role="menu" aria-label="Appearance" hidden>
      <button type="button" role="menuitemradio" tabindex="-1" value="system">
        <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path fill="currentColor" d="M12 3a9 9 0 0 0 0 18Z"/></svg>System
      </button>
      <button type="button" role="menuitemradio" tabindex="-1" value="light">
        <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></svg>Light
      </button>
      <button type="button" role="menuitemradio" tabindex="-1" value="dark">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M21 15A9.5 9.5 0 0 1 9 3a9.5 9.5 0 1 0 12 12Z"/></svg>Dark
      </button>
    </div>`
      const appearance = this
      const trigger = appearance.querySelector('button')
      const menu = appearance.querySelector('[role="menu"]')
      const choices = [...menu.querySelectorAll('button')]

      function syncAppearance() {
        for (const choice of choices) {
          const selected = choice.value === document.documentElement.dataset.appearance
          choice.setAttribute('aria-checked', String(selected))
          if (selected) {
            trigger.replaceChildren(choice.querySelector('svg').cloneNode(true))
            trigger.title = 'Appearance: ' + choice.textContent.trim()
            trigger.setAttribute('aria-label', trigger.title)
          }
        }
      }

      function toggleMenu(open, index = 0) {
        menu.hidden = !open
        trigger.setAttribute('aria-expanded', String(open))
        if (open) choices.at(index).focus()
      }

      syncAppearance()
      trigger.addEventListener('click', () => toggleMenu(menu.hidden))
      trigger.addEventListener('keydown', event => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault()
          toggleMenu(true, event.key === 'ArrowUp' ? -1 : 0)
        }
      })
      menu.addEventListener('keydown', event => {
        const index = choices.indexOf(event.target)
        switch (event.key) {
          case 'ArrowDown': choices[(index + 1) % choices.length].focus(); break
          case 'ArrowUp': choices.at(index - 1).focus(); break
          case 'Home': choices[0].focus(); break
          case 'End': choices.at(-1).focus(); break
          case 'Tab': toggleMenu(false); trigger.focus(); return
          case 'Escape': toggleMenu(false); trigger.focus(); break
          default: return
        }
        event.preventDefault()
      })
      for (const choice of choices) {
        choice.addEventListener('click', () => {
          document.documentElement.dataset.appearance = choice.value
          try { localStorage.setItem(key, choice.value) } catch { /* This page only. */ }
          syncAppearance()
          toggleMenu(false)
          trigger.focus()
        })
      }

      // React can replace the header when changing characters or starting creation.
      this.listeners = new AbortController()
      const { signal } = this.listeners
      function closeOutside(event) {
        if (!menu.hidden && !appearance.contains(event.target)) toggleMenu(false)
      }
      document.addEventListener('focusin', closeOutside, { signal })
      document.addEventListener('pointerdown', closeOutside, { signal })
      function refresh() {
        restoreAppearance()
        syncAppearance()
      }
      window.addEventListener('pageshow', event => {
        if (event.persisted) refresh()
      }, { signal })
      window.addEventListener('storage', event => {
        if (event.key === key || event.key === null) refresh()
      }, { signal })
    }

    disconnectedCallback() {
      this.listeners.abort()
    }
  }
  customElements.define('appearance-picker', AppearancePicker)
}
