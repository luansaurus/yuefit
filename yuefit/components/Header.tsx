'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Home, User, LogOut, Library } from 'lucide-react'
import { createBrowserClient } from '@supabase/ssr'
import Logo from './Logo'
import HelpButton from './HelpButton'

export default function Header() {
  const pathname = usePathname()
  const router = useRouter()
  
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <header className="h-20 border-b border-border/50 bg-background/80 backdrop-blur-xl sticky top-0 z-50 transition-colors">
      <div className="max-w-3xl mx-auto px-6 h-full flex justify-between items-center">
        
        {/* Logo / Brand */}
        <Link href="/" className="flex items-center gap-2 group">
          <Logo className="w-9 h-9 group-hover:scale-105 transition-transform duration-300" />
          <span className="font-heading font-extrabold text-xl tracking-wide hidden sm:block">
            <span className="text-text-primary">Yue</span>
            <span className="text-accent">Fit</span>
          </span>
        </Link>

        {/* Navegação */}
        <nav className="flex items-center gap-1 sm:gap-2">
          <Link 
            href="/" 
            className={`p-2 sm:px-3 sm:py-2 rounded-xl flex items-center gap-2 transition-all ${
              pathname === '/' ? 'bg-accent/10 text-accent' : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary'
            }`}
            title="Início"
          >
            <Home className="w-5 h-5" />
            <span className="hidden sm:inline text-sm font-bold">Início</span>
          </Link>
          
          <Link 
            href="/routines" 
            className={`p-2 sm:px-3 sm:py-2 rounded-xl flex items-center gap-2 transition-all ${
              pathname.startsWith('/routines') ? 'bg-accent/10 text-accent' : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary'
            }`}
            title="Rotinas"
          >
            <Library className="w-5 h-5" />
            <span className="hidden sm:inline text-sm font-bold">Rotinas</span>
          </Link>

          <Link 
            href="/profile" 
            className={`p-2 sm:px-3 sm:py-2 rounded-xl flex items-center gap-2 transition-all ${
              pathname === '/profile' ? 'bg-accent/10 text-accent' : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary'
            }`}
            title="Perfil"
          >
            <User className="w-5 h-5" />
            <span className="hidden sm:inline text-sm font-bold">Perfil</span>
          </Link>

          <div className="w-px h-6 bg-border/50 mx-1"></div>

          <HelpButton />

          <button 
            onClick={handleLogout}
            className="p-2 rounded-xl text-text-secondary hover:bg-red-500/10 hover:text-red-500 transition-colors"
            title="Sair"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </nav>
      </div>
    </header>
  )
}