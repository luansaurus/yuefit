'use client'

import { useRouter } from 'next/navigation'
import { Palette } from 'lucide-react'
import { useEffect, useState } from 'react'

const THEMES = [
  { id: 'neon-green', color: '#a3e635' },
  { id: 'neon-blue', color: '#38bdf8' },
  { id: 'neon-pink', color: '#f472b6' },
  { id: 'neon-purple', color: '#c084fc' },
  { id: 'neon-orange', color: '#fb923c' },
  { id: 'neon-red', color: '#f87171' },
  { id: 'neon-cyan', color: '#22d3ee' },
  { id: 'neon-yellow', color: '#facc15' },
]

export default function ThemePicker() {
  const router = useRouter()
  const [currentTheme, setCurrentTheme] = useState('neon-green')

  useEffect(() => {
    const themeCookie = document.cookie.split('; ').find(row => row.startsWith('yuefit-theme='))
    if (themeCookie) {
      setCurrentTheme(themeCookie.split('=')[1])
    }
  }, [])

  const changeTheme = (themeId: string) => {
    document.cookie = `yuefit-theme=${themeId}; path=/; max-age=31536000`
    setCurrentTheme(themeId)
    router.refresh()
  }

  return (
    <div className="glass p-6 rounded-2xl">
      <div className="flex items-center gap-2 mb-4">
        <Palette className="w-5 h-5 text-accent" />
        <h3 className="text-lg font-bold text-text-primary">Personalizar Tema</h3>
      </div>
      
      <div className="flex flex-wrap gap-4">
        {THEMES.map((theme) => (
          <button
            key={theme.id}
            onClick={() => changeTheme(theme.id)}
            className={`w-10 h-10 rounded-full transition-all duration-300 ${
              currentTheme === theme.id 
                ? 'ring-2 ring-offset-2 ring-offset-surface ring-white scale-110' 
                : 'hover:scale-110 opacity-70 hover:opacity-100'
            }`}
            style={{ backgroundColor: theme.color, boxShadow: currentTheme === theme.id ? `0 0 15px ${theme.color}40` : 'none' }}
            aria-label={`Mudar para o tema ${theme.id}`}
          />
        ))}
      </div>
    </div>
  )
}