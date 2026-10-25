'use client'

import { useState } from 'react'
import { Copy, Check, Users } from 'lucide-react'

export default function InviteCard({ inviteToken, hasPartner }: { inviteToken: string, hasPartner: boolean }) {
  const [copied, setCopied] = useState(false)
  const link = `${typeof window !== 'undefined' ? window.location.origin : ''}/invite/${inviteToken}`

  const handleCopy = () => {
    navigator.clipboard.writeText(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (hasPartner) {
    return (
      <div className="bg-accent/10 border border-accent/20 p-5 rounded-2xl flex items-center gap-4">
        <div className="w-12 h-12 bg-accent/20 rounded-full flex items-center justify-center text-accent">
          <Users className="w-6 h-6" />
        </div>
        <div>
          <h4 className="font-bold text-text-primary">Dupla Conectada</h4>
          <p className="text-sm text-text-secondary mt-0.5">Suas fichas estão sincronizadas.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-surface border border-border p-5 rounded-2xl space-y-4">
      <div>
        <h4 className="font-bold text-text-primary flex items-center gap-2">
          <Users className="w-4 h-4 text-accent" /> Conectar Dupla
        </h4>
        <p className="text-xs text-text-secondary mt-1">
          Compartilhe este link para unificar as fichas e treinar junto.
        </p>
      </div>
      
      <div className="flex bg-background border border-border rounded-xl p-1">
        <input 
          type="text" 
          readOnly 
          value={link} 
          className="flex-1 bg-transparent px-3 text-xs text-text-secondary outline-none truncate"
        />
        <button 
          onClick={handleCopy}
          className="bg-surface hover:bg-surface-hover transition-colors px-4 py-2 rounded-lg text-text-primary text-sm font-bold flex items-center gap-2 border border-border/50"
        >
          {copied ? <Check className="w-4 h-4 text-accent" /> : <Copy className="w-4 h-4" />}
          {copied ? 'Copiado!' : 'Copiar'}
        </button>
      </div>
    </div>
  )
}