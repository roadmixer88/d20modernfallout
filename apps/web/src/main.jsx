import React from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'

function App() {
  return (
    <main>
      <h1>d20 Modern Fallout</h1>
      <p>Character sheet and rules compendium</p>
    </main>
  )
}

createRoot(document.getElementById('root')).render(<App />)
