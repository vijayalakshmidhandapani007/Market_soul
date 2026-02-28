'use client'

import { useMemo, useState, useEffect } from 'react'
import { useSimulation } from '@/lib/SimulationContext'
import { formatINR } from '@/lib/format'
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  Legend,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'

const sectorBenchmarks: Record<string, Record<string, number>> = {
  SaaS: { arrGrowth: 7, nrr: 8, burnMultiple: 6, ltvCac: 7, capitalEfficiency: 6, marketSignal: 7 },
  Fintech: { arrGrowth: 8, nrr: 7, burnMultiple: 5, ltvCac: 8, capitalEfficiency: 7, marketSignal: 8 },
  D2C: { arrGrowth: 6, nrr: 6, burnMultiple: 7, ltvCac: 6, capitalEfficiency: 5, marketSignal: 6 },
  Marketplace: { arrGrowth: 7, nrr: 7, burnMultiple: 6, ltvCac: 7, capitalEfficiency: 7, marketSignal: 8 },
}

export default function VCFundability() {
  const { state, dispatch } = useSimulation()
  const [marketSignal, setMarketSignal] = useState(5)

  const monthlyGrowth = state.mrr > 0 && state.p50Array.length >= 2
    ? ((state.p50Array[1] - state.p50Array[0]) / state.p50Array[0]) * 100
    : 0

  const scores = useMemo(() => {
    const arrGrowthScore = monthlyGrowth > 15 ? 10 : monthlyGrowth > 10 ? 8 : monthlyGrowth > 5 ? 6 : monthlyGrowth > 2 ? 4 : 2
    const nrrScore = state.nrr > 120 ? 10 : state.nrr > 110 ? 8 : state.nrr > 100 ? 6 : state.nrr > 90 ? 4 : 2
    const burnMultipleScore = state.burnMultiple < 1 ? 10 : state.burnMultiple < 1.5 ? 7 : state.burnMultiple < 2 ? 5 : state.burnMultiple < 3 ? 2 : 0
    const ltvCacScore = state.ltvCacRatio > 5 ? 10 : state.ltvCacRatio > 3 ? 7 : state.ltvCacRatio > 2 ? 5 : state.ltvCacRatio > 1 ? 3 : 1
    const capitalEfficiencyScore = Math.min(10, (state.mrr / Math.max(state.burnRate, 1)) * 10)
    const marketSignalScore = marketSignal

    const fundability = Math.round(
      ((arrGrowthScore + nrrScore + burnMultipleScore + ltvCacScore + capitalEfficiencyScore + marketSignalScore) / 6) * 10
    )

    return {
      arrGrowthScore,
      nrrScore,
      burnMultipleScore,
      ltvCacScore,
      capitalEfficiencyScore,
      marketSignalScore,
      fundability,
    }
  }, [state, monthlyGrowth, marketSignal])

  useEffect(() => {
    dispatch({ type: 'SET_FIELD', payload: { fundabilityScore: scores.fundability } })
  }, [scores.fundability, dispatch])

  const sector = state.selectedSector || 'Fintech'
  const bench = sectorBenchmarks[sector] || sectorBenchmarks.Fintech

  const radarData = [
    { subject: 'ARR Growth', user: scores.arrGrowthScore, benchmark: bench.arrGrowth },
    { subject: 'NRR', user: scores.nrrScore, benchmark: bench.nrr },
    { subject: 'Burn Multiple', user: scores.burnMultipleScore, benchmark: bench.burnMultiple },
    { subject: 'LTV:CAC', user: scores.ltvCacScore, benchmark: bench.ltvCac },
    { subject: 'Capital Efficiency', user: scores.capitalEfficiencyScore, benchmark: bench.capitalEfficiency },
    { subject: 'Market Signal', user: scores.marketSignalScore, benchmark: bench.marketSignal },
  ]

  const fundColor = scores.fundability >= 70 ? '#10b981' : scores.fundability >= 40 ? '#f59e0b' : '#ef4444'
  const fundLabel = scores.fundability >= 70 ? 'FUNDABLE' : scores.fundability >= 40 ? 'BORDERLINE' : 'NOT FUNDABLE'
  const stageLabel =
    scores.fundability >= 80 ? 'Series A Ready' :
    scores.fundability >= 60 ? 'Seed / Pre-Series A' :
    scores.fundability >= 40 ? 'Angel / Pre-Seed' : 'Not Ready'

  const verdictLines = useMemo(() => {
    const lines: string[] = []
    if (scores.ltvCacScore >= 7) lines.push('Strong unit economics signal. LTV:CAC ratio is above benchmark threshold.')
    else lines.push('LTV:CAC ratio needs improvement before institutional fundraise.')
    if (scores.burnMultipleScore >= 5) lines.push('Burn multiple is efficient — capital deployment is well-managed.')
    else lines.push('Burn multiple is high. Investors will ask for a path to efficiency.')
    if (scores.nrrScore >= 6) lines.push('Net Revenue Retention is healthy — existing customers are expanding.')
    else lines.push('NRR below 100% means you are leaking revenue. Fix retention before raising.')
    if (state.survivalProbability >= 70) lines.push(`Survival probability of ${state.survivalProbability.toFixed(0)}% demonstrates resilience under Monte Carlo stress testing.`)
    else lines.push('Survival probability is low. Strengthen your fundamentals before approaching investors.')
    return lines
  }, [scores, state.survivalProbability])

  return (
    <div style={{ padding: '40px 32px', maxWidth: 960 }}>
      <h1 style={{ fontFamily: 'Syne, sans-serif', fontSize: 32, fontWeight: 800, color: '#e8e8f0', letterSpacing: '-0.04em', lineHeight: 1.1, maxWidth: '100%', overflowWrap: 'break-word' }}>
        VC Fundability Assessment
      </h1>
      <p style={{ fontFamily: 'Instrument Sans, sans-serif', fontSize: 18, color: '#7a7a90', fontWeight: 300, marginTop: 8, marginBottom: 32 }}>
        See your startup through an investor{"'"}s eyes before you walk into the room.
      </p>

      {/* Sector Selector */}
      <div style={{ marginBottom: 24 }}>
        <label style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, letterSpacing: 3, textTransform: 'uppercase', color: '#6b6b80', display: 'block', marginBottom: 8 }}>
          Sector
        </label>
        <select
          value={sector}
          onChange={e => dispatch({ type: 'SET_FIELD', payload: { selectedSector: e.target.value } })}
          style={{ background: '#111114', border: '1px solid #1e1e24', color: '#e8e8f0', padding: '10px 16px', fontFamily: 'JetBrains Mono, monospace', fontSize: 12, borderRadius: 4 }}
        >
          <option>SaaS</option>
          <option>Fintech</option>
          <option>D2C</option>
          <option>Marketplace</option>
        </select>
      </div>

      {/* Market Signal Slider */}
      <div style={{ marginBottom: 32 }}>
        <label style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, letterSpacing: 3, textTransform: 'uppercase', color: '#6b6b80', display: 'block', marginBottom: 8 }}>
          Perceived Market Size & Timing: <span style={{ color: '#06b6d4' }}>{marketSignal}</span>
        </label>
        <input
          type="range" min={1} max={10} value={marketSignal}
          onChange={e => setMarketSignal(Number(e.target.value))}
          style={{ width: '100%', accentColor: '#06b6d4' }}
        />
      </div>

      {/* Radar Chart */}
      <div style={{ background: '#16161a', border: '1px solid #1e1e24', borderRadius: 4, padding: 24, marginBottom: 24 }}>
        <ResponsiveContainer width="100%" height={360}>
          <RadarChart data={radarData}>
            <PolarGrid stroke="#1e1e24" />
            <PolarAngleAxis dataKey="subject" tick={{ fill: '#6b6b80', fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }} />
            <Radar name="Your Profile" dataKey="user" fill="#06b6d4" fillOpacity={0.25} stroke="#06b6d4" strokeWidth={2} />
            <Radar name={`${sector} Benchmark`} dataKey="benchmark" fill="#f59e0b" fillOpacity={0.15} stroke="#f59e0b" strokeWidth={1} strokeDasharray="5 5" />
            <Legend wrapperStyle={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }} />
            <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid #06b6d4', fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }} />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      {/* Fundability Score */}
      <div style={{ background: '#111114', border: `1px solid ${fundColor}`, borderRadius: 4, padding: 32, textAlign: 'center', marginBottom: 24 }}>
        <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, letterSpacing: 3, textTransform: 'uppercase', color: '#6b6b80', marginBottom: 8 }}>
          Fundability Score
        </div>
        <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 72, fontWeight: 800, color: fundColor }}>
          {scores.fundability}
        </div>
        <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12, color: fundColor, textTransform: 'uppercase', letterSpacing: 3, marginTop: 4 }}>
          {fundLabel}
        </div>
        <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, color: '#6b6b80', marginTop: 8 }}>
          Estimated Stage: {stageLabel}
        </div>
      </div>

      {/* Score Breakdown */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'ARR Growth', score: scores.arrGrowthScore, bench: bench.arrGrowth },
          { label: 'NRR', score: scores.nrrScore, bench: bench.nrr },
          { label: 'Burn Multiple', score: scores.burnMultipleScore, bench: bench.burnMultiple },
          { label: 'LTV:CAC', score: scores.ltvCacScore, bench: bench.ltvCac },
          { label: 'Capital Efficiency', score: scores.capitalEfficiencyScore, bench: bench.capitalEfficiency },
          { label: 'Market Signal', score: scores.marketSignalScore, bench: bench.marketSignal },
        ].map(item => {
          const c = item.score >= item.bench ? '#10b981' : item.score >= item.bench * 0.7 ? '#f59e0b' : '#ef4444'
          return (
            <div key={item.label} style={{ background: '#16161a', border: '1px solid #1e1e24', borderRadius: 4, padding: 16 }}>
              <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 9, textTransform: 'uppercase', color: '#6b6b80', letterSpacing: 2, marginBottom: 8 }}>{item.label}</div>
              <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 24, fontWeight: 800, color: c }}>{item.score.toFixed(1)}</div>
              <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 9, color: '#3a3a4a', marginTop: 4 }}>Benchmark: {item.bench}</div>
              <div style={{ marginTop: 8, height: 4, background: '#1e1e24', borderRadius: 2 }}>
                <div style={{ height: 4, borderRadius: 2, background: c, width: `${(item.score / 10) * 100}%`, transition: 'width 0.5s' }} />
              </div>
            </div>
          )
        })}
      </div>

      {/* Investor Verdict */}
      <div style={{ background: '#111114', border: '1px solid #2a2a35', borderRadius: 4, padding: 24 }}>
        <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, textTransform: 'uppercase', color: '#06b6d4', letterSpacing: 3, marginBottom: 16 }}>
          Investor Verdict
        </div>
        {verdictLines.map((line, i) => (
          <p key={i} style={{ fontFamily: 'Instrument Sans, sans-serif', fontSize: 14, color: '#6b6b80', lineHeight: 1.8 }}>
            {line}
          </p>
        ))}
        <div style={{ marginTop: 16, fontFamily: 'JetBrains Mono, monospace', fontSize: 10, color: '#3a3a4a' }}>
          Computed against {sector} sector benchmarks. ARR: {formatINR(state.mrr * 12)}
        </div>
      </div>
    </div>
  )
}
