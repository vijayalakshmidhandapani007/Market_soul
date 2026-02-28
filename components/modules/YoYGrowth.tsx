'use client'

import { useState, useMemo } from 'react'
import { useSimulation } from '@/lib/SimulationContext'
import { formatINR } from '@/lib/format'
import {
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

interface YearRow {
  mrr: number
  customers: number
  cac: number
  ltv: number
  churnPercent: number
}

const emptyRow = (): YearRow => ({ mrr: 0, customers: 0, cac: 0, ltv: 0, churnPercent: 0 })

export default function YoYGrowth() {
  const { state } = useSimulation()

  const [yearData, setYearData] = useState<YearRow[]>(() => {
    const rows = [emptyRow(), emptyRow(), emptyRow(), emptyRow(), emptyRow()]
    if (state.mrr) {
      rows[0] = { mrr: state.mrr, customers: state.ltv > 0 ? Math.round(state.mrr / (state.ltv / 12)) : 0, cac: state.cac, ltv: state.ltv, churnPercent: state.churnPercent }
    }
    return rows
  })

  const updateField = (yearIdx: number, field: keyof YearRow, value: number) => {
    setYearData(prev => {
      const next = [...prev]
      next[yearIdx] = { ...next[yearIdx], [field]: value }
      return next
    })
  }

  const chartData = useMemo(() => {
    return yearData.map((y, i) => ({
      name: `Year ${i + 1}`,
      mrr: y.mrr,
      arr: y.mrr * 12,
      customers: y.customers,
    }))
  }, [yearData])

  const transitions = useMemo(() => {
    const result: { label: string; mrrGrowth: number; arrGrowth: number; custGrowth: number; cacChange: number; ltvChange: number; churnDelta: number }[] = []
    for (let i = 1; i < yearData.length; i++) {
      const prev = yearData[i - 1]
      const curr = yearData[i]
      if (prev.mrr === 0 && curr.mrr === 0) continue
      const safe = (a: number, b: number) => b === 0 ? 0 : ((a - b) / b) * 100
      result.push({
        label: `Year ${i} to Year ${i + 1}`,
        mrrGrowth: safe(curr.mrr, prev.mrr),
        arrGrowth: safe(curr.mrr * 12, prev.mrr * 12),
        custGrowth: safe(curr.customers, prev.customers),
        cacChange: safe(curr.cac, prev.cac),
        ltvChange: safe(curr.ltv, prev.ltv),
        churnDelta: curr.churnPercent - prev.churnPercent,
      })
    }
    return result
  }, [yearData])

  const cagr = (vals: number[]) => {
    const nonZero = vals.filter(v => v > 0)
    if (nonZero.length < 2) return 0
    const start = nonZero[0]
    const end = nonZero[nonZero.length - 1]
    const n = nonZero.length
    return (Math.pow(end / start, 1 / (n - 1)) - 1) * 100
  }

  const mrrCagr = cagr(yearData.map(y => y.mrr))
  const arrCagr = cagr(yearData.map(y => y.mrr * 12))
  const custCagr = cagr(yearData.map(y => y.customers))
  const ltvCacTrend = yearData.filter(y => y.cac > 0).length >= 2
    ? (yearData.filter(y => y.cac > 0).map(y => y.ltv / y.cac).pop() ?? 0)
    : 0

  const cagrColor = (v: number) => v > 30 ? '#10b981' : v > 15 ? '#f59e0b' : '#ef4444'
  const cagrLabel = (v: number) => v > 100 ? 'Hypergrowth' : v > 50 ? 'Strong growth' : v > 20 ? 'Moderate' : 'Slow growth'

  const investorScore = useMemo(() => {
    let score = 0
    if (mrrCagr > 100) score += 25
    else if (mrrCagr > 50) score += 15
    else if (mrrCagr > 20) score += 5
    const custGrows = yearData.slice(1).every((y, i) => y.customers > yearData[i].customers)
    if (custGrows) score += 20
    const ltvImprove = yearData.slice(1).every((y, i) => y.ltv >= yearData[i].ltv)
    if (ltvImprove) score += 15
    const cacDecr = yearData.slice(1).every((y, i) => y.cac <= yearData[i].cac || yearData[i].cac === 0)
    if (cacDecr) score += 15
    const lowChurn = yearData.every(y => y.churnPercent <= 5 || y.churnPercent === 0)
    if (lowChurn) score += 15
    if (state.nrr > 100) score += 10
    return score
  }, [yearData, mrrCagr, state.nrr])

  const scoreColor = investorScore >= 70 ? '#10b981' : investorScore >= 40 ? '#f59e0b' : '#ef4444'
  const scoreLabel = investorScore >= 70 ? 'FUNDABLE' : investorScore >= 40 ? 'DEVELOPING' : 'NOT READY'

  return (
    <div style={{ padding: '40px 32px', maxWidth: 1000 }}>
      <h1 style={{ fontFamily: 'Syne, sans-serif', fontSize: 32, fontWeight: 800, color: '#e8e8f0', letterSpacing: '-0.04em', lineHeight: 1.1, maxWidth: '100%', overflowWrap: 'break-word' }}>
        YoY Growth Tracker
      </h1>
      <p style={{ fontFamily: 'Instrument Sans, sans-serif', fontSize: 18, color: '#7a7a90', fontWeight: 300, marginTop: 8, marginBottom: 32 }}>
        Track your year-over-year growth across every metric that investors scrutinize.
      </p>

      {/* Year Input Table */}
      <div style={{ overflowX: 'auto', marginBottom: 32 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              {['', 'MRR', 'ARR', 'Customers', 'CAC', 'LTV', 'Churn %'].map(h => (
                <th key={h} style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, letterSpacing: 3, textTransform: 'uppercase', color: '#6b6b80', padding: '8px 4px', textAlign: 'left' }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {yearData.map((yr, i) => (
              <tr key={i}>
                <td style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#6b6b80', width: 60, padding: '4px 8px 4px 0' }}>Year {i + 1}</td>
                <td style={{ padding: 2 }}>
                  <input type="number" value={yr.mrr || ''} onChange={e => updateField(i, 'mrr', Number(e.target.value))}
                    placeholder="1800000"
                    style={{ background: '#111114', border: '1px solid #1e1e24', color: '#e8e8f0', fontFamily: 'JetBrains Mono, monospace', fontSize: 13, padding: '8px 12px', borderRadius: 4, width: '100%' }}
                  />
                </td>
                <td style={{ padding: 2 }}>
                  <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 13, fontWeight: 700, color: '#06b6d4', padding: '8px 12px' }}>
                    {yr.mrr > 0 ? formatINR(yr.mrr * 12) : '--'}
                  </div>
                </td>
                <td style={{ padding: 2 }}>
                  <input type="number" value={yr.customers || ''} onChange={e => updateField(i, 'customers', Number(e.target.value))}
                    placeholder="100"
                    style={{ background: '#111114', border: '1px solid #1e1e24', color: '#e8e8f0', fontFamily: 'JetBrains Mono, monospace', fontSize: 13, padding: '8px 12px', borderRadius: 4, width: '100%' }}
                  />
                </td>
                <td style={{ padding: 2 }}>
                  <input type="number" value={yr.cac || ''} onChange={e => updateField(i, 'cac', Number(e.target.value))}
                    placeholder="2400"
                    style={{ background: '#111114', border: '1px solid #1e1e24', color: '#e8e8f0', fontFamily: 'JetBrains Mono, monospace', fontSize: 13, padding: '8px 12px', borderRadius: 4, width: '100%' }}
                  />
                </td>
                <td style={{ padding: 2 }}>
                  <input type="number" value={yr.ltv || ''} onChange={e => updateField(i, 'ltv', Number(e.target.value))}
                    placeholder="14500"
                    style={{ background: '#111114', border: '1px solid #1e1e24', color: '#e8e8f0', fontFamily: 'JetBrains Mono, monospace', fontSize: 13, padding: '8px 12px', borderRadius: 4, width: '100%' }}
                  />
                </td>
                <td style={{ padding: 2 }}>
                  <input type="number" value={yr.churnPercent || ''} onChange={e => updateField(i, 'churnPercent', Number(e.target.value))}
                    placeholder="4.2"
                    style={{ background: '#111114', border: '1px solid #1e1e24', color: '#e8e8f0', fontFamily: 'JetBrains Mono, monospace', fontSize: 13, padding: '8px 12px', borderRadius: 4, width: '100%' }}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* YoY Transition Cards */}
      {transitions.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16, marginBottom: 32 }}>
          {transitions.map(t => (
            <div key={t.label} style={{ background: '#16161a', border: '1px solid #1e1e24', borderRadius: 4, padding: 20 }}>
              <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, textTransform: 'uppercase', color: '#6b6b80', marginBottom: 12 }}>{t.label}</div>
              {[
                { label: 'MRR Growth', value: t.mrrGrowth, good: (v: number) => v > 0 },
                { label: 'ARR Growth', value: t.arrGrowth, good: (v: number) => v > 0 },
                { label: 'Customer Growth', value: t.custGrowth, good: (v: number) => v > 0 },
                { label: 'CAC Change', value: t.cacChange, good: (v: number) => v < 0 },
                { label: 'LTV Change', value: t.ltvChange, good: (v: number) => v > 0 },
                { label: 'Churn Delta', value: t.churnDelta, good: (v: number) => v < 0, suffix: 'pp' },
              ].map(m => {
                const color = m.good(m.value) ? '#10b981' : '#ef4444'
                return (
                  <div key={m.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, color: '#6b6b80' }}>{m.label}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 60, height: 3, background: '#1e1e24', borderRadius: 2 }}>
                        <div style={{ width: `${Math.min(Math.abs(m.value), 100)}%`, height: 3, borderRadius: 2, background: color }} />
                      </div>
                      <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 16, fontWeight: 700, color, minWidth: 80, textAlign: 'right' }}>
                        {m.value >= 0 ? '+' : ''}{m.value.toFixed(1)}{m.suffix || '%'}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      )}

      {/* Growth Chart */}
      <div style={{ background: '#16161a', border: '1px solid #1e1e24', borderRadius: 4, padding: 24, marginBottom: 32 }}>
        <ResponsiveContainer width="100%" height={320}>
          <ComposedChart data={chartData}>
            <CartesianGrid stroke="#1e1e24" />
            <XAxis dataKey="name" tick={{ fill: '#6b6b80', fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }} />
            <YAxis yAxisId="left" tick={{ fill: '#6b6b80', fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }}
              tickFormatter={(v: number) => formatINR(v)} />
            <YAxis yAxisId="right" orientation="right" tick={{ fill: '#6b6b80', fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }} />
            <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid #06b6d4', fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }} />
            <Legend wrapperStyle={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }} />
            <Line yAxisId="left" type="monotone" dataKey="mrr" stroke="#06b6d4" name="MRR" strokeWidth={2} />
            <Line yAxisId="left" type="monotone" dataKey="arr" stroke="#10b981" name="ARR" strokeDasharray="5 5" strokeWidth={2} />
            <Line yAxisId="right" type="monotone" dataKey="customers" stroke="#f59e0b" name="Customers" strokeDasharray="3 3" strokeWidth={2} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* CAGR Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 32 }}>
        {[
          { label: 'MRR CAGR', value: mrrCagr },
          { label: 'ARR CAGR', value: arrCagr },
          { label: 'Customer CAGR', value: custCagr },
          { label: 'LTV:CAC Trend', value: ltvCacTrend, isRatio: true },
        ].map(item => (
          <div key={item.label} style={{ background: '#111114', border: '1px solid #1e1e24', borderRadius: 4, padding: 20 }}>
            <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, textTransform: 'uppercase', color: '#6b6b80', letterSpacing: 2, marginBottom: 8 }}>
              {item.label}
            </div>
            <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 32, fontWeight: 800, color: item.isRatio ? '#06b6d4' : cagrColor(item.value) }}>
              {item.isRatio ? `${item.value.toFixed(1)}x` : `${item.value.toFixed(1)}%`}
            </div>
            {!item.isRatio && (
              <div style={{ fontFamily: 'Instrument Sans, sans-serif', fontSize: 12, color: '#3a3a4a', marginTop: 4 }}>
                {cagrLabel(item.value)}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Investor Score */}
      <div style={{ background: '#111114', border: `1px solid #06b6d4`, borderRadius: 4, padding: 24 }}>
        <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, textTransform: 'uppercase', letterSpacing: 3, color: '#06b6d4', marginBottom: 16 }}>
          Growth Story Investor Score
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 56, fontWeight: 800, color: scoreColor }}>
            {investorScore}
          </div>
          <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, textTransform: 'uppercase', color: scoreColor, letterSpacing: 3, marginTop: 4 }}>
            {scoreLabel}
          </div>
        </div>
        <div style={{ marginTop: 16 }}>
          {mrrCagr > 50 && (
            <p style={{ fontFamily: 'Instrument Sans, sans-serif', fontSize: 14, color: '#7a7a90', lineHeight: 1.7 }}>
              Strong MRR CAGR of {mrrCagr.toFixed(0)}% demonstrates compelling top-line momentum.
            </p>
          )}
          {investorScore < 70 && (
            <p style={{ fontFamily: 'Instrument Sans, sans-serif', fontSize: 14, color: '#7a7a90', lineHeight: 1.7 }}>
              Focus on improving unit economics consistency across all years to strengthen your growth narrative.
            </p>
          )}
          <p style={{ fontFamily: 'Instrument Sans, sans-serif', fontSize: 14, color: '#7a7a90', lineHeight: 1.7 }}>
            Investors weight consistent year-over-year improvement more than any single spike in metrics.
          </p>
        </div>
      </div>
    </div>
  )
}
