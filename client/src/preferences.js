const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')

export function readPreference(name) {
  try {
    return localStorage.getItem(`interrack.${name}`) ?? ''
  } catch {
    return ''
  }
}

export function savePreference(name, value) {
  try {
    if (value) localStorage.setItem(`interrack.${name}`, value)
    else localStorage.removeItem(`interrack.${name}`)
    return true
  } catch {
    return false
  }
}

export function getProfile() {
  return { name: readPreference('profileName'), photo: readPreference('profilePhoto') }
}

export function applyTheme(theme = readPreference('theme')) {
  const dark = theme === 'dark' || (theme !== 'light' && systemTheme.matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
}

export function watchTheme() {
  applyTheme()
  systemTheme.addEventListener('change', () => applyTheme())
  window.addEventListener('storage', (event) => {
    if (event.key === 'interrack.theme' || event.key === null) applyTheme()
  })
}
