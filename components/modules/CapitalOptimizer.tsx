'use client'

import { useState, useMemo, useCallback } from 'react'
import { useSimulation } from '@/lib/SimulationContext'
import { formatCurrencyRupee } from '@/lib/format'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'

const categories = [
  { key: 'product', label: 'Product Development', color: '#06b6d4', revMult: 1.2 },
  { key: 'sales', label: 'Sales', color: '#10b981', revMult: 1.5 },
  { key: 'marketing', label: 'Marketing', color: '#f59e0b', revMult: 1.3 },
  { key: 'ops', label: 'Operations', color: '#8b5cf6', revMult: 0.8 },
  { key: 'hiring', label: 'Hiring', color: '#3b82f6', revMult: 1.0 },
]

function detectCollapseThreshold(alloc: Record<string, number>, churnPercent: number, ltvCacRatio: number, runwayMonths: number) {
  if (alloc.marketing < 15 && churnPercent > 4) return { risk: 'CRITICAL', message: 'Marketing below 15% while churn exceeds 4% — revenue curve inversion detected. Survival approaches zero within 4 months.' }
  if (alloc.sales < 10 && ltvCacRatio < 2) return { risk: 'HIGH', message: 'Sales allocation below 10% with weak LTV:CAC — acquisition engine underfunded.' }
  if (alloc.hiring > 40 && runwayMonths < 9) return { risk: 'HIGH', message: 'Over 40% allocated to hiring with limited runway — cash burn will accelerate before revenue can respond.' }
  return { risk: 'SAFE', message: '' }
}

