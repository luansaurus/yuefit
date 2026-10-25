import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Play, Plus, Activity, Dumbbell, ArrowRight } from 'lucide-react'
import Header from '@/components/Header'

export const instant = false

export default async function Dashboard() {
  await connection()
  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll() { return cookieStore.getAll() } } }
  )

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) redirect('/login')

  const { data: userData } = await supabase.from('users').select('name').eq('id', user.id).single()
  const userName = userData?.name || user.user_metadata?.name || 'Atleta'
  const firstName = userName.split(' ')[0]

  // Busca apenas a Ficha mais recente (nome e contagem de treinos dentro dela)
  const { data: latestRoutine } = await supabase
    .from('routines')
    .select('id, name, workouts(count)')
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  // Busca sessões recentes concluídas para o widget de status
  const { count: sessionsCount } = await supabase
    .from('workout_sessions')
    .select('*', { count: 'exact', head: true })
    .not('completed_at', 'is', null)

  return (
    <div className="min-h-screen pb-24 bg-background relative selection:bg-accent/30 selection:text-accent">
      {/* Glow de Fundo (Ambiente) */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-accent/5 blur-[120px] rounded-full pointer-events-none z-0" />
      
      <Header />

      <main className="max-w-3xl mx-auto px-6 mt-8 relative z-10">
        
        {/* Boas-vindas Premium */}
        <div className="mb-10">
          <p className="text-text-secondary text-sm font-bold uppercase tracking-widest mb-1">Bom treino,</p>
          <h1 className="text-4xl font-heading font-bold text-text-primary">
            {firstName}
          </h1>
        </div>

        {latestRoutine ? (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            
            {/* O GIGANTE BOTÃO DE INICIAR */}
            <div className="relative group">
              {/* Efeito Neon do Botão */}
              <div className="absolute -inset-1 bg-gradient-to-r from-accent/50 to-accent/0 rounded-[2rem] blur opacity-30 group-hover:opacity-60 transition duration-500"></div>
              
              <div className="relative bg-surface border-2 border-accent/30 p-8 rounded-3xl overflow-hidden">
                <div className="absolute top-0 right-0 w-40 h-40 bg-accent/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
                
                <div className="relative z-10">
                  <p className="text-accent text-sm font-bold uppercase tracking-wider mb-2 flex items-center gap-2">
                    <Activity className="w-4 h-4" /> Ficha Ativa
                  </p>
                  <h2 className="text-3xl font-heading font-bold text-text-primary mb-8">{latestRoutine.name}</h2>
                  
                  <Link 
                    href="/workout/start"
                    className="w-full py-5 bg-accent text-background rounded-2xl font-bold text-xl flex justify-center items-center gap-3 hover:scale-[1.02] transition-transform shadow-[0_0_30px_rgba(var(--theme-accent-rgb),0.4)]"
                  >
                    <Play className="w-6 h-6 fill-current" />
                    Bora Treinar
                  </Link>
                </div>
              </div>
            </div>

            {/* Status Rápido (Mini Widgets) */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-surface/50 backdrop-blur-md p-5 rounded-2xl border border-border/50 flex flex-col justify-between">
                <Link href="/history" className="group bg-surface/50 backdrop-blur-md p-5 rounded-2xl border border-border/50 flex flex-col justify-between hover:border-accent/50 hover:shadow-[0_0_15px_rgba(var(--theme-accent-rgb),0.1)] transition-all cursor-pointer">
                <div className="flex justify-between items-start mb-3">
                  <Dumbbell className="w-6 h-6 text-text-secondary group-hover:text-accent transition-colors" />
                  <ArrowRight className="w-4 h-4 text-text-secondary/50 group-hover:text-accent opacity-0 group-hover:opacity-100 transition-all transform group-hover:translate-x-1" />
                </div>
                <div>
                 <p className="text-2xl font-heading font-bold text-text-primary">
                    {/* O count vem como um array com 1 objeto graças ao PostgREST */}
                    {Array.isArray(latestRoutine.workouts) ? latestRoutine.workouts[0]?.count : 0}
                  </p>
                  <p className="text-xs text-text-secondary font-medium uppercase tracking-wider mt-1">Treinos na Ficha</p>
                </div>
              </Link>
              </div>
              <div className="bg-surface/50 backdrop-blur-md p-5 rounded-2xl border border-border/50 flex flex-col justify-between">
                
                <Link href="/history" className="group bg-surface/50 backdrop-blur-md p-5 rounded-2xl border border-border/50 flex flex-col justify-between hover:border-accent/50 hover:shadow-[0_0_15px_rgba(var(--theme-accent-rgb),0.1)] transition-all cursor-pointer">
                <div className="flex justify-between items-start mb-3">
                  <Activity className="w-6 h-6 text-text-secondary group-hover:text-accent transition-colors" />
                  <ArrowRight className="w-4 h-4 text-text-secondary/50 group-hover:text-accent opacity-0 group-hover:opacity-100 transition-all transform group-hover:translate-x-1" />
                </div>
                <div>
                  <p className="text-2xl font-heading font-bold text-text-primary">{sessionsCount || 0}</p>
                  <p className="text-xs text-text-secondary font-medium uppercase tracking-wider mt-1">Sessões Concluídas</p>
                </div>
              </Link>
              </div>
            </div>
            
          </div>
        ) : (
          <div className="text-center py-16 px-6 bg-surface/50 backdrop-blur-md border border-border/50 rounded-3xl animate-in fade-in duration-500">
            <Activity className="w-16 h-16 text-border mx-auto mb-4" />
            <h2 className="text-xl font-heading font-bold text-text-primary mb-2">Sem ficha ativa</h2>
            <p className="text-text-secondary mb-8">Monte seu primeiro pacote de treinos para começar a acompanhar seus resultados.</p>
            <Link 
              href="/routines/new"
              className="inline-flex items-center justify-center gap-2 bg-accent text-background px-8 py-4 rounded-2xl font-bold hover:brightness-110 transition-all shadow-[0_0_20px_rgba(var(--theme-accent-rgb),0.2)]"
            >
              <Plus className="w-5 h-5" />
              Criar Ficha de Treino
            </Link>
          </div>
        )}
      </main>
    </div>
  )
}