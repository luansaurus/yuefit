import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { extractText } from 'unpdf'

const VALID_TECHNIQUES = [
  'Padrão',
  'Até a falha',
  'Drop Set',
  'Rest-Pause',
  'Pirâmide',
  'Bi-set',
]

const MAX_FILE_SIZE_MB = 10

const SYSTEM_PROMPT = `Você é um especialista em musculação. Extraia a ficha de treino do conteúdo fornecido e retorne APENAS um objeto JSON válido (sem markdown, sem explicações) no idioma português seguindo exatamente esta estrutura:
{
  "routineName": "string (nome curto para o pacote de treinos; se não houver, crie um como 'Ficha Importada')",
  "workouts": [
    {
      "name": "string (ex: 'Treino A - Costas')",
      "targetDays": [1, 4],
      "exercises": [
        {
          "name": "string (nome limpo do exercício em português)",
          "sets": "string (apenas o número de séries, ex: '4'; padrão '3')",
          "reps": "string (ex: '10-12', '15'; padrão '10-12')",
          "technique": "string (DEVE ser exatamente uma destas: ${VALID_TECHNIQUES.join(', ')}; use 'Padrão' se não houver)",
          "notes": "string (observações extras, cadência, isometria ou descanso; '' se não houver)"
        }
      ]
    }
  ]
}
Regras importantes:
- COMPLETUDE (CRÍTICO): Extraia ABSOLUTAMENTE TODOS os treinos e TODOS os exercícios de todas as páginas, do início ao fim. Nunca resuma nem omita o último treino.
- ERRO DE DIGITAÇÃO NA LETRA DO TREINO: Se uma letra de treino se repetir DEPOIS de outros treinos (ex: A, B, C, D e depois aparecer "Treino B" novamente com exercícios de outro grupamento muscular), isso é um erro de digitação da ficha. NUNCA junte com o treino anterior; crie um novo treino separado com a próxima letra correta da sequência (ex: "Treino E").
- QUEBRA DE PÁGINA REAL: Só unifique exercícios se for claramente a continuação imediata do treino logo acima (mesma tabela cortada no meio da página ou escrito "continuação" / "parte 2").
- targetDays: array de inteiros dos dias da semana se estiver explícito (0=Domingo, 1=Segunda, 2=Terça, 3=Quarta, 4=Quinta, 5=Sexta, 6=Sábado). Se não houver dias definidos, retorne [].`

