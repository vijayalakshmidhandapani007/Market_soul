'use client'

import { useMemo } from 'react'
import { useSimulation } from '@/lib/SimulationContext'
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

export default function PersonaMap() {
  const { state, agentsRef } = useSimulation()
  const personas = state.personas

  const scatterData = useMemo(() => {
    if (!agentsRef.current || agentsRef.current.length === 0) return { a: [], b: [], c: [], d: [] }
    const agents = agentsRef.current
    const result: Record<string, { x: number; y: number; id: string }[]> = { a: [], b: [], c: [], d: [] }

    for (const agent of agents) {
      let seg = 'd'
      if (agent.priceSensitivity > 0.7 && agent.loyaltyScore < 0.4) seg = 'a'
      else if (agent.loyaltyScore > 0.65 && agent.herdInfluence > 0.5) seg = 'b'
      else if (agent.riskTolerance > 0.65 && agent.incomeLevel > 200000) seg = 'c'
      result[seg].push({ x: agent.priceSensitivity, y: agent.loyaltyScore, id: agent.id })
    }
    return result
  }, [agentsRef])

  const insights = useMemo(() => {
    if (personas.length === 0) return []
    const largest = [...personas].sort((a, b) => b.count - a.count)[0]
    const highestChurn = [...personas].sort((a, b) => {
      const order = { 'VERY LOW': 0, LOW: 1, MEDIUM: 2, HIGH: 3 }
      return (order[b.churnRisk as keyof typeof order] ?? 0) - (order[a.churnRisk as keyof typeof order] ?? 0)
    })[0]
    const highestLTV = [...personas].sort((a, b) => b.ltvMultiplier - a.ltvMultiplier)[0]
    return [
      `Your largest segment is ${largest.name} at ${largest.percentage.toFixed(0)}%. Price your product for value-seekers, not discount-hunters.`,
      `The ${highestChurn.name} segment (${highestChurn.percentage.toFixed(0)}% of market) represents your highest churn risk. Prioritize loyalty programs and annual contracts to reduce exposure.`,
      `The ${highestLTV.name} segment delivers ${highestLTV.ltvMultiplier}x estimated LTV. Increase acquisition spend targeting this profile first.`,
    ]
  }, [personas])

  return (
    <div style={{ padding: '40px 32px', maxWidth: 960 }}>
      <h1 style={{ fontFamily: 'Syne, sans-serif', fontSize: 48, fontWeight: 800, color: '#e8e8f0', letterSpacing: '-0.04em', lineHeight: 1.1 }}>
        Behavioural Persona Map
      </h1>
      <p style={{ fontFamily: 'Instrument Sans, sans-serif', fontSize: 18, color: '#7a7a90', fontWeight: 300, marginTop: 8, marginBottom: 32 }}>
        Your 500 simulated agents clustered into behavioral archetypes. Know your market before you enter it.
      </p>

      {personas.length === 0 ? (
        <div style={{ background: '#111114', border: '1px solid #1e1e24', borderRadius: 4, padding: 24, textAlign: 'center' }}>
          <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12, color: '#6b6b80' }}>
            Run a simulation first to generate your persona map.
          </div>
        </div>
      ) : (
        <>
          {/* Persona Cards 2x2 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16, marginBottom: 24 }}>
            {personas.map(p => (
              <div key={p.name} style={{ background: '#111114', border: '1px solid #1e1e24', borderRadius: 4, padding: 24 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  <span style={{ fontFamily: 'Syne, sans-serif', fontSize: 18, fontWeight: 800, color: '#e8e8f0' }}>{p.name}</span>
                  <span style={{
                    fontFamily: 'JetBrains Mono, monospace', fontSize: 9, textTransform: 'uppercase',
                    padding: '3px 10px', borderRadius: 4,
                    background: `${p.color}15`, border: `1px solid ${p.color}`, color: p.color,
                  }}>
                    {p.churnRisk}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 16 }}>
                  <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 24, fontWeight: 800, color: p.color }}>{p.count}</span>
                  <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12, color: '#6b6b80' }}>{p.percentage.toFixed(1)}%</span>
                </div>

                {/* Trait bars */}
                {[
                  { label: 'Price Sensitivity', value: p.avgPriceSensitivity },
                  { label: 'Loyalty Score', value: p.avgLoyaltyScore },
                  { label: 'Risk Tolerance', value: p.avgRiskTolerance },
                  { label: 'Income Level', value: p.avgIncomeLevel / 500000 },
                ].map(trait => (
                  <div key={trait.label} style={{ marginBottom: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 9, textTransform: 'uppercase', color: '#6b6b80' }}>{trait.label}</span>
                      <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 9, color: '#6b6b80' }}>{trait.value.toFixed(2)}</span>
                    </div>
                    <div style={{ height: 6, background: '#1e1e24', borderRadius: 3, marginTop: 4 }}>
                      <div style={{ height: 6, borderRadius: 3, background: p.color, width: `${Math.min(trait.value * 100, 100)}%`, transition: 'width 0.5s' }} />
                    </div>
                  </div>
                ))}

                <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 14, color: '#e8e8f0', marginTop: 12 }}>
                  {p.ltvMultiplier}x estimated LTV
                </div>
                <p style={{ fontFamily: 'Instrument Sans, sans-serif', fontSize: 13, color: '#6b6b80', lineHeight: 1.6, marginTop: 8 }}>
                  {p.behavior}
                </p>
              </div>
            ))}
          </div>

          {/* Scatter Chart */}
          <div style={{ background: '#16161a', border: '1px solid #1e1e24', borderRadius: 4, padding: 24, marginBottom: 24 }}>
            <ResponsiveContainer width="100%" height={280}>
              <ScatterChart>
                <CartesianGrid stroke="#1e1e24" />
                <XAxis type="number" dataKey="x" domain={[0, 1]} name="Price Sensitivity"
                  tick={{ fill: '#6b6b80', fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }}
                  label={{ value: 'Price Sensitivity', position: 'insideBottom', offset: -5, fill: '#6b6b80', fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }}
                />
                <YAxis type="number" dataKey="y" domain={[0, 1]} name="Loyalty Score"
                  tick={{ fill: '#6b6b80', fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }}
                  label={{ value: 'Loyalty Score', angle: -90, position: 'insideLeft', fill: '#6b6b80', fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }}
                />
                <Tooltip
                  contentStyle={{ background: '#111114', border: '1px solid #06b6d4', fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }}
                  formatter={(value: number) => value.toFixed(2)}
                />
                <Legend wrapperStyle={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }} />
                <Scatter name="Deal Hunter" data={scatterData.a} fill="#ef4444" />
                <Scatter name="Brand Loyalist" data={scatterData.b} fill="#10b981" />
                <Scatter name="Early Adopter" data={scatterData.c} fill="#06b6d4" />
                <Scatter name="Pragmatist" data={scatterData.d} fill="#f59e0b" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>

          {/* Market Intelligence */}
          <div style={{ background: '#16161a', border: '1px solid #2a2a35', borderRadius: 4, padding: 20 }}>
            <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, textTransform: 'uppercase', letterSpacing: 3, color: '#06b6d4', marginBottom: 16 }}>
              Market Intelligence
            </div>
            {insights.map((line, i) => (
              <p key={i} style={{ fontFamily: 'Instrument Sans, sans-serif', fontSize: 14, color: '#6b6b80', lineHeight: 1.8 }}>
                {line}
              </p>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
