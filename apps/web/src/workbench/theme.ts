import { useEffect, useState } from 'react'

export type Theme = 'light' | 'dark'

/** Also read by public/theme.js, before first paint. */
const key = 'protoforge-theme'
const system = matchMedia('(prefers-color-scheme: dark)')

/** The user's choice, or the system preference until they make one. */
function current(): Theme {
  const chosen = document.documentElement.dataset.theme
  if (chosen === 'light' || chosen === 'dark') return chosen
  return system.matches ? 'dark' : 'light'
}

/** Colors live in style.css. This only selects and remembers the theme. */
export function useTheme() {
  const [theme, setTheme] = useState(current)
  useEffect(() => {
    const update = () => setTheme(current())
    system.addEventListener('change', update)
    return () => system.removeEventListener('change', update)
  }, [])
  function toggle() {
    const next = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    setTheme(next)
    try {
      localStorage.setItem(key, next)
    } catch {
      // Storage is blocked or full. The choice lasts until the page reloads.
    }
  }
  return { theme, toggle }
}
