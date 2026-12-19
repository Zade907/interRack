import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import Landing from './Landing.jsx'

const showTracker = window.location.pathname === '/app' || window.location.pathname === '/app/'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {showTracker ? <App /> : <Landing />}
  </StrictMode>,
)
