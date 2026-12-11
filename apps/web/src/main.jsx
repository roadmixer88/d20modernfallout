import React from 'react'
import { createRoot } from 'react-dom/client'
import { CharacterSheet } from './pages/character-sheet.jsx'
import './styles.css'

createRoot(document.getElementById('root')).render(<CharacterSheet />)
