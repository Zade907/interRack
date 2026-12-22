import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import History from './History.jsx'
import Landing from './Landing.jsx'
import Profile from './Profile.jsx'
import Settings from './Settings.jsx'
import { watchTheme } from './preferences.js'

const path = window.location.pathname.replace(/\/$/, '')
const Page = { '/app': App, '/history': History, '/profile': Profile, '/settings': Settings }[path] || Landing

watchTheme()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Page />
  </StrictMode>,
)
