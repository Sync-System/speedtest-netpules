import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

const root = document.getElementById('root')!
const app = (
  <StrictMode>
    <App />
  </StrictMode>
)

// Built pages arrive with their HTML already in place; the dev server's don't.
if (root.hasChildNodes()) hydrateRoot(root, app)
else createRoot(root).render(app)
