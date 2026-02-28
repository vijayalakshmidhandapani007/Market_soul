'use client'

import { useState, useMemo, useEffect } from 'react'
import { useSimulation } from '@/lib/SimulationContext'

const inputFields = [
  { key: 'mrr', label: 'Monthly Recurring Revenue', placeholder: '1800000', tooltip: 'Total recurring revenue collected this month from all active customers. Do not include one-time payments.' },
  { key: 'burnRate', label: 'Monthly Burn Rate', placeholder: '2800000', tooltip: 'Total cash spent this month including salaries rent software marketing and operations before revenue.' },
  { key: 'cac', label: 'Customer Acquisition Cost', placeholder: '2400', tooltip: 'Total sales and marketing spend divided by number of new customers acquired this month.' },
  { key: 'ltv', label: 'Lifetime Value', placeholder: '14500', tooltip: 'Average total revenue from one customer across their entire relationship.' },
  { key: 'churnPercent', label: 'Monthly Churn Percentage', placeholder: '4.2', tooltip: 'Percentage of customers who cancel each month. 4% monthly equals roughly 40% annual churn.' },
  { key: 'runwayMonths', label: 'Runway in Months', placeholder: '9', tooltip: 'Months of cash remaining at current burn rate.' },
]

const benchmarks = {
  burnMultiple: { target: 1.5, normalize: (v: number) => Math.max(0, 1 - v / 3) },
  ltvCacRatio: { target: 3, normalize: (v: number) => Math.min(1, v / 5) },
  ruleOf40: { target: 40, normalize: (v: number) => Math.min(1, v / 60) },
  cacPayback: { target: 12, normalize: (v: number) => Math.max(0, 1 - v / 24) },
  magicNumber: { target: 0.75, normalize: (v: number) => Math.min(1, v / 1.5) },
  nrr: { target: 110, normalize: (v: number) => Math.max(0, Math.min(1, (v - 80) / 40)) },
}