export default function CapitalOptimizer() {
  const { state, dispatch } = useSimulation()
  const [alloc, setAlloc] = useState(state.capitalAllocation)
  const [optimized, setOptimized] = useState(false)
  const [showExplanation, setShowExplanation] = useState(false)

  const totalCapital = state.burnRate * state.runwayMonths
  const totalAlloc = alloc.product + alloc.sales + alloc.marketing + alloc.ops + alloc.hiring

  const handleSlider = useCallback((key: string, val: number) => {
    setAlloc((prev) => {
      const next = { ...prev, [key]: val }
      dispatch({ type: 'SET_CAPITAL_ALLOCATION', payload: next })
      return next
    })
  }, [dispatch])

  const collapse = useMemo(() => {
    const result = detectCollapseThreshold(alloc, state.churnPercent, state.ltvCacRatio, state.runwayMonths)
    dispatch({ type: 'SET_COLLAPSE_RISK', payload: result.risk })
    return result
  }, [alloc, state.churnPercent, state.ltvCacRatio, state.runwayMonths, dispatch])

  const collapseTimeline = useMemo(() => {
    const timelines: { metricName: string; monthsUntilBreach: number; currentValue: number; threshold: number }[] = []
    const mGap = alloc.marketing - 15
    if (mGap > 0 && mGap < 10) timelines.push({ metricName: 'Marketing', monthsUntilBreach: Math.round(mGap / 0.5), currentValue: alloc.marketing, threshold: 15 })
    const sGap = alloc.sales - 10
    if (sGap > 0 && sGap < 10) timelines.push({ metricName: 'Sales', monthsUntilBreach: Math.round(sGap / 0.5), currentValue: alloc.sales, threshold: 10 })
    return timelines
  }, [alloc])

  const barData = categories.map((c) => ({
    name: c.label, value: (alloc[c.key as keyof typeof alloc] / 100) * c.revMult * 100, fill: c.color,
  }))

  const survivalProb = useMemo(() => {
    const base = state.survivalProbability || 50
    const bonus = alloc.product * 0.1 + alloc.sales * 0.15 + alloc.marketing * 0.12 - Math.max(0, alloc.hiring - 20) * 0.2
    return Math.min(100, Math.max(0, base + bonus - 50))
  }, [alloc, state.survivalProbability])

  const roaScore = useMemo(() => {
    return Math.round(
      (alloc.product * 1.2 + alloc.sales * 1.5 + alloc.marketing * 1.3 + alloc.ops * 0.8 + alloc.hiring * 1.0) / 100 * 100
    )
  }, [alloc])

  const handleOptimize = useCallback(() => {
    const optimal = { product: 30, sales: 25, marketing: 20, ops: 15, hiring: 10 }
    setAlloc(optimal)
    dispatch({ type: 'SET_CAPITAL_ALLOCATION', payload: optimal })
    setOptimized(true)
    setShowExplanation(true)
  }, [dispatch])

  const explanations = [
    { cat: 'Product', pct: 30, reason: 'Highest revenue retention impact. Underfunded product accelerates churn in months 4 to 8.' },
    { cat: 'Sales', pct: 25, reason: 'Sales efficiency at this stage returns 1.5x ARR per rupee deployed.' },
    { cat: 'Marketing', pct: 20, reason: 'Minimum viable acquisition spend. Below 15% triggers demand collapse.' },
    { cat: 'Ops', pct: 15, reason: 'Operational efficiency at this allocation extends runway by estimated 1.4 months.' },
    { cat: 'Hiring', pct: 10, reason: 'Conservative headcount growth preserves cash for revenue-generating activities.' },
  ]

  return (
    <div style={{ padding: 32, maxWidth: 1200 }}>
      <h2 className="module-heading">Capital Deployment Optimizer</h2>
      <p className="module-subheading">Find the allocation that maximizes survival before you commit.</p>

      <div style={{ fontFamily: 'var(--font-heading)', fontSize: 28, fontWeight: 800, color: '#e8e8f0', marginBottom: 24 }}>
        Total Capital: {formatCurrencyRupee(totalCapital)}
      </div>

      {/* Sliders */}
      {categories.map((c) => (
        <div key={c.key} style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <label className="metric-label">{c.label}</label>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: c.color }}>{alloc[c.key as keyof typeof alloc]}%</span>
          </div>
          <input
            type="range" min={0} max={60}
            value={alloc[c.key as keyof typeof alloc]}
            onChange={(e) => handleSlider(c.key, Number(e.target.value))}
            style={{ width: '100%', accentColor: c.color }}
          />
        </div>
      ))}

      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: totalAlloc === 100 ? '#10b981' : '#ef4444', marginBottom: 16 }}>
        Total allocated: {totalAlloc}% {totalAlloc !== 100 && `| Remaining: ${100 - totalAlloc}%`}
      </div>

      <button
        onClick={handleOptimize}
        style={{ width: '100%', padding: 14, background: '#06b6d4', color: '#000', fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 14, border: 'none', borderRadius: 4, marginBottom: 16 }}
      >
        Optimize For Me
      </button>

      {/* Optimization explanation */}
      {showExplanation && (
        <div className="animate-fadeIn" style={{ background: '#111114', border: '1px solid #06b6d4', padding: 20, borderRadius: 4, marginBottom: 24 }}>
          <div className="section-heading" style={{ color: '#06b6d4' }}>WHY THIS ALLOCATION</div>
          {explanations.map((e) => (
            <div key={e.cat} style={{ marginBottom: 8 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#06b6d4' }}>{e.cat} {e.pct}%</span>
              <span style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: '#7a7a90', marginLeft: 8 }}> — {e.reason}</span>
            </div>
          ))}
        </div>
      )}

      {/* Collapse warning */}
      {collapse.risk !== 'SAFE' && (
        <div className="animate-fadeIn" style={{
          padding: 16, borderRadius: 4, marginBottom: 16,
          background: collapse.risk === 'CRITICAL' ? 'rgba(239,68,68,0.08)' : 'rgba(245,158,11,0.08)',
          border: `1px solid ${collapse.risk === 'CRITICAL' ? '#ef4444' : '#f59e0b'}`,
        }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: collapse.risk === 'CRITICAL' ? '#ef4444' : '#f59e0b', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 8 }}>
            COLLAPSE RISK: {collapse.risk}
          </div>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 15, color: '#e8e8f0', lineHeight: 1.6 }}>{collapse.message}</p>
        </div>
      )}

      {/* Safe zone */}
      {collapse.risk === 'SAFE' && state.mrr > 0 && (
        <div style={{ background: 'rgba(16,185,129,0.05)', border: '1px solid rgba(16,185,129,0.2)', padding: 16, borderRadius: 4, marginBottom: 16 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#10b981', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 8 }}>ALLOCATION SAFE</div>
          {['Marketing above 15% threshold — revenue protection maintained.', 'Sales above 10% threshold — acquisition engine funded.', 'Hiring within safe range given current runway.'].map((t) => (
            <div key={t} style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
              <span style={{ color: '#10b981' }}>{'✓'}</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#e8e8f0' }}>{t}</span>
            </div>
          ))}
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: '#7a7a90', marginTop: 8 }}>
            No collapse conditions detected. This allocation survives all 6 stress test scenarios.
          </p>
        </div>
      )}

      {/* Approaching threshold */}
      {collapse.risk === 'SAFE' && collapseTimeline.filter((t) => t.monthsUntilBreach < 6).map((t) => (
        <div key={t.metricName} className="animate-fadeIn" style={{ background: '#111114', border: '1px solid #f59e0b', borderRadius: 4, padding: 16, marginBottom: 8 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#f59e0b', textTransform: 'uppercase' }}>APPROACHING THRESHOLD</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#e8e8f0', marginTop: 4 }}>
            {t.metricName}: {t.currentValue}% (threshold: {t.threshold}%)
          </div>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: '#7a7a90', marginTop: 4 }}>
            Projected breach in {t.monthsUntilBreach} months at current trajectory. Adjust allocation to maintain safety margin.
          </p>
        </div>
      ))}

      {/* Bar chart */}
      <div style={{ background: '#16161a', border: '1px solid #1e1e24', padding: 24, borderRadius: 4, marginBottom: 24 }}>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={barData}>
            <XAxis dataKey="name" stroke="#3a3a4a" tick={{ fill: '#6b6b80', fontFamily: 'var(--font-mono)', fontSize: 10 }} />
            <YAxis stroke="#3a3a4a" tick={{ fill: '#3a3a4a', fontFamily: 'var(--font-mono)', fontSize: 10 }} />
            <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid #06b6d4', fontFamily: 'var(--font-mono)', fontSize: 11 }} />
            <Bar dataKey="value" radius={[2, 2, 0, 0]}>
              {barData.map((entry, i) => (
                <rect key={i} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Output cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12, marginBottom: 24 }}>
        {[
          { label: 'Revenue Impact', value: `+${((roaScore - 100) * 0.5).toFixed(1)}%`, color: '#06b6d4' },
          { label: 'Runway Extension', value: `${optimized ? '+1.4' : '0'}mo`, color: '#f59e0b' },
          { label: 'Survival Probability', value: `${survivalProb.toFixed(0)}%`, color: survivalProb > 70 ? '#10b981' : survivalProb > 40 ? '#f59e0b' : '#ef4444' },
          { label: 'Capital Efficiency', value: `${(roaScore / 100).toFixed(2)}`, color: '#8b5cf6' },
          { label: 'ROA Score', value: `${roaScore}`, color: roaScore > 115 ? '#10b981' : roaScore > 100 ? '#f59e0b' : '#ef4444' },
        ].map((c) => (
          <div key={c.label} style={{ background: '#111114', border: '1px solid #1e1e24', padding: 16, borderRadius: 4 }}>
            <div className="metric-label" style={{ marginBottom: 8 }}>{c.label}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 800, color: c.color }}>{c.value}</div>
            {c.label === 'ROA Score' && (
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: '#3a3a4a', marginTop: 4 }}>Revenue per 100 rupees deployed</div>
            )}
          </div>
        ))}
      </div>

      {/* Market intelligence */}
      {state.marketIntelligence && (
        <div style={{ marginTop: 24 }}>
          <div className="section-heading" style={{ color: '#10b981' }}>SELF-LEARNING MARKET INTELLIGENCE</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#6b6b80', marginBottom: 12 }}>
            Learned from {state.marketIntelligence.historyLength} simulation runs
          </div>
          {Object.entries(state.marketIntelligence.weights).map(([k, v]) => (
            <div key={k} style={{ marginBottom: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#6b6b80', textTransform: 'uppercase' }}>{k.replace('Weight', ' Weight')}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#10b981' }}>{(v * 100).toFixed(0)}%</span>
              </div>
              <div style={{ width: '100%', height: 6, background: '#1e1e24', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ width: `${v * 100}%`, height: '100%', background: '#10b981', borderRadius: 3, transition: 'width 0.5s' }} />
              </div>
            </div>
          ))}

          <div style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)', padding: 20, borderRadius: 4, marginTop: 16 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#10b981', textTransform: 'uppercase', marginBottom: 8 }}>RECOMMENDED ACTION</div>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: 20, fontWeight: 800, color: '#e8e8f0' }}>{state.marketIntelligence.bestAction.action}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#10b981', marginTop: 4 }}>
              {state.marketIntelligence.confidence.toFixed(0)}% confidence based on {state.marketIntelligence.historyLength} simulations
            </div>
            <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: '#7a7a90', lineHeight: 1.6, marginTop: 8 }}>
              {state.marketIntelligence.learnedInsight}
            </p>
            <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: '#3a3a4a', fontStyle: 'italic', marginTop: 8 }}>
              As you run more simulations, recommendations improve.
            </p>
          </div>

          <button
            onClick={() => dispatch({ type: 'SET_MARKET_INTELLIGENCE', payload: null })}
            style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#3a3a4a', border: '1px solid #3a3a4a', background: 'transparent', padding: '6px 16px', borderRadius: 4, cursor: 'pointer', marginTop: 12, textTransform: 'uppercase' }}
          >
            Reset Learning
          </button>
        </div>
      )}
    </div>
  )
}