export async function POST(request: Request) {
  try {
    // 1. Garante que apenas usuários logados usem a API
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { getAll: () => cookieStore.getAll() } }
    )

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json(
        { error: 'Você precisa estar logado para importar uma ficha.' },
        { status: 401 }
      )
    }

    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json(
        { error: 'Chave da Groq (GROQ_API_KEY) não configurada no servidor.' },
        { status: 500 }
      )
    }

    const formData = await request.formData()
    let text = (formData.get('text') as string | null)?.trim() || ''
    const file = formData.get('file') as File | null

    if (!text && !file) {
      return NextResponse.json(
        { error: 'Envie um texto, imagem ou PDF da ficha.' },
        { status: 400 }
      )
    }

    if (file && file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      return NextResponse.json(
        { error: `O arquivo é muito grande. Envie uma imagem ou PDF de até ${MAX_FILE_SIZE_MB}MB.` },
        { status: 400 }
      )
    }

    let imageBase64Url: string | null = null

    if (file && file.size > 0) {
      const isPdf =
        file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')

      const arrayBuffer = await file.arrayBuffer()

      if (isPdf) {
        const { text: pdfPages } = await extractText(new Uint8Array(arrayBuffer), {
          mergePages: false,
        })

        const pdfText = Array.isArray(pdfPages)
          ? pdfPages.map((p, i) => `--- PÁGINA ${i + 1} ---\n${p}`).join('\n\n')
          : String(pdfPages || '')

        if (!pdfText || pdfText.trim().length < 15) {
          return NextResponse.json(
            {
              error:
                'Este PDF parece ser uma imagem escaneada (sem texto selecionável). Tire um print da ficha e envie como imagem.',
            },
            { status: 422 }
          )
        }

        text = text ? `${text}\n\n${pdfText}` : pdfText
      } else {
        const base64 = Buffer.from(arrayBuffer).toString('base64')
        imageBase64Url = `data:${file.type || 'image/jpeg'};base64,${base64}`
      }
    }

    const model = imageBase64Url ? 'qwen/qwen3.8-27b' : 'openai/gpt-oss-120b'

    const userContent: any = imageBase64Url
      ? [
          {
            type: 'text',
            text: text
              ? `Extraia a ficha de treino desta imagem considerando também estas observações:\n${text}`
              : 'Extraia toda a ficha de treino desta imagem no formato JSON solicitado.',
          },
          {
            type: 'image_url',
            image_url: { url: imageBase64Url },
          },
        ]
      : `Extraia a ficha de treino do texto abaixo no formato JSON solicitado:\n\n${text}`

    const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        max_tokens: 8192,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userContent },
        ],
      }),
      signal: AbortSignal.timeout(15000),
    })

    if (!groqResponse.ok) {
      const errData = await groqResponse.json().catch(() => ({}))
      const status = groqResponse.status

      if (status === 429) {
        return NextResponse.json(
          { error: 'Muitas fichas foram lidas em pouco tempo. Aguarde alguns segundos e tente novamente.' },
          { status: 429 }
        )
      }
      if (status === 503 || status === 502) {
        return NextResponse.json(
          { error: 'A IA está com alta demanda no momento. Tente novamente em instantes.' },
          { status: 503 }
        )
      }

      console.error('Erro Groq:', status, errData)
      return NextResponse.json(
        { error: 'Não foi possível ler a ficha agora. Verifique o arquivo ou tente novamente.' },
        { status: 500 }
      )
    }

    const groqData = await groqResponse.json()
    const rawContent = groqData.choices?.[0]?.message?.content || '{}'
    const parsed = JSON.parse(rawContent)

    const sanitizedWorkouts = (parsed.workouts || []).map((w: any, idx: number) => ({
      name: w.name || `Treino ${String.fromCharCode(65 + idx)}`,
      targetDays: Array.isArray(w.targetDays)
        ? w.targetDays.filter((d: any) => Number.isInteger(d) && d >= 0 && d <= 6)
        : [],
      exercises: (w.exercises || []).map((ex: any) => ({
        name: ex.name || '',
        sets: String(parseInt(ex.sets, 10) || 3),
        reps: String(ex.reps || '10-12'),
        technique: VALID_TECHNIQUES.includes(ex.technique) ? ex.technique : 'Padrão',
        notes: ex.notes || '',
      })),
    }))

    // Só unifica se o nome indicar explicitamente continuação/parte 2; se for nome duplicado por erro de digitação, renomeia sequencialmente
    const continuationRegex = /(\s*[-–(]?\s*(segunda|2a|2ª)?\s*parte\s*\d*|\s*[-–(]?\s*cont(inuacao|\.)?)\s*\)?/i
    const normalizeKey = (name: string) =>
      name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(continuationRegex, '')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim()

    const finalWorkouts: typeof sanitizedWorkouts = []
    const indexByKey = new Map<string, number>()

    for (const w of sanitizedWorkouts) {
      const isExplicitContinuation = continuationRegex.test(
        w.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      )
      const key = normalizeKey(w.name)
      const existingIdx = indexByKey.get(key)

      if (isExplicitContinuation && existingIdx !== undefined) {
        finalWorkouts[existingIdx].exercises.push(...w.exercises)
        finalWorkouts[existingIdx].targetDays = Array.from(
          new Set([...finalWorkouts[existingIdx].targetDays, ...w.targetDays])
        ).sort()
      } else {
        if (existingIdx !== undefined) {
          // Nome repetido por erro de digitação no PDF -> renomeia para a próxima letra
          w.name = `Treino ${String.fromCharCode(65 + finalWorkouts.length)}`
        }
        indexByKey.set(normalizeKey(w.name), finalWorkouts.length)
        finalWorkouts.push(w)
      }
    }

    if (finalWorkouts.length === 0) {
      return NextResponse.json(
        { error: 'Nenhum treino foi identificado nesse material. Tente enviar outro texto ou uma foto mais nítida.' },
        { status: 422 }
      )
    }

    return NextResponse.json({
      routineName: parsed.routineName || 'Ficha Importada',
      workouts: finalWorkouts,
    })
  } catch (err: any) {
    if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
      return NextResponse.json(
        { error: 'A leitura demorou mais do que o esperado. Tente novamente.' },
        { status: 504 }
      )
    }
    console.error('Erro ao interpretar ficha:', err)
    return NextResponse.json(
      { error: 'Não foi possível interpretar a ficha. Tente novamente em alguns instantes.' },
      { status: 500 }
    )
  }
}