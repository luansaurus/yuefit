'use client'

import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import { Edit2, Trash2, Loader2, AlertTriangle } from 'lucide-react'
import Link from 'next/link'

export default function RoutineActions({ routineId }: { routineId: string }) {
  const router = useRouter()
  const [isDeleting, setIsDeleting] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [mounted, setMounted] = useState(false)

  // Garante que o Portal só é renderizado no cliente para evitar erros do Next.js
  useEffect(() => {
    setMounted(true)
  }, [])

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  const confirmDelete = async () => {
    setIsDeleting(true)
    
    const { error } = await supabase.from('routines').delete().eq('id', routineId)
    
    if (error) {
      alert('Erro ao excluir: ' + error.message)
      setIsDeleting(false)
      setShowModal(false)
    } else {
      setShowModal(false)
      router.refresh()
    }
  }

  // O conteúdo do modal separado numa variável
  const modalContent = (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-surface border border-border/50 p-6 rounded-3xl max-w-sm w-full shadow-2xl relative overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
        
        <div className="flex flex-col items-center text-center relative z-10">
          <div className="w-16 h-16 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mb-4 border border-red-500/20">
            <AlertTriangle className="w-8 h-8" />
          </div>
          
          <h3 className="text-xl font-heading font-bold text-text-primary mb-2">Excluir Ficha?</h3>
          <p className="text-sm text-text-secondary mb-8">
            Esta ação não pode ser desfeita. Todos os treinos e exercícios vinculados a esta ficha serão apagados permanentemente.
          </p>
          
          <div className="flex gap-3 w-full">
            <button 
              onClick={() => setShowModal(false)}
              disabled={isDeleting}
              className="flex-1 py-3 px-4 bg-background border border-border rounded-xl font-bold text-text-primary hover:bg-surface-hover transition-colors disabled:opacity-50"
            >
              Cancelar
            </button>
            <button 
              onClick={confirmDelete}
              disabled={isDeleting}
              className="flex-1 py-3 px-4 bg-red-500 text-white rounded-xl font-bold flex justify-center items-center gap-2 hover:bg-red-600 transition-colors shadow-[0_0_15px_rgba(239,68,68,0.3)] disabled:opacity-50"
            >
              {isDeleting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Sim, excluir'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <>
      <div className="flex items-center gap-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity relative z-10">
        <Link 
          href={`/routines/${routineId}/edit`}
          className="p-2 text-text-secondary hover:text-accent transition-colors bg-background rounded-lg border border-border/50 shadow-sm"
          title="Editar Ficha"
        >
          <Edit2 className="w-4 h-4" />
        </Link>
        <button 
          onClick={() => setShowModal(true)}
          className="p-2 text-text-secondary hover:text-red-500 transition-colors bg-background rounded-lg border border-border/50 shadow-sm"
          title="Excluir Ficha"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Usamos o createPortal para teletransportar o modal para o <body> */}
      {showModal && mounted && createPortal(modalContent, document.body)}
    </>
  )
}