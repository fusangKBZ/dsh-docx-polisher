import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './taskpane/styles.css'
import { App } from './taskpane/App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
