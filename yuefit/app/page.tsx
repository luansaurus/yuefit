import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Dumbbell, Plus, Activity, Calendar } from 'lucide-react'

// Avisa ao Next.js 16 que esta rota é intencionalmente bloqueante (não usa cache estático).
export const instant = false

export default async function Dashboard() {
  // Informa ao Next.js para aguardar a requisição real antes de continuar
  await connection()

  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
      },
    }
  )

  // Verifica se o usuário tem a sessão iniciada
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    redirect('/login')
  }

  // Busca o nome do usuário na tabela public.users
  const { data: userData } = await supabase
    .from('users')
    .select('name')
    .eq('id', user.id)
    .single()

  const userName = userData?.name || user.user_metadata?.name || 'Atleta'
  const firstName = userName.split(' ')[0]

  // Busca as rotinas
  const { data: routines } = await supabase
    .from('routines')
    .select('*')
    .order('created_at', { ascending: true })

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="bg-surface border-b border-border pt-12 pb-6 px-6 shadow-sm sticky top-0 z-10">
        <div className="max-w-3xl mx-auto flex justify-between items-center">
          <div>
            <p className="text-text-secondary text-sm font-medium">Bem-vindo de volta,</p>
            <h1 className="text-2xl font-heading font-bold text-text-primary">
              {firstName}
            </h1>
          </div>
          <div className="w-12 h-12 bg-accent/10 rounded-full flex items-center justify-center border border-accent/20">
            <Dumbbell className="text-accent w-6 h-6" />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-3xl mx-auto px-6 mt-8">
        
        {/* Quick Stats / Actions */}
        <div className="grid grid-cols-2 gap-4 mb-10">
          <div className="bg-surface p-4 rounded-2xl border border-border flex flex-col items-center justify-center gap-2">
            <Activity className="w-6 h-6 text-accent" />
            <span className="text-sm text-text-secondary font-medium">Histórico</span>
          </div>
          <div className="bg-surface p-4 rounded-2xl border border-border flex flex-col items-center justify-center gap-2">
            <Calendar className="w-6 h-6 text-accent" />
            <span className="text-sm text-text-secondary font-medium">Calendário</span>
          </div>
        </div>

        {/* Routines Section */}
        <div className="flex justify-between items-end mb-6">
          <h2 className="text-xl font-heading font-bold text-text-primary">Minhas Rotinas</h2>
          <Link 
            href="/routines/new"
            className="text-sm font-semibold text-accent hover:text-accent-hover flex items-center gap-1 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nova
          </Link>
        </div>

        <div className="flex flex-col gap-4">
          {routines && routines.length > 0 ? (
            routines.map((routine) => (
              <div 
                key={routine.id} 
                className="bg-surface p-5 rounded-2xl border border-border hover:border-accent/50 transition-colors group cursor-pointer flex justify-between items-center"
              >
                <div>
                  <h3 className="text-lg font-bold text-text-primary group-hover:text-accent transition-colors">
                    {routine.name}
                  </h3>
                  <p className="text-sm text-text-secondary mt-1">
                    {routine.is_active ? 'Rotina Ativa' : 'Arquivada'}
                  </p>
                </div>
                <div className="w-10 h-10 rounded-full bg-background flex items-center justify-center border border-border group-hover:border-accent/30">
                  <Plus className="w-5 h-5 text-text-secondary group-hover:text-accent" />
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12 px-6 bg-surface border border-border border-dashed rounded-2xl">
              <Dumbbell className="w-12 h-12 text-border mx-auto mb-4" />
              <p className="text-text-primary font-medium mb-1">Nenhuma rotina encontrada</p>
              <p className="text-sm text-text-secondary mb-6">Comece montando seu primeiro treino.</p>
              <Link 
                href="/routines/new"
                className="inline-flex items-center justify-center gap-2 bg-accent text-accent-foreground px-6 py-3 rounded-xl font-bold hover:bg-accent-hover transition-colors"
              >
                <Plus className="w-5 h-5" />
                Criar Rotina
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}