import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import History from './History.jsx'
import Landing from './Landing.jsx'

const path = window.location.pathname.replace(/\/$/, '')
const Page = { '/app': App, '/history': History }[path] || Landing

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Page />
  </StrictMode>,
)
