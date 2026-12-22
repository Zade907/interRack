import { useState } from 'react'
import TrackerHeader from './TrackerHeader.jsx'
import { applyTheme, readPreference, savePreference } from './preferences.js'

export default function Settings() {
  const [theme, setTheme] = useState(() => readPreference('theme') || 'system')
  const [confirmDeletion, setConfirmDeletion] = useState(() => readPreference('skipDeletionConfirmation') !== 'true')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  function saveSetting(key, value, notice) {
    setMessage('')
    if (!savePreference(key, value)) {
      setError('This browser could not save your settings.')
      return false
    }
    setError('')
    setMessage(notice)
    return true
  }

  function updateTheme(event) {
    const next = event.target.value
    if (!saveSetting('theme', next, 'Appearance updated.')) return
    setTheme(next)
    applyTheme(next)
  }

  function updateDeletionConfirmation(event) {
    const next = event.target.checked
    if (saveSetting('skipDeletionConfirmation', next ? '' : 'true', 'Deletion preference updated.')) {
      setConfirmDeletion(next)
    }
  }

  return (
    <main className="page-width">
      <TrackerHeader title="Settings" />
      <div className="settings-content">
        <a href="/app">Back to tracker</a>
        <p className="settings-help">These settings are saved in this browser.</p>
        {message && <p className="notice" role="status">{message}</p>}
        {error && <p className="error" role="alert">{error}</p>}

        <section className="settings-section" aria-labelledby="appearance-title">
          <h2 id="appearance-title">Appearance</h2>
          <div className="field">
            <label htmlFor="theme">Theme</label>
            <select id="theme" value={theme} onChange={updateTheme}>
              <option value="system">System default</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </div>
        </section>

        <section className="settings-section" aria-labelledby="applications-title">
          <h2 id="applications-title">Applications</h2>
          <label className="settings-checkbox">
            <input type="checkbox" checked={confirmDeletion} onChange={updateDeletionConfirmation} />
            Ask before deleting applications
          </label>
        </section>
      </div>
    </main>
  )
}
