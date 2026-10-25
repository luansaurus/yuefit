'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Dumbbell, Home, User, LogOut, Library } from 'lucide-react'
import { createBrowserClient } from '@supabase/ssr'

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
    <header className="border-b border-border/50 bg-background/60 backdrop-blur-xl sticky top-0 z-50">
      <div className="max-w-3xl mx-auto px-6 h-16 flex justify-between items-center">
        {/* Logo / Brand */}
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 bg-accent/10 rounded-full flex items-center justify-center border border-accent/20 group-hover:bg-accent/20 transition-colors">
            <Dumbbell className="text-accent w-4 h-4" />
          </div>
          <span className="font-heading font-bold text-lg text-text-primary tracking-wide uppercase">YueFit</span>
        </Link>

        {/* Navegação */}
        <nav className="flex items-center gap-1">
          <Link 
            href="/" 
            className={`p-2 rounded-lg flex items-center gap-2 transition-colors ${
              pathname === '/' ? 'bg-accent/10 text-accent' : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="hidden sm:inline text-sm font-medium">Início</span>
          </Link>
          
          <Link 
            href="/routines" 
            className={`p-2 rounded-lg flex items-center gap-2 transition-colors ${
              pathname.startsWith('/routines') ? 'bg-accent/10 text-accent' : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary'
            }`}
          >
            <Library className="w-5 h-5" />
            <span className="hidden sm:inline text-sm font-medium">Rotinas</span>
          </Link>

          <Link 
            href="/profile" 
            className={`p-2 rounded-lg flex items-center gap-2 transition-colors ${
              pathname === '/profile' ? 'bg-accent/10 text-accent' : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary'
            }`}
          >
            <User className="w-5 h-5" />
            <span className="hidden sm:inline text-sm font-medium">Perfil</span>
          </Link>

          <button 
            onClick={handleLogout}
            className="p-2 ml-2 rounded-lg text-text-secondary hover:bg-red-500/10 hover:text-red-500 transition-colors"
            title="Sair"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </nav>
      </div>
    </header>
  )
}