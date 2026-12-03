import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import client from './api/client'

async function carregarConfig() {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}config.json`, { cache: 'no-store' })
    const cfg = await res.json()
    if (cfg.apiUrl) client.defaults.baseURL = cfg.apiUrl
  } catch {
    // dev local: usa VITE_API_URL
  }
}

carregarConfig().finally(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
