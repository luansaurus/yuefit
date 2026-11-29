'use client'

import { Loader2 } from 'lucide-react'

type CancelWorkoutModalProps = {
  isOpen: boolean
  canceling: boolean
  onClose: () => void
  onConfirm: () => void
}

export default function CancelWorkoutModal({
  isOpen,
  canceling,
  onClose,
  onConfirm,
}: CancelWorkoutModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-surface border border-border/50 p-6 rounded-3xl max-w-sm w-full shadow-2xl animate-in zoom-in-95 duration-200">
        <h3 className="text-xl font-heading font-bold text-text-primary mb-2 text-center">Cancelar Treino?</h3>
        <p className="text-sm text-text-secondary mb-6 text-center">
          Você perderá todo o progresso desta sessão. Se quiser apenas sair e continuar depois, use a seta de voltar no canto esquerdo.
        </p>
        <div className="flex gap-3 w-full">
          <button
            onClick={onClose}
            className="flex-1 py-3 bg-background border border-border rounded-xl font-bold text-text-primary hover:bg-surface-hover active:scale-[0.98] transition-all"
          >
            Não, voltar
          </button>
          <button
            onClick={onConfirm}
            disabled={canceling}
            className="flex-1 py-3 bg-red-500 text-white rounded-xl font-bold flex justify-center items-center gap-2 hover:bg-red-600 active:scale-[0.98] transition-all shadow-[0_0_15px_rgba(239,68,68,0.3)]"
          >
            {canceling ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Sim, abortar'}
          </button>
        </div>
      </div>
    </div>
  )
}