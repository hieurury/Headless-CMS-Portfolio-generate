import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './theme.css'
import './index.css'

// ─── Registry Bootstrap ───────────────────────────────────────────────────
// MUST be imported before App renders — registers the shared block catalog
import './core/registry/index'

import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
