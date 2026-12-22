import { useState } from 'react'
import TrackerHeader from './TrackerHeader.jsx'
import { applyTheme, getProfile, readPreference, savePreference } from './preferences.js'

const photoTypes = ['image/jpeg', 'image/png', 'image/webp']

async function preparePhoto(file) {
  if (!photoTypes.includes(file.type) || file.size > 5 * 1024 * 1024) {
    throw new Error('Choose a JPG, PNG, or WebP image up to 5 MB.')
  }

  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('This image could not be opened. Try a different file.')
  })
  try {
    const size = Math.min(bitmap.width, bitmap.height)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 160
    const context = canvas.getContext('2d')
    if (!context) throw new Error('This browser could not prepare the profile picture.')
    context.drawImage(bitmap, (bitmap.width - size) / 2, (bitmap.height - size) / 2, size, size, 0, 0, 160, 160)
    return canvas.toDataURL('image/webp')
  } finally {
    bitmap.close()
  }
}

export default function Settings() {
  const [profile, setProfile] = useState(getProfile)
  const [name, setName] = useState(profile.name)
  const [theme, setTheme] = useState(() => readPreference('theme') || 'system')
  const [confirmDeletion, setConfirmDeletion] = useState(() => readPreference('skipDeletionConfirmation') !== 'true')
  const [changingPhoto, setChangingPhoto] = useState(false)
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

  function saveName(event) {
    event.preventDefault()
    const next = name.trim()
    if (saveSetting('profileName', next, 'Display name saved.')) {
      setName(next)
      setProfile((previous) => ({ ...previous, name: next }))
    }
  }

  function savePhoto(photo) {
    if (saveSetting('profilePhoto', photo, photo ? 'Profile picture updated.' : 'Profile picture removed.')) {
      setProfile((previous) => ({ ...previous, photo }))
    }
  }

  async function uploadPhoto(event) {
    const input = event.currentTarget
    const file = input.files[0]
    if (!file) return

    setChangingPhoto(true)
    setMessage('')
    setError('')
    try {
      savePhoto(await preparePhoto(file))
    } catch (failure) {
      setError(failure.message)
    } finally {
      input.value = ''
      setChangingPhoto(false)
    }
  }

  return (
    <main className="page-width">
      <TrackerHeader title="Settings" profile={profile} />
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

        <section className="settings-section" id="profile" aria-labelledby="profile-title">
          <h2 id="profile-title">Profile</h2>
          <form className="settings-form" onSubmit={saveName}>
            <div className="field">
              <label htmlFor="profile-name">Display name</label>
              <input id="profile-name" maxLength={60} value={name} onChange={(event) => setName(event.target.value)} />
            </div>
            <button type="submit">Save name</button>
          </form>
          <div className="field">
            <label htmlFor="profile-photo">Profile picture</label>
            <input id="profile-photo" type="file" accept={photoTypes.join(',')} disabled={changingPhoto} onChange={uploadPhoto} />
          </div>
          {profile.photo && <button type="button" disabled={changingPhoto} onClick={() => savePhoto('')}>Remove picture</button>}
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
