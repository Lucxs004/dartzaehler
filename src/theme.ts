// Hell- oder Dunkelmodus. Ohne eigene Wahl gilt die Einstellung des Geräts.
// Gleicher Schlüssel im Skript in index.html, das den Modus schon vor dem ersten Bild setzt.

const KEY = 'theme'
const system = matchMedia('(prefers-color-scheme: dark)')
const systemTheme = () => (system.matches ? 'dark' : 'light')

function apply() {
  const theme = localStorage.getItem(KEY) ?? systemTheme()
  document.documentElement.dataset.theme = theme
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    meta.content = theme === 'dark' ? '#000000' : '#f2f2f7'
  }
}

export function toggleTheme() {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
  // Passt die Wahl zum Gerät, folgt die App ihm wieder.
  if (next === systemTheme()) localStorage.removeItem(KEY)
  else localStorage.setItem(KEY, next)
  apply()
}

apply()
system.addEventListener('change', apply)
