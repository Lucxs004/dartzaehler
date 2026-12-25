import { SunMoon } from 'lucide-react'
import { toggleTheme } from '../theme'

export default function ThemeButton() {
  return (
    <button className="back theme" aria-label="Hell oder dunkel" onClick={toggleTheme}>
      <SunMoon aria-hidden />
    </button>
  )
}
