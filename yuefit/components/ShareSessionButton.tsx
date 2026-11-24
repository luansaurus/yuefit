'use client'

import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { createBrowserClient } from '@supabase/ssr'
import { toPng } from 'html-to-image'
import {
  Share2,
  Download,
  X,
  Loader2,
  Flame,
  Clock,
  Dumbbell,
  Layers,
  Users,
  Sparkles,
  Moon,
  Camera,
  Image as ImageIcon,
  HeartPulse,
  RefreshCw,
  SwitchCamera,
  Trash2,
  Check,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Move,
} from 'lucide-react'
import DumbbellLoader from '@/components/DumbbellLoader'

type ShareMode = 'card' | 'sticker' | 'photo'

type SessionSummary = {
  workoutName: string
  dateLabel: string
  durationMin: number
  totalSets: number
  totalExercises: number
  isDuo: boolean
  cardioType: string | null
  cardioMinutes: number | null
}

// Redimensiona e comprime a imagem para ~150KB antes de subir ao Supabase
async function compressImageToBlob(sourceDataUrl: string, maxDim = 1080): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      let { width, height } = img
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width)
          width = maxDim
        } else {
          width = Math.round((width * maxDim) / height)
          height = maxDim
        }
      }
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) return reject(new Error('Canvas indisponível'))
      ctx.drawImage(img, 0, 0, width, height)
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Erro ao comprimir'))),
        'image/jpeg',
        0.82
      )
    }
    img.onerror = reject
    img.src = sourceDataUrl
  })
}

