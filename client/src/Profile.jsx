import { useState } from 'react'
import TrackerHeader from './TrackerHeader.jsx'
import { getProfile, savePreference } from './preferences.js'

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

export default function Profile() {
  const [profile, setProfile] = useState(getProfile)
  const [name, setName] = useState(profile.name)
  const [changingPhoto, setChangingPhoto] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  function updateProfile(field, value, notice) {
    setMessage('')
    if (!savePreference(field === 'name' ? 'profileName' : 'profilePhoto', value)) {
      setError('This browser could not save your profile.')
      return false
    }
    setError('')
    setMessage(notice)
    setProfile((previous) => ({ ...previous, [field]: value }))
    return true
  }

  function saveName(event) {
    event.preventDefault()
    const next = name.trim()
    if (updateProfile('name', next, 'Display name saved.')) setName(next)
  }

  async function uploadPhoto(event) {
    const input = event.currentTarget
    const file = input.files[0]
    if (!file) return

    setChangingPhoto(true)
    setMessage('')
    setError('')
    try {
      updateProfile('photo', await preparePhoto(file), 'Profile picture updated.')
    } catch (failure) {
      setError(failure.message)
    } finally {
      input.value = ''
      setChangingPhoto(false)
    }
  }

  return (
    <main className="page-width">
      <TrackerHeader title="Profile" profile={profile} />
      <div className="settings-content">
        <a href="/app">Back to tracker</a>
        <p className="settings-help">Your profile is saved in this browser.</p>
        {message && <p className="notice" role="status">{message}</p>}
        {error && <p className="error" role="alert">{error}</p>}

        <div className="settings-section">
          <form onSubmit={saveName}>
            <div className="field">
              <label htmlFor="profile-name">Display name</label>
              <input id="profile-name" maxLength={60} value={name} onChange={(event) => setName(event.target.value)} />
            </div>
            <button className="primary" type="submit">Save name</button>
          </form>
          <div className="field">
            <label htmlFor="profile-photo">Profile picture</label>
            <input id="profile-photo" type="file" accept={photoTypes.join(',')} disabled={changingPhoto} onChange={uploadPhoto} />
          </div>
          {profile.photo && <button type="button" disabled={changingPhoto} onClick={() => updateProfile('photo', '', 'Profile picture removed.')}>Remove picture</button>}
        </div>
      </div>
    </main>
  )
}
