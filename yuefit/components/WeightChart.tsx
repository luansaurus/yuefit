'use client'

import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'

type Measurement = {
  date: string
  weight: number
}

export default function WeightChart({ data }: { data: Measurement[] }) {
  // Se não tiver dados
  if (!data || data.length === 0) {
    return (
      <div className="h-full w-full flex items-center justify-center text-text-secondary text-sm">
        Nenhum dado registrado ainda.
      </div>
    )
  }

  // Se tiver apenas 1 dado (não forma linha)
  if (data.length === 1) {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center text-text-secondary text-sm">
        <span className="text-2xl font-bold text-accent mb-1">{data[0].weight} kg</span>
        <span>Apenas uma medida registrada.</span>
        <span className="text-xs mt-1 opacity-70">Adicione mais uma para gerar a linha de evolução.</span>
      </div>
    )
  }

  // Se tiver 2 ou mais, renderiza o gráfico normalmente
  return (
    <div className="h-full w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
          <XAxis 
            dataKey="date" 
            stroke="var(--color-text-secondary)" 
            fontSize={12} 
            tickLine={false} 
            axisLine={false} 
          />
          <YAxis 
            stroke="var(--color-text-secondary)" 
            fontSize={12} 
            tickLine={false} 
            axisLine={false} 
            domain={['dataMin - 2', 'dataMax + 2']} 
          />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: 'var(--color-surface)', 
              borderColor: 'var(--color-border)',
              borderRadius: '8px',
              color: 'var(--color-text-primary)'
            }}
            itemStyle={{ color: 'var(--color-accent)' }}
          />
          <Line 
            type="monotone" 
            dataKey="weight" 
            name="Peso (kg)"
            stroke="var(--theme-accent, #a3e635)" 
            strokeWidth={3}
            dot={{ fill: 'var(--color-background)', stroke: 'var(--theme-accent, #a3e635)', strokeWidth: 2, r: 4 }}
            activeDot={{ r: 6, fill: 'var(--theme-accent, #a3e635)' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}