// Converte a URL assinada do Supabase em base64 para evitar bloqueio de CORS no html-to-image mobile
async function urlToDataUrl(url: string): Promise<string> {
  const res = await fetch(url)
  const blob = await res.blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () =>
      typeof reader.result === 'string'
        ? resolve(reader.result)
        : reject(new Error('Falha ao converter imagem'))
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

export default function ShareSessionButton({
  sessionId,
  userId,
}: {
  sessionId: string
  userId?: string
}) {
  const [showModal, setShowModal] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [photoSavedFeedback, setPhotoSavedFeedback] = useState(false)
  const [mode, setMode] = useState<ShareMode>('card')
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null)
  const [siteUrl, setSiteUrl] = useState('yuefit.vercel.app')
  const [summary, setSummary] = useState<SessionSummary | null>(null)

  // Estados de enquadramento (mover + zoom)
  const [photoZoom, setPhotoZoom] = useState(1)
  const [photoPos, setPhotoPos] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const dragStartRef = useRef({ x: 0, y: 0 })

  // Estados da câmera ao vivo
  const [cameraActive, setCameraActive] = useState(false)
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user')
  const [cameraError, setCameraError] = useState<string | null>(null)

  const cardRef = useRef<HTMLDivElement>(null)
  const galleryInputRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    setMounted(true)
    if (typeof window !== 'undefined' && window.location.host && !window.location.host.includes('localhost')) {
      setSiteUrl(window.location.host)
    }
  }, [])

  // Gerencia abertura e fechamento seguro da câmera
  useEffect(() => {
    if (!cameraActive || !showModal || mode !== 'photo') return

    let activeStream: MediaStream | null = null
    let cancelled = false

    async function initCamera() {
      setCameraError(null)
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Seu navegador não suporta acesso direto à câmera. Use a opção Galeria.')
        setCameraActive(false)
        return
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode } },
          audio: false,
        })

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }

        activeStream = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
        }
      } catch {
        if (!cancelled) {
          setCameraError('Permissão de câmera negada ou câmera indisponível.')
          setCameraActive(false)
        }
      }
    }

    initCamera()

    return () => {
      cancelled = true
      if (activeStream) {
        activeStream.getTracks().forEach((t) => t.stop())
      }
    }
  }, [cameraActive, facingMode, showModal, mode])

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  const resetPhotoTransform = () => {
    setPhotoZoom(1)
    setPhotoPos({ x: 0, y: 0 })
  }

  const handleCloseModal = () => {
    setCameraActive(false)
    setShowModal(false)
  }

  const handleOpen = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setShowModal(true)
    if (summary) {
      if (photoDataUrl) setMode('photo')
      return
    }

    setLoading(true)

    let currentUserId = userId
    if (!currentUserId) {
      const { data: authData } = await supabase.auth.getUser()
      currentUserId = authData.user?.id
    }

    const { data, error } = await supabase
      .from('workout_sessions')
      .select(`
        id, user_id, custom_name, cardio_type, cardio_minutes, photo_path, started_at, completed_at,
        workouts ( name ),
        workout_logs ( is_partner, exercise_id )
      `)
      .eq('id', sessionId)
      .single()

    if (!error && data) {
      const workoutObj: any = Array.isArray(data.workouts) ? data.workouts[0] : data.workouts
      const diffMs = new Date(data.completed_at).getTime() - new Date(data.started_at).getTime()
      const durationMin = Math.max(1, Math.floor(diffMs / 60000))

      const allLogs = data.workout_logs || []
      const hasPartnerLogs = allLogs.some((l: any) => l.is_partner)

      const myLogs = currentUserId
        ? allLogs.filter((log: any) =>
            data.user_id === currentUserId ? !log.is_partner : log.is_partner
          )
        : allLogs

      const uniqueExercises = new Set(myLogs.map((l: any) => l.exercise_id))

      if (data.photo_path) {
        const { data: signedData } = await supabase.storage
          .from('workout-photos')
          .createSignedUrl(data.photo_path, 3600)

        if (signedData?.signedUrl) {
          try {
            const base64 = await urlToDataUrl(signedData.signedUrl)
            setPhotoDataUrl(base64)
          } catch {
            setPhotoDataUrl(signedData.signedUrl)
          }
          setMode('photo')
        }
      }

      setSummary({
        workoutName: data.custom_name || workoutObj?.name || 'Treino Livre',
        dateLabel: new Date(data.started_at).toLocaleDateString('pt-BR', {
          weekday: 'short',
          day: '2-digit',
          month: 'short',
        }),
        durationMin,
        totalSets: myLogs.length,
        totalExercises: uniqueExercises.size,
        isDuo: hasPartnerLogs,
        cardioType: data.cardio_type || null,
        cardioMinutes: data.cardio_minutes || null,
      })
    }
    setLoading(false)
  }

  // Salva a foto no bucket privado e grava apenas o caminho na tabela
  const uploadAndSavePhoto = async (rawDataUrl: string) => {
    setPhotoDataUrl(rawDataUrl)
    resetPhotoTransform()
    setUploadingPhoto(true)
    setPhotoSavedFeedback(false)

    try {
      const blob = await compressImageToBlob(rawDataUrl)
      const filePath = `${sessionId}/photo.jpg`

      const { error: uploadError } = await supabase.storage
        .from('workout-photos')
        .upload(filePath, blob, {
          contentType: 'image/jpeg',
          upsert: true,
        })

      if (uploadError) throw uploadError

      const { error: dbError } = await supabase
        .from('workout_sessions')
        .update({ photo_path: filePath })
        .eq('id', sessionId)

      if (dbError) throw dbError

      setPhotoSavedFeedback(true)
      setTimeout(() => setPhotoSavedFeedback(false), 3000)
    } catch (err: any) {
      alert(`Erro ao salvar foto: ${err?.message || 'verifique as permissões do Supabase.'}`)
    } finally {
      setUploadingPhoto(false)
    }
  }

  const handleDeletePhoto = async () => {
    setUploadingPhoto(true)
    try {
      await supabase.storage.from('workout-photos').remove([`${sessionId}/photo.jpg`])
      await supabase
        .from('workout_sessions')
        .update({ photo_path: null })
        .eq('id', sessionId)

      setPhotoDataUrl(null)
      resetPhotoTransform()
    } catch {
      alert('Erro ao remover a foto.')
    } finally {
      setUploadingPhoto(false)
    }
  }

  const handleCapturePhoto = () => {
    const video = videoRef.current
    if (!video || !video.videoWidth) return

    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0)
      ctx.scale(-1, 1)
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    const captured = canvas.toDataURL('image/jpeg', 0.9)
    setCameraActive(false)
    uploadAndSavePhoto(captured)
  }

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCameraActive(false)
        setMode('photo')
        uploadAndSavePhoto(reader.result)
      }
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  // Handlers de arrastar a foto
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPhoto || !photoDataUrl) return
    e.currentTarget.setPointerCapture(e.pointerId)
    setIsDragging(true)
    dragStartRef.current = {
      x: e.clientX - photoPos.x,
      y: e.clientY - photoPos.y,
    }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return
    setPhotoPos({
      x: e.clientX - dragStartRef.current.x,
      y: e.clientY - dragStartRef.current.y,
    })
  }

  const handlePointerUp = () => {
    setIsDragging(false)
  }

  const generatePng = async () => {
    if (!cardRef.current) return null
    const options = {
      cacheBust: false,
      pixelRatio: 2,
      backgroundColor: mode === 'sticker' ? undefined : '#09090b',
    }
    // Primeira passada garante que o Safari/iOS carregue a imagem embutida no SVG
    await toPng(cardRef.current, options)
    return await toPng(cardRef.current, options)
  }

  const handleDownload = async () => {
    if (!summary) return
    setExporting(true)
    try {
      const dataUrl = await generatePng()
      if (!dataUrl) return

      const res = await fetch(dataUrl)
      const blob = await res.blob()
      const blobUrl = URL.createObjectURL(blob)

      const safeName = summary.workoutName.toLowerCase().replace(/[^a-z0-9]+/gi, '-')
      const suffix = mode === 'card' ? '' : `-${mode}`

      const link = document.createElement('a')
      link.href = blobUrl
      link.download = `yuefit-${safeName}${suffix}.png`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      setTimeout(() => URL.revokeObjectURL(blobUrl), 5000)
    } catch {
      alert('Não foi possível gerar a imagem.')
    } finally {
      setExporting(false)
    }
  }

  const handleNativeShare = async () => {
    if (!summary) return
    setExporting(true)
    try {
      const dataUrl = await generatePng()
      if (!dataUrl) return

      const res = await fetch(dataUrl)
      const blob = await res.blob()
      const file = new File([blob], `yuefit-treino.png`, { type: 'image/png' })

      const shareUrl = `https://${siteUrl}`
      const cardioText =
        summary.cardioType && summary.cardioMinutes
          ? ` + ${summary.cardioMinutes}m de ${summary.cardioType}`
          : ''

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Treino Concluído: ${summary.workoutName}`,
          text: `Treino pago! ${summary.totalExercises} exercícios e ${summary.totalSets} séries em ${summary.durationMin} min${cardioText}. Registre seus treinos em ${shareUrl}`,
          files: [file],
        })
      } else {
        await handleDownload()
      }
    } catch {
      // Cancelado pelo usuário
    } finally {
      setExporting(false)
    }
  }

  const isSticker = mode === 'sticker'
  const isPhoto = mode === 'photo'
  const hasPhotoTransform = photoZoom !== 1 || photoPos.x !== 0 || photoPos.y !== 0

  const modalContent = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={handleCloseModal}
    >
      <div
        className="bg-surface border border-border/60 rounded-3xl max-w-sm w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barra Superior */}
        <div className="p-3.5 border-b border-border/50 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setCameraActive(false)
                setMode('card')
              }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                mode === 'card'
                  ? 'bg-accent text-[#09090b]'
                  : 'bg-background text-text-secondary border border-border/50 hover:text-text-primary'
              }`}
            >
              <Moon className="w-3.5 h-3.5" /> Card
            </button>
            <button
              type="button"
              onClick={() => {
                setCameraActive(false)
                setMode('sticker')
              }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                mode === 'sticker'
                  ? 'bg-accent text-[#09090b]'
                  : 'bg-background text-text-secondary border border-border/50 hover:text-text-primary'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> Sticker
            </button>
            <button
              type="button"
              onClick={() => setMode('photo')}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                mode === 'photo'
                  ? 'bg-accent text-[#09090b]'
                  : 'bg-background text-text-secondary border border-border/50 hover:text-text-primary'
              }`}
            >
              <Camera className="w-3.5 h-3.5" /> Foto
            </button>
          </div>

          <button
            type="button"
            onClick={handleCloseModal}
            className="p-2 text-text-secondary hover:text-text-primary rounded-xl hover:bg-surface-hover transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Preview */}
        <div
          className={`flex-1 overflow-y-auto p-5 flex flex-col items-center justify-center gap-3 ${
            isSticker
              ? 'bg-[radial-gradient(#27272a_1px,transparent_1px)] [background-size:16px_16px] bg-zinc-950'
              : 'bg-background/60'
          }`}
        >
          {loading ? (
            <DumbbellLoader text="Gerando card..." />
          ) : summary ? (
            <>
              {/* CÂMERA AO VIVO */}
              {isPhoto && cameraActive ? (
                <div className="w-full space-y-3">
                  <div className="w-full aspect-[4/5] rounded-[1.75rem] relative overflow-hidden bg-black border-2 border-accent/60 shadow-2xl">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className={`w-full h-full object-cover ${facingMode === 'user' ? '-scale-x-100' : ''}`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/75 pointer-events-none" />

                    <button
                      type="button"
                      onClick={() => setFacingMode(facingMode === 'user' ? 'environment' : 'user')}
                      className="absolute top-3 right-3 p-2.5 rounded-full bg-black/50 backdrop-blur-md text-white border border-white/20 hover:bg-black/70 active:scale-95 transition-all"
                      title="Virar câmera"
                    >
                      <SwitchCamera className="w-4 h-4" />
                    </button>

                    <div className="absolute top-4 left-4 pointer-events-none">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-accent">
                        <Flame className="w-3.5 h-3.5 fill-current" /> Treino Pago
                      </span>
                    </div>

                    <div className="absolute bottom-4 inset-x-0 flex items-center justify-center gap-6">
                      <button
                        type="button"
                        onClick={() => setCameraActive(false)}
                        className="px-3 py-1.5 rounded-xl bg-black/50 backdrop-blur-md text-xs font-bold text-white border border-white/20"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={handleCapturePhoto}
                        className="w-14 h-14 rounded-full bg-white border-4 border-accent shadow-neon active:scale-90 transition-transform"
                        title="Tirar Foto"
                      />
                      <div className="w-16" />
                    </div>
                  </div>
                </div>
              ) : isPhoto && !photoDataUrl ? (
                /* ESCOLHA INICIAL DO MODO FOTO */
                <div className="w-full py-10 px-5 rounded-[1.75rem] border-2 border-dashed border-border/60 bg-surface/40 text-center space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-accent/10 border border-accent/20 text-accent flex items-center justify-center mx-auto">
                    <Camera className="w-7 h-7" />
                  </div>
                  <div>
                    <p className="font-heading font-bold text-base text-text-primary">
                      Registro fotográfico privado
                    </p>
                    <p className="text-xs text-text-secondary mt-1">
                      Visível apenas para você{summary.isDuo ? ' e sua dupla' : ''}. Baixe com a moldura se quiser postar nos Stories.
                    </p>
                    {cameraError && (
                      <p className="text-xs font-bold text-red-400 mt-2">{cameraError}</p>
                    )}
                  </div>
                  <div className="flex gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setCameraActive(true)}
                      className="flex-1 py-3 px-3 bg-accent text-[#09090b] rounded-xl font-black text-xs flex items-center justify-center gap-1.5 hover:brightness-110 active:scale-95 transition-all"
                    >
                      <Camera className="w-4 h-4" /> Abrir Câmera
                    </button>
                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      className="flex-1 py-3 px-3 bg-background border border-border rounded-xl font-bold text-xs text-text-primary flex items-center justify-center gap-1.5 hover:bg-surface-hover active:scale-95 transition-all"
                    >
                      <ImageIcon className="w-4 h-4" /> Galeria
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* CARD EXPORTÁVEL */}
                  <div
                    ref={cardRef}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    className={`w-full rounded-[1.75rem] relative overflow-hidden ${
                      isPhoto
                        ? 'aspect-[4/5] p-5 flex flex-col justify-between bg-[#09090b] text-white border-2 border-accent/60 shadow-[0_0_30px_-10px_rgba(var(--theme-accent-rgb),0.5)] touch-none select-none cursor-grab active:cursor-grabbing'
                        : isSticker
                          ? 'p-5 bg-transparent text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]'
                          : 'p-5 bg-[#09090b] text-white border border-zinc-800 shadow-2xl'
                    }`}
                  >
                    {/* Fundo Foto + Degradês */}
                    {isPhoto && photoDataUrl && (
                      <>
                        <img
                          src={photoDataUrl}
                          alt="Foto do treino"
                          draggable={false}
                          style={{
                            transform: `translate(${photoPos.x}px, ${photoPos.y}px) scale(${photoZoom})`,
                          }}
                          className={`absolute inset-0 w-full h-full object-cover select-none pointer-events-none ${
                            isDragging ? '' : 'transition-transform duration-75'
                          }`}
                        />
                        <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/15 to-black/90 pointer-events-none" />
                      </>
                    )}

                    {/* Glow apenas no modo Card */}
                    {mode === 'card' && (
                      <div className="absolute -top-16 -right-16 w-44 h-44 bg-accent/20 rounded-full blur-3xl pointer-events-none" />
                    )}

                    {/* Topo */}
                    <div className="relative z-10 flex items-center justify-between pointer-events-none">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-accent">
                        <Flame className="w-3.5 h-3.5 fill-current" /> Treino Pago
                      </span>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                        {summary.dateLabel}
                      </span>
                    </div>

                    {/* Bloco Inferior */}
                    <div className={`relative z-10 flex flex-col gap-3.5 pointer-events-none ${isPhoto ? 'mt-auto' : 'mt-4'}`}>
                      <div>
                        <h2 className="text-xl font-heading font-black tracking-tight leading-snug text-white">
                          {summary.workoutName}
                        </h2>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          {summary.isDuo && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-accent/20 text-accent border border-accent/30">
                              <Users className="w-2.5 h-2.5" /> Em Dupla
                            </span>
                          )}
                          {summary.cardioType && summary.cardioMinutes && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-white/10 text-zinc-100 border border-white/20">
                              <HeartPulse className="w-2.5 h-2.5 text-accent" /> {summary.cardioType} • {summary.cardioMinutes}m
                            </span>
                          )}
                        </div>
                      </div>

                      {/* 3 Métricas */}
                      <div className="grid grid-cols-3 gap-2">
                        <div
                          className={`p-2.5 rounded-xl text-center ${
                            isSticker || isPhoto
                              ? 'bg-black/50 backdrop-blur-md border border-white/15'
                              : 'bg-zinc-900/80 border border-zinc-800'
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5 text-accent mx-auto mb-1" />
                          <p className="text-base font-heading font-black leading-none">{summary.durationMin}m</p>
                          <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-300 mt-1">
                            Tempo
                          </p>
                        </div>

                        <div
                          className={`p-2.5 rounded-xl text-center ${
                            isSticker || isPhoto
                              ? 'bg-black/50 backdrop-blur-md border border-white/15'
                              : 'bg-zinc-900/80 border border-zinc-800'
                          }`}
                        >
                          <Dumbbell className="w-3.5 h-3.5 text-accent mx-auto mb-1" />
                          <p className="text-base font-heading font-black leading-none">{summary.totalExercises}</p>
                          <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-300 mt-1">
                            Exercícios
                          </p>
                        </div>

                        <div
                          className={`p-2.5 rounded-xl text-center ${
                            isSticker || isPhoto
                              ? 'bg-black/50 backdrop-blur-md border border-white/15'
                              : 'bg-zinc-900/80 border border-zinc-800'
                          }`}
                        >
                          <Layers className="w-3.5 h-3.5 text-accent mx-auto mb-1" />
                          <p className="text-base font-heading font-black leading-none">{summary.totalSets}</p>
                          <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-300 mt-1">
                            Séries
                          </p>
                        </div>
                      </div>

                      {/* Rodapé com Marca + Link */}
                      <div className="pt-2.5 border-t border-white/15 flex items-center justify-between">
                        <span className="text-xs font-heading font-black tracking-widest uppercase text-white">
                          Yue<span className="text-accent">Fit</span>
                        </span>
                        <span className="text-[10px] font-bold text-zinc-300 tracking-wide">
                          {siteUrl}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Controles de Enquadramento + Ações da foto */}
                  {isPhoto && photoDataUrl && (
                    <div className="w-full space-y-2.5">
                      {(uploadingPhoto || photoSavedFeedback) && (
                        <p className="text-[11px] font-bold text-center flex items-center justify-center gap-1.5 text-accent">
                          {uploadingPhoto ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Salvando foto no registro...
                            </>
                          ) : (
                            <>
                              <Check className="w-3.5 h-3.5" /> Foto salva no registro privado!
                            </>
                          )}
                        </p>
                      )}

                      {/* Barra de Zoom + Dica de Arrastar */}
                      <div className="px-3 py-2 rounded-xl bg-surface border border-border/60 space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] font-bold text-text-secondary">
                          <span className="flex items-center gap-1">
                            <Move className="w-3 h-3 text-accent" /> Arraste a foto para enquadrar
                          </span>
                          {hasPhotoTransform && (
                            <button
                              type="button"
                              onClick={resetPhotoTransform}
                              className="flex items-center gap-1 text-accent hover:underline"
                            >
                              <RotateCcw className="w-3 h-3" /> Resetar
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <ZoomOut className="w-3.5 h-3.5 text-text-secondary shrink-0" />
                          <input
                            type="range"
                            min="1"
                            max="2.5"
                            step="0.05"
                            value={photoZoom}
                            onChange={(e) => setPhotoZoom(parseFloat(e.target.value))}
                            className="w-full accent-[rgb(var(--theme-accent-rgb))] h-1.5 bg-background rounded-lg cursor-pointer"
                          />
                          <ZoomIn className="w-3.5 h-3.5 text-text-secondary shrink-0" />
                        </div>
                      </div>

                      <div className="flex items-center gap-2 w-full">
                        <button
                          type="button"
                          onClick={() => setCameraActive(true)}
                          disabled={uploadingPhoto}
                          className="flex-1 py-2 px-3 rounded-xl bg-surface border border-border/60 text-xs font-bold text-text-secondary hover:text-text-primary flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> Nova Foto
                        </button>
                        <button
                          type="button"
                          onClick={() => galleryInputRef.current?.click()}
                          disabled={uploadingPhoto}
                          className="flex-1 py-2 px-3 rounded-xl bg-surface border border-border/60 text-xs font-bold text-text-secondary hover:text-text-primary flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                        >
                          <ImageIcon className="w-3.5 h-3.5" /> Galeria
                        </button>
                        <button
                          type="button"
                          onClick={handleDeletePhoto}
                          disabled={uploadingPhoto}
                          title="Remover foto salva"
                          className="p-2 rounded-xl bg-surface border border-border/60 text-text-secondary hover:text-red-500 hover:border-red-500/40 transition-colors disabled:opacity-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          ) : (
            <p className="text-sm text-text-secondary">Não foi possível carregar o resumo.</p>
          )}
        </div>

        {/* Ações */}
        <div className="p-4 border-t border-border/50 flex gap-3 shrink-0 bg-surface">
          <button
            type="button"
            onClick={handleDownload}
            disabled={loading || exporting || uploadingPhoto || !summary || (isPhoto && (!photoDataUrl || cameraActive))}
            className="flex-1 py-3 px-4 bg-background border border-border rounded-xl font-bold text-sm text-text-primary hover:bg-surface-hover active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Baixar
          </button>

          <button
            type="button"
            onClick={handleNativeShare}
            disabled={loading || exporting || uploadingPhoto || !summary || (isPhoto && (!photoDataUrl || cameraActive))}
            className="flex-1 py-3 px-4 bg-accent text-[#09090b] rounded-xl font-black text-sm hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-neon disabled:opacity-50"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Share2 className="w-4 h-4" />}
            Compartilhar
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="flex items-center justify-center p-1.5 sm:p-2 text-text-secondary/50 hover:text-accent hover:bg-accent/10 rounded-lg transition-all active:scale-95"
        title="Compartilhar / Registro do Dia"
      >
        <Share2 className="w-4 h-4" />
      </button>

      {/* Input da galeria fora do modal para não disparar o fechamento */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onClick={(e) => e.stopPropagation()}
        onChange={handlePhotoChange}
        className="hidden"
      />

      {showModal && mounted && createPortal(modalContent, document.body)}
    </>
  )
}