export default function FinancialHealth() {
  const { state, dispatch } = useSimulation()
  const [tooltipVisible, setTooltipVisible] = useState<string | null>(null)
  const [healthHistory, setHealthHistory] = useState<number[]>([])

  const metrics = useMemo(() => {
    const { mrr, burnRate, cac, ltv, churnPercent } = state
    const burnMultiple = burnRate > 0 && mrr > 0 ? burnRate / (mrr * 0.1) : 0
    const ltvCacRatio = cac > 0 ? ltv / cac : 0
    const ruleOf40 = mrr > 0 ? ((mrr * 0.08 - (burnRate - mrr)) / mrr) * 100 : 0
    const cacPayback = mrr > 0 ? cac / (mrr / 100) : 0
    const magicNumber = burnRate > 0 ? (mrr * 0.08 * 4) / burnRate : 0
    const nrr = churnPercent > 0 ? 100 - churnPercent + (state.expansionRate || 5) : 100

    let healthScore = 0
    if (burnMultiple > 0 && burnMultiple < 1.5) healthScore += 20
    else if (burnMultiple < 2.5) healthScore += 10
    if (ltvCacRatio > 3) healthScore += 20
    else if (ltvCacRatio > 1.5) healthScore += 10
    if (ruleOf40 > 40) healthScore += 20
    else if (ruleOf40 > 20) healthScore += 10
    if (cacPayback < 12) healthScore += 15
    else if (cacPayback < 18) healthScore += 8
    if (magicNumber > 0.75) healthScore += 15
    else if (magicNumber > 0.5) healthScore += 8
    if (nrr > 110) healthScore += 10
    else if (nrr > 100) healthScore += 5

    return { burnMultiple, ltvCacRatio, ruleOf40, cacPayback, magicNumber, nrr, healthScore }
  }, [state])

  useEffect(() => {
    dispatch({
      type: 'SET_FIELD',
      payload: {
        burnMultiple: metrics.burnMultiple,
        ltvCacRatio: metrics.ltvCacRatio,
        nrr: metrics.nrr,
        healthScore: metrics.healthScore,
      },
    })
  }, [metrics, dispatch])

  useEffect(() => {
    if (metrics.healthScore > 0) {
      setHealthHistory((prev) => [...prev.slice(-9), metrics.healthScore])
    }
  }, [metrics.healthScore])

  const redFlags = useMemo(() => {
    const flags: { severity: string; metric: string; value: string; explanation: string }[] = []
    if (metrics.burnMultiple > 2.5) flags.push({ severity: 'HIGH', metric: 'Burn Multiple', value: metrics.burnMultiple.toFixed(2), explanation: 'Burn multiple exceeds investor threshold of 2.5x. Prepare justification before any raise.' })
    if (metrics.ltvCacRatio < 1.5 && metrics.ltvCacRatio > 0) flags.push({ severity: 'HIGH', metric: 'LTV:CAC', value: metrics.ltvCacRatio.toFixed(2), explanation: 'LTV:CAC below 1.5x means you lose money on every customer. Non-negotiable fix before Series A.' })
    if (state.churnPercent > 8) flags.push({ severity: 'HIGH', metric: 'Churn', value: `${state.churnPercent}%`, explanation: 'Monthly churn above 8% signals product-market fit issues that capital cannot solve.' })
    if (state.runwayMonths > 0 && state.runwayMonths < 6) flags.push({ severity: 'HIGH', metric: 'Runway', value: `${state.runwayMonths}mo`, explanation: 'Less than 6 months runway puts you in distress territory. Investors will demand steep discounts.' })
    if (metrics.nrr < 90 && state.mrr > 0) flags.push({ severity: 'MEDIUM', metric: 'NRR', value: `${metrics.nrr.toFixed(0)}%`, explanation: 'NRR below 90% means your existing base is shrinking. Fix retention before scaling acquisition.' })
    if (metrics.cacPayback > 18) flags.push({ severity: 'MEDIUM', metric: 'CAC Payback', value: `${metrics.cacPayback.toFixed(0)}mo`, explanation: 'CAC payback over 18 months strains cash flow and signals inefficient sales motion.' })
    return flags
  }, [metrics, state.churnPercent, state.runwayMonths, state.mrr])

  const handleInput = (key: string, val: string) => {
    dispatch({ type: 'SET_FIELD', payload: { [key]: parseFloat(val) || 0 } })
  }

  const metricCards = [
    { label: 'Burn Multiple', value: metrics.burnMultiple.toFixed(2), color: metrics.burnMultiple < 1.5 ? '#10b981' : metrics.burnMultiple < 2.5 ? '#f59e0b' : '#ef4444' },
    { label: 'LTV:CAC Ratio', value: `${metrics.ltvCacRatio.toFixed(2)}x`, color: metrics.ltvCacRatio > 3 ? '#10b981' : metrics.ltvCacRatio > 1.5 ? '#f59e0b' : '#ef4444' },
    { label: 'Rule of 40', value: metrics.ruleOf40.toFixed(1), color: metrics.ruleOf40 > 40 ? '#10b981' : metrics.ruleOf40 > 20 ? '#f59e0b' : '#ef4444' },
    { label: 'CAC Payback', value: `${metrics.cacPayback.toFixed(0)}mo`, color: metrics.cacPayback < 12 ? '#10b981' : metrics.cacPayback < 18 ? '#f59e0b' : '#ef4444' },
    { label: 'Magic Number', value: metrics.magicNumber.toFixed(2), color: metrics.magicNumber > 0.75 ? '#10b981' : metrics.magicNumber > 0.5 ? '#f59e0b' : '#ef4444' },
    { label: 'Net Revenue Retention', value: `${metrics.nrr.toFixed(0)}%`, color: metrics.nrr > 110 ? '#10b981' : metrics.nrr > 100 ? '#f59e0b' : '#ef4444' },
  ]

  const healthColor = metrics.healthScore > 70 ? '#10b981' : metrics.healthScore > 40 ? '#f59e0b' : '#ef4444'

  // Sparkline path
  const sparklinePath = useMemo(() => {
    if (healthHistory.length < 2) return ''
    const points = healthHistory.map((v, i) => {
      const x = (i / (healthHistory.length - 1)) * 120
      const y = 32 - (v / 100) * 32
      return `${x},${y}`
    })
    return `M ${points.join(' L ')}`
  }, [healthHistory])

  const trend = useMemo(() => {
    if (healthHistory.length < 2) return 'stable'
    const last = healthHistory[healthHistory.length - 1]
    const prev = healthHistory[healthHistory.length - 2]
    if (last > prev) return 'up'
    if (last < prev) return 'down'
    return 'stable'
  }, [healthHistory])

  return (
    <div style={{ padding: 32, maxWidth: 1200 }}>
      <h2 className="module-heading">Financial Health Engine</h2>
      <p className="module-subheading">Your real-time financial diagnostic. Every metric updates the moment you change an input.</p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {/* Left: Inputs */}
        <div>
          {inputFields.map((f) => (
            <div key={f.key} style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <label className="metric-label">{f.label}</label>
                <div
                  style={{ position: 'relative', cursor: 'pointer' }}
                  onMouseEnter={() => setTooltipVisible(f.key)}
                  onMouseLeave={() => setTooltipVisible(null)}
                >
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#3a3a4a', border: '1px solid #2a2a35', borderRadius: '50%', width: 16, height: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>i</span>
                  {tooltipVisible === f.key && (
                    <div style={{ position: 'absolute', bottom: '100%', left: 0, background: '#16161a', border: '1px solid #2a2a35', padding: '8px 12px', borderRadius: 4, fontFamily: 'var(--font-sans)', fontSize: 12, color: '#7a7a90', width: 280, zIndex: 10, marginBottom: 4 }}>
                      {f.tooltip}
                    </div>
                  )}
                </div>
              </div>
              <input
                type="number"
                placeholder={f.placeholder}
                value={(state as Record<string, unknown>)[f.key] || ''}
                onChange={(e) => handleInput(f.key, e.target.value)}
                style={{
                  background: '#111114', border: '1px solid #1e1e24', color: '#e8e8f0',
                  padding: '12px 16px', fontFamily: 'var(--font-mono)', fontSize: 14,
                  width: '100%', borderRadius: 4, outline: 'none',
                }}
              />
            </div>
          ))}
        </div>

        {/* Right: Metrics */}
        <div>
          {/* Health Score Gauge */}
          <div style={{ background: '#111114', border: '1px solid #1e1e24', padding: 24, borderRadius: 4, marginBottom: 24, textAlign: 'center' }}>
            <div className="metric-label" style={{ marginBottom: 12 }}>HEALTH SCORE</div>
            <span style={{ fontFamily: 'var(--font-heading)', fontSize: 56, fontWeight: 800, color: healthColor }}>{metrics.healthScore}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 18, color: '#3a3a4a' }}>/100</span>
            {/* Sparkline */}
            {healthHistory.length >= 2 && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12 }}>
                <svg width={120} height={32}>
                  <path d={sparklinePath} fill="none" stroke="#06b6d4" strokeWidth={1.5} />
                </svg>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: '#6b6b80' }}>Last 10 changes</span>
                <span style={{ color: trend === 'up' ? '#10b981' : trend === 'down' ? '#ef4444' : '#6b6b80', fontSize: 14 }}>
                  {trend === 'up' ? '\u2191' : trend === 'down' ? '\u2193' : '\u2014'}
                </span>
              </div>
            )}
          </div>

          {/* Metric Cards Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {metricCards.map((m) => (
              <div key={m.label} style={{ background: '#111114', border: '1px solid #1e1e24', padding: 16, borderRadius: 4 }}>
                <div className="metric-label" style={{ marginBottom: 8 }}>{m.label}</div>
                <div className="metric-value" style={{ color: m.color }}>{m.value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Red Flags */}
      <div style={{ marginTop: 32 }}>
        <div className="section-heading" style={{ color: '#ef4444' }}>INVESTOR RED FLAGS</div>
        {redFlags.length === 0 && state.mrr > 0 ? (
          <div className="animate-fadeIn" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 4 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981' }} />
            <span style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: '#10b981' }}>No critical flags detected — metrics within acceptable investor thresholds.</span>
          </div>
        ) : (
          redFlags.map((f, i) => (
            <div key={i} className="animate-fadeIn" style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: 12, marginBottom: 4, animationDelay: `${i * 0.1}s` }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: f.severity === 'HIGH' ? '#ef4444' : '#f59e0b', marginTop: 4, flexShrink: 0 }} />
              <div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#e8e8f0', letterSpacing: 2, textTransform: 'uppercase' }}>{f.metric} ({f.value})</span>
                <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: '#7a7a90', marginTop: 2 }}>{f.explanation}</p>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Benchmark Comparison Bars */}
      {state.mrr > 0 && (
        <div style={{ marginTop: 32 }}>
          <div className="section-heading">METRIC vs SERIES A BENCHMARK</div>
          <div style={{ display: 'flex', gap: 16, marginBottom: 12 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#06b6d4' }}>Your Score</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#f59e0b' }}>Series A Median</span>
          </div>
          {Object.entries(benchmarks).map(([key, bench]) => {
            const val = metrics[key as keyof typeof metrics] as number
            const userNorm = Math.max(0, Math.min(1, bench.normalize(val))) * 100
            const benchNorm = 70
            const delta = (userNorm - benchNorm).toFixed(0)
            return (
              <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#6b6b80', width: 100, textTransform: 'uppercase' }}>{key}</span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ width: 120, height: 6, background: '#1e1e24', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{ width: `${userNorm}%`, height: '100%', background: '#06b6d4', borderRadius: 3, transition: 'width 0.5s' }} />
                  </div>
                  <div style={{ width: 120, height: 6, background: '#1e1e24', borderRadius: 3, overflow: 'hidden', border: '1px dashed rgba(245,158,11,0.3)' }}>
                    <div style={{ width: `${benchNorm}%`, height: '100%', background: 'rgba(245,158,11,0.15)', borderRadius: 3 }} />
                  </div>
                </div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: Number(delta) >= 0 ? '#10b981' : '#ef4444' }}>
                  {Number(delta) >= 0 ? '+' : ''}{delta}%
                </span>
              </div>
            )
          })}
        </div>
      )}

    </div>
  )
}
