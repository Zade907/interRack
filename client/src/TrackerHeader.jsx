import { getProfile } from './preferences.js'

export default function TrackerHeader({ title, profile = getProfile() }) {
  const initials = profile.name.trim().split(/\s+/).slice(0, 2)
    .map((word) => Array.from(word)[0] ?? '').join('').toUpperCase() || 'IR'

  return (
    <header className="tracker-header">
      <div className="tracker-identity">
        <a className="wordmark" href="/"><span className="rack-mark" aria-hidden="true" />InterRack</a>
        {title && <h1>{title}</h1>}
      </div>
      <nav className="tracker-nav" aria-label="Profile and settings">
        <a className="profile-picture" href="/profile" aria-label="Profile" aria-current={title === 'Profile' ? 'page' : undefined}>
          {profile.photo ? <img src={profile.photo} alt="" /> : <span aria-hidden="true">{initials}</span>}
        </a>
        <a className="settings-link" href="/settings" aria-current={title === 'Settings' ? 'page' : undefined}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9.2 4.5 10 2h4l.8 2.5 1.5.86 2.6-.54 2 3.46-1.8 1.96v1.72l1.8 1.96-2 3.46-2.6-.54-1.5.86L14 20h-4l-.8-2.5-1.5-.86-2.6.54-2-3.46 1.8-1.96v-1.72L3.1 8.28l2-3.46 2.6.54 1.5-.86Z" transform="translate(0 1)" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          Settings
        </a>
      </nav>
    </header>
  )
}
