type DumbbellLoaderProps = {
  text?: string
  fullScreen?: boolean
}

export default function DumbbellLoader({ text = 'Carregando...', fullScreen = false }: DumbbellLoaderProps) {
  const content = (
    <div className="flex flex-col items-center justify-center gap-4 select-none">
      <svg
        viewBox="0 0 64 64"
        className="w-16 h-16 text-accent drop-shadow-[0_0_15px_rgba(var(--theme-accent-rgb),0.55)]"
        aria-hidden="true"
      >
        <g>
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0 6; 0 -8; 0 -8; 0 6"
            keyTimes="0; 0.45; 0.55; 1"
            dur="1.05s"
            repeatCount="indefinite"
            calcMode="spline"
            keySplines="0.4 0 0.2 1; 0 0 1 1; 0.4 0 0.2 1"
          />
          {/* Barra */}
          <rect x="16" y="29" width="32" height="6" rx="3" fill="currentColor" />
          {/* Anilhas Esquerda */}
          <rect x="10" y="18" width="7" height="28" rx="3" fill="currentColor" />
          <rect x="4" y="22" width="5" height="20" rx="2.5" fill="currentColor" opacity="0.65" />
          {/* Anilhas Direita */}
          <rect x="47" y="18" width="7" height="28" rx="3" fill="currentColor" />
          <rect x="55" y="22" width="5" height="20" rx="2.5" fill="currentColor" opacity="0.65" />
        </g>
        {/* Sombra pulsando conforme o halter sobe */}
        <ellipse cx="32" cy="54" rx="18" ry="3" fill="currentColor" opacity="0.2">
          <animate attributeName="rx" values="18; 10; 10; 18" keyTimes="0; 0.45; 0.55; 1" dur="1.05s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.28; 0.08; 0.08; 0.28" keyTimes="0; 0.45; 0.55; 1" dur="1.05s" repeatCount="indefinite" />
        </ellipse>
      </svg>

      {text && (
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-text-secondary animate-pulse text-center">
          {text}
        </p>
      )}
    </div>
  )

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-[120] bg-background/80 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in duration-150">
        <div className="glass px-8 py-7 rounded-3xl border border-accent/20 shadow-neon">
          {content}
        </div>
      </div>
    )
  }

  return <div className="py-12 flex items-center justify-center">{content}</div>
}