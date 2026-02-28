'use client'

import { useState, useMemo, useCallback } from 'react'
import { useSimulation } from '@/lib/SimulationContext'
import { runMonteCarlo } from '@/lib/monteCarlo'
import { formatCurrency, formatCurrencyRupee } from '@/lib/format'
import { simulateEmotionalResponse } from '@/lib/EmotionalEngine'
import { generatePersonas } from '@/lib/PersonaGenerator'
import {
  ComposedChart, Area, Line, XAxis, YAxis, Tooltip, Legend,
  ResponsiveContainer, ReferenceLine,
} from 'recharts'

const decisionOptions = ['Select Decision', 'Raise Price 20%', 'Hire 3 Salespeople', 'Cut Marketing 50%', 'Launch Feature', 'Raise Funding']

export default function RevenueSimulation() {
  const { state, dispatch, agentsRef, marketLearnerRef } = useSimulation()
  const [growthVar, setGrowthVar] = useState(20)
  const [churnVar, setChurnVar] = useState(10)
  const [expRate, setExpRate] = useState(5)
  const [decisionMonth, setDecisionMonth] = useState(6)
  const [decisionType, setDecisionType] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [hasRun, setHasRun] = useState(false)
  const [savedScenario, setSavedScenario] = useState<{ label: string; p10: number[]; p50: number[]; p90: number[]; survival: number } | null>(null)
  const [adCopy, setAdCopy] = useState('')
  const [agentFeed, setAgentFeed] = useState<{ agentId: string; status: string; priceSensitivity: number; loyaltyScore: number }[]>([])

  const runSim = useCallback(() => {
    if (state.mrr === 0) return
    setLoading(true)
    setTimeout(() => {
      const result = runMonteCarlo(
        8, state.churnPercent || 4, expRate, state.mrr,
        agentsRef.current, {}, decisionMonth, decisionType === 'Select Decision' ? null : decisionType,
      )
      dispatch({ type: 'SET_SIMULATION_RESULTS', payload: { ...result } })

      // Agent feed
      const feed = agentsRef.current.slice(0, 12).map((a) => ({
        agentId: a.id,
        status: Math.random() < a.loyaltyScore ? 'converted' : 'churned',
        priceSensitivity: a.priceSensitivity,
        loyaltyScore: a.loyaltyScore,
      }))
      setAgentFeed(feed)

      // Market learner
      marketLearnerRef.current.recordCampaignResult({
        growthRate: 8, churnRate: state.churnPercent, cacSpend: state.cac, conversions: Math.round(result.survivalProbability * 5), month: decisionMonth,
      })
      marketLearnerRef.current.optimizeWeights()
      const bestAction = marketLearnerRef.current.predictNextBestAction({
        ltvCac: state.ltvCacRatio, nrr: state.nrr, burnMultiple: state.burnMultiple, survivalProbability: result.survivalProbability,
      })
      dispatch({
        type: 'SET_MARKET_INTELLIGENCE',
        payload: {
          bestAction, confidence: bestAction.confidence,
          learnedInsight: marketLearnerRef.current.getLearnedInsight(),
          weights: { ...marketLearnerRef.current.weights },
          historyLength: marketLearnerRef.current.campaignHistory.length,
        },
      })

      // Personas
      const personas = generatePersonas(agentsRef.current)
      dispatch({ type: 'SET_PERSONAS', payload: personas })

      setHasRun(true)
      setLoading(false)
    }, 300)
  }, [state.mrr, state.churnPercent, state.cac, state.ltvCacRatio, state.nrr, state.burnMultiple, expRate, decisionMonth, decisionType, agentsRef, marketLearnerRef, dispatch])

  const chartData = useMemo(() => {
    return state.p50Array.map((_, i) => ({
      month: `Month ${i + 1}`,
      p10: state.p10Array[i] || 0,
      p50: state.p50Array[i] || 0,
      p90: state.p90Array[i] || 0,
      ...(savedScenario ? { sp50: savedScenario.p50[i] || 0 } : {}),
    }))
  }, [state.p10Array, state.p50Array, state.p90Array, savedScenario])

  const coneWidth = useMemo(() => {
    if (state.p90Array.length === 0) return { value: 0, percent: 0 }
    const w = (state.p90Array[11] || 0) - (state.p10Array[11] || 0)
    const p = state.p50Array[11] ? (w / state.p50Array[11]) * 100 : 0
    return { value: w, percent: p }
  }, [state.p10Array, state.p50Array, state.p90Array])

  const breakEvenMonth = useMemo(() => {
    if (state.p50Array.length === 0 || state.mrr === 0) return -1
    return state.p50Array.findIndex((v) => v > state.mrr)
  }, [state.p50Array, state.mrr])

  const handleEmotionalSim = useCallback(() => {
    if (!adCopy.trim() || agentsRef.current.length === 0) return
    const result = simulateEmotionalResponse(adCopy, agentsRef.current)
    dispatch({ type: 'SET_EMOTIONAL_PROFILE', payload: result })
  }, [adCopy, agentsRef, dispatch])

  const emotionColors: Record<string, string> = { trust: '#10b981', excitement: '#06b6d4', fear: '#ef4444', desire: '#f59e0b', resistance: '#8b5cf6' }

  return (
    <div style={{ padding: 32, maxWidth: 1200 }}>
      <h2 className="module-heading">Revenue Probability Engine</h2>
      <p className="module-subheading">Not one forecast. 500 simultaneous futures computed from behavioral agent decisions.</p>

      {/* Sliders */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'Growth Variance', value: growthVar, set: setGrowthVar, min: 0, max: 50 },
          { label: 'Churn Variance', value: churnVar, set: setChurnVar, min: 0, max: 20 },
          { label: 'Expansion Rate', value: expRate, set: setExpRate, min: 0, max: 30 },
          { label: 'Decision Month', value: decisionMonth, set: setDecisionMonth, min: 1, max: 12 },
        ].map((s) => (
          <div key={s.label}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <label className="metric-label">{s.label}</label>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: '#06b6d4' }}>{s.value}</span>
            </div>
            <input
              type="range" min={s.min} max={s.max} value={s.value}
              onChange={(e) => s.set(Number(e.target.value))}
              style={{ width: '100%', accentColor: '#06b6d4' }}
            />
          </div>
        ))}
      </div>

      {/* Decision dropdown */}
      <select
        value={decisionType || 'Select Decision'}
        onChange={(e) => setDecisionType(e.target.value === 'Select Decision' ? null : e.target.value)}
        style={{ background: '#111114', border: '1px solid #1e1e24', color: '#e8e8f0', padding: '10px 16px', fontFamily: 'var(--font-mono)', fontSize: 12, borderRadius: 4, width: '100%', marginBottom: 16 }}
      >
        {decisionOptions.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>

      {/* Run button */}
      <button
        onClick={runSim} disabled={loading || state.mrr === 0}
        style={{ width: '100%', padding: 14, background: '#06b6d4', color: '#000', fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 14, border: 'none', borderRadius: 4, marginBottom: 8 }}
      >
        {loading ? 'Simulating 500 market futures...' : 'Run 500 Simulations'}
      </button>

      {/* Save scenario */}
      <button
        onClick={() => setSavedScenario({ label: 'Scenario A', p10: [...state.p10Array], p50: [...state.p50Array], p90: [...state.p90Array], survival: state.survivalProbability })}
        disabled={!hasRun}
        style={{ width: '100%', padding: 10, background: 'transparent', border: '1px solid #2a2a35', color: '#6b6b80', fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', borderRadius: 4, marginBottom: 16 }}
      >
        Save This Scenario
      </button>

      {/* Cone width */}
      {hasRun && (
        <div style={{ background: '#16161a', border: '1px solid #1e1e24', padding: 16, borderRadius: 4, marginBottom: 16 }}>
          <span className="metric-label">FORECAST UNCERTAINTY</span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginTop: 8 }}>
            <span style={{
              fontFamily: 'var(--font-heading)', fontSize: 24, fontWeight: 800,
              color: coneWidth.percent > 150 ? '#ef4444' : coneWidth.percent > 80 ? '#f59e0b' : '#10b981',
            }}>
              {coneWidth.percent.toFixed(0)}%
            </span>
            <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: '#6b6b80' }}>
              {coneWidth.percent > 150 ? 'High uncertainty. Small changes produce dramatically different outcomes.' : coneWidth.percent > 80 ? 'Moderate uncertainty. Monitor churn variance closely.' : 'Low uncertainty. Business is predictable. Investors prefer narrow cones.'}
            </span>
          </div>
        </div>
      )}

      {/* Chart */}
      {hasRun && (
        <div style={{ background: '#16161a', border: '1px solid #1e1e24', padding: 24, borderRadius: 4, marginBottom: 24 }}>
          <ResponsiveContainer width="100%" height={360}>
            <ComposedChart data={chartData}>
              <defs>
                <linearGradient id="coneAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.1} />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <XAxis dataKey="month" stroke="#3a3a4a" tick={{ fill: '#3a3a4a', fontFamily: 'var(--font-mono)', fontSize: 10 }} />
              <YAxis stroke="#3a3a4a" tick={{ fill: '#3a3a4a', fontFamily: 'var(--font-mono)', fontSize: 10 }} tickFormatter={(v: number) => formatCurrency(v)} />
              <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid #06b6d4', fontFamily: 'var(--font-mono)', fontSize: 11 }} labelStyle={{ color: '#e8e8f0' }} />
              <Legend />
              <Area dataKey="p90" fill="url(#coneAreaGrad)" stroke="none" name="Best Case Band" />
              <Area dataKey="p10" fill="#09090b" stroke="none" name="Worst Case Band" />
              <Line dataKey="p50" stroke="#06b6d4" strokeWidth={2} dot={false} name="Expected" />
              <Line dataKey="p10" stroke="#ef4444" strokeWidth={1} strokeDasharray="4 4" dot={false} name="Worst Case" />
              <Line dataKey="p90" stroke="#10b981" strokeWidth={1} strokeDasharray="4 4" dot={false} name="Best Case" />
              {savedScenario && <Line dataKey="sp50" stroke="#6b6b80" strokeWidth={1} strokeDasharray="8 4" dot={false} name="Saved Scenario" />}
              {breakEvenMonth >= 0 && (
                <ReferenceLine x={`Month ${breakEvenMonth + 1}`} stroke="#10b981" strokeDasharray="3 3" label={{ value: 'Break-Even', fill: '#10b981', fontFamily: 'var(--font-mono)', fontSize: 9, position: 'top' }} />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}

      {breakEvenMonth < 0 && hasRun && (
        <div style={{ padding: 12, border: '1px solid #ef4444', borderRadius: 4, marginBottom: 16 }}>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: '#ef4444' }}>
            Break-even not reached within 12-month simulation window. Current growth trajectory insufficient to cover initial burn.
          </p>
        </div>
      )}

      {/* Stat cards */}
      {hasRun && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 12, marginBottom: 24 }}>
          <div style={{ background: '#111114', border: '1px solid #1e1e24', padding: 16, borderRadius: 4 }}>
            <div className="metric-label" style={{ marginBottom: 8 }}>P50 Month 12</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 800, color: '#06b6d4' }}>{formatCurrencyRupee(state.p50Array[11] || 0)}</div>
          </div>
          <div style={{ background: '#111114', border: '1px solid #1e1e24', padding: 16, borderRadius: 4 }}>
            <div className="metric-label" style={{ marginBottom: 8 }}>Survival Probability</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 800, color: state.survivalProbability > 70 ? '#10b981' : state.survivalProbability > 40 ? '#f59e0b' : '#ef4444' }}>{state.survivalProbability.toFixed(1)}%</div>
          </div>
          <div style={{ background: '#111114', border: '1px solid #1e1e24', padding: 16, borderRadius: 4 }}>
            <div className="metric-label" style={{ marginBottom: 8 }}>P10 Worst Case</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 800, color: '#ef4444' }}>{formatCurrencyRupee(state.p10Array[11] || 0)}</div>
          </div>
          <div style={{ background: '#111114', border: '1px solid #1e1e24', padding: 16, borderRadius: 4 }}>
            <div className="metric-label" style={{ marginBottom: 8 }}>P90 Best Case</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 800, color: '#10b981' }}>{formatCurrencyRupee(state.p90Array[11] || 0)}</div>
          </div>
        </div>
      )}

      {/* Saved scenario comparison */}
      {savedScenario && hasRun && (
        <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'center' }}>
          {[
            { label: 'P50 M12', current: state.p50Array[11], saved: savedScenario.p50[11] },
            { label: 'Survival', current: state.survivalProbability, saved: savedScenario.survival },
          ].map((c) => {
            const delta = (c.current || 0) - (c.saved || 0)
            return (
              <div key={c.label} style={{ background: '#16161a', border: '1px solid #1e1e24', padding: '8px 16px', borderRadius: 4 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#6b6b80' }}>{c.label}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: delta >= 0 ? '#10b981' : '#ef4444', marginLeft: 8 }}>
                  {delta >= 0 ? '+' : ''}{c.label === 'Survival' ? delta.toFixed(1) + '%' : formatCurrency(delta)}
                </span>
              </div>
            )
          })}
          <button
            onClick={() => setSavedScenario(null)}
            style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#ef4444', border: '1px solid #ef4444', background: 'transparent', padding: '6px 16px', borderRadius: 4, cursor: 'pointer' }}
          >
            Clear Saved
          </button>
        </div>
      )}

      {/* Agent Intelligence Panel */}
      {hasRun && (
        <div style={{ background: '#111114', border: '1px solid #1e1e24', padding: 24, borderRadius: 4, marginTop: 24 }}>
          <div className="section-heading" style={{ color: '#06b6d4' }}>AGENT INTELLIGENCE PANEL</div>
          <div style={{ height: 120, overflowY: 'auto' }}>
            {agentFeed.map((a, i) => (
              <div key={i} className="animate-slideIn" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, animationDelay: `${i * 50}ms` }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: a.status === 'converted' ? '#10b981' : '#ef4444', flexShrink: 0 }} />
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: '#3a3a4a' }}>{a.agentId}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: a.status === 'converted' ? '#10b981' : '#ef4444' }}>{a.status}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, background: '#16161a', border: '1px solid #2a2a35', padding: '2px 6px', borderRadius: 2, color: '#6b6b80' }}>priceSens {a.priceSensitivity.toFixed(2)}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, background: '#16161a', border: '1px solid #2a2a35', padding: '2px 6px', borderRadius: 2, color: '#6b6b80' }}>loyal {a.loyaltyScore.toFixed(2)}</span>
              </div>
            ))}
          </div>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: '#3a3a4a', fontStyle: 'italic', marginTop: 8 }}>
            {'Market behavior emerges from 500 simulated decision-makers — not historical averages.'}
          </p>
        </div>
      )}

      {/* Emotional Simulation Engine */}
      <div style={{ background: '#111114', border: '1px solid #1e1e24', padding: 24, borderRadius: 4, marginTop: 24 }}>
        <div className="section-heading" style={{ color: '#06b6d4' }}>EMOTIONAL SIMULATION ENGINE</div>
        <textarea
          placeholder="Enter your campaign message to simulate emotional response..."
          value={adCopy}
          onChange={(e) => setAdCopy(e.target.value)}
          style={{ background: '#111114', border: '1px solid #1e1e24', color: '#e8e8f0', padding: 12, width: '100%', height: 80, fontFamily: 'var(--font-mono)', fontSize: 13, borderRadius: 4, resize: 'none' }}
        />
        <button
          onClick={handleEmotionalSim}
          disabled={!adCopy.trim()}
          style={{ width: '100%', padding: 14, background: '#06b6d4', color: '#000', fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 14, border: 'none', borderRadius: 4, marginTop: 12 }}
        >
          Simulate Emotional Response
        </button>

        {state.emotionalProfile && (
          <div className="animate-fadeIn" style={{ marginTop: 16 }}>
            {(['trust', 'excitement', 'fear', 'desire', 'resistance'] as const).map((em) => (
              <div key={em} style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, textTransform: 'uppercase', color: '#6b6b80' }}>{em}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#06b6d4' }}>{(state.emotionalProfile[em] * 100).toFixed(0)}%</span>
                </div>
                <div style={{ width: '100%', height: 6, background: '#1e1e24', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ width: `${state.emotionalProfile[em] * 100}%`, height: '100%', background: emotionColors[em], borderRadius: 3, transition: 'width 0.5s' }} />
                </div>
              </div>
            ))}
            <div style={{ display: 'flex', gap: 12, marginTop: 12, flexWrap: 'wrap' }}>
              <span style={{
                fontFamily: 'var(--font-mono)', fontSize: 11, textTransform: 'uppercase',
                background: `${emotionColors[state.emotionalProfile.dominantEmotion]}15`,
                border: `1px solid ${emotionColors[state.emotionalProfile.dominantEmotion]}`,
                padding: '4px 12px', borderRadius: 4,
                color: emotionColors[state.emotionalProfile.dominantEmotion],
              }}>
                DOMINANT: {state.emotionalProfile.dominantEmotion}
              </span>
            </div>
            <div style={{
              marginTop: 12, padding: 12, borderRadius: 4,
              background: state.emotionalProfile.emotionalConversionLift >= 0 ? 'rgba(16,185,129,0.06)' : 'rgba(239,68,68,0.06)',
              border: `1px solid ${state.emotionalProfile.emotionalConversionLift >= 0 ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'}`,
            }}>
              <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: state.emotionalProfile.emotionalConversionLift >= 0 ? '#10b981' : '#ef4444' }}>
                {state.emotionalProfile.emotionalConversionLift >= 0
                  ? `POSITIVE LIFT: +${(state.emotionalProfile.emotionalConversionLift * 100).toFixed(0)}% — This emotional profile increases conversion probability.`
                  : `NEGATIVE DRAG: ${(state.emotionalProfile.emotionalConversionLift * 100).toFixed(0)}% — Resistance and fear dominate. Revise messaging before deploying.`}
              </p>
            </div>
            <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: '#3a3a4a', fontStyle: 'italic', marginTop: 8 }}>
              {'Computed from 500 behavioral agents — not sentiment averages.'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
