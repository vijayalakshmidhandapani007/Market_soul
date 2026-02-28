'use client'

import { useState, useMemo, useCallback } from 'react'
import { useSimulation } from '@/lib/SimulationContext'
import { formatINR } from '@/lib/format'
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ReferenceLine,
} from 'recharts'

interface BaseValues {
  grossMargin: number
  salariesPercent: number
  infraPercent: number
  samPercent: number
  gaPercent: number
}

export default function EbitdaCalculator() {
  const { state } = useSimulation()

  const [mrr, setMrr] = useState(state.mrr || 0)
  const [oneTimeRevenue, setOneTimeRevenue] = useState(0)
  const [grossMargin, setGrossMargin] = useState(72)
  const [monthlyAcquisitions, setMonthlyAcquisitions] = useState(
    state.ltv > 0 ? Math.round(state.mrr / state.ltv) : 25
  )
  const [burnRate, setBurnRate] = useState(state.burnRate || 0)
  const [salariesPercent, setSalariesPercent] = useState(60)
  const [infraPercent, setInfraPercent] = useState(15)
  const [samPercent, setSamPercent] = useState(20)
  const [gaPercent, setGaPercent] = useState(5)
  const [taxRate, setTaxRate] = useState(25)
  const [depreciation, setDepreciation] = useState(0)
  const [amortization, setAmortization] = useState(0)
  const [scenario, setScenario] = useState<'conservative' | 'base' | 'optimistic'>('base')

  const [baseValues] = useState<BaseValues>({ grossMargin: 72, salariesPercent: 60, infraPercent: 15, samPercent: 20, gaPercent: 5 })

  const applyScenario = useCallback((s: 'conservative' | 'base' | 'optimistic') => {
    setScenario(s)
    if (s === 'conservative') {
      setGrossMargin(60); setSalariesPercent(65); setInfraPercent(18); setSamPercent(12); setGaPercent(5)
    } else if (s === 'optimistic') {
      setGrossMargin(80); setSalariesPercent(55); setInfraPercent(12); setSamPercent(25); setGaPercent(8)
    } else {
      setGrossMargin(baseValues.grossMargin); setSalariesPercent(baseValues.salariesPercent)
      setInfraPercent(baseValues.infraPercent); setSamPercent(baseValues.samPercent); setGaPercent(baseValues.gaPercent)
    }
  }, [baseValues])

  const costTotal = salariesPercent + infraPercent + samPercent + gaPercent

  const calc = useMemo(() => {
    const grossRevenue = mrr + oneTimeRevenue
    const cogs = grossRevenue * (1 - grossMargin / 100)
    const grossProfit = grossRevenue - cogs
    const opEx = burnRate - cogs
    const ebit = grossProfit - Math.max(opEx, 0)
    const da = depreciation + amortization
    const ebitda = ebit + da
    const ebitdaMargin = grossRevenue > 0 ? (ebitda / grossRevenue) * 100 : 0
    const tax = ebitda > 0 ? ebitda * (taxRate / 100) : 0
    const netIncome = ebitda - tax
    const breakEvenMRR = grossMargin > 0 ? burnRate / (grossMargin / 100) : 0
    const mrrGap = breakEvenMRR - mrr
    const monthsToBreakEven = mrr > 0 ? Math.ceil(mrrGap / (mrr * 0.08)) : 999

    return { grossRevenue, cogs, grossProfit, opEx: Math.max(opEx, 0), ebit, da, ebitda, ebitdaMargin, tax, netIncome, breakEvenMRR, mrrGap, monthsToBreakEven }
  }, [mrr, oneTimeRevenue, grossMargin, burnRate, depreciation, amortization, taxRate])

  const costData = useMemo(() => [
    { name: 'Salaries', value: burnRate * salariesPercent / 100, color: '#3b82f6' },
    { name: 'Infrastructure', value: burnRate * infraPercent / 100, color: '#06b6d4' },
    { name: 'Sales & Marketing', value: burnRate * samPercent / 100, color: '#f59e0b' },
    { name: 'G&A', value: burnRate * gaPercent / 100, color: '#8b5cf6' },
  ], [burnRate, salariesPercent, infraPercent, samPercent, gaPercent])

  const projectionData = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => {
      const monthMrr = mrr * Math.pow(1.08, i)
      const monthRevenue = monthMrr + (i === 0 ? oneTimeRevenue : 0)
      const monthGP = monthRevenue * (grossMargin / 100)
      const monthEbitda = monthGP - Math.max(burnRate - monthRevenue * (1 - grossMargin / 100), 0) + depreciation + amortization
      return { month: `M${i + 1}`, ebitda: Math.round(monthEbitda) }
    })
  }, [mrr, oneTimeRevenue, grossMargin, burnRate, depreciation, amortization])

  const inputStyle = { background: '#111114', border: '1px solid #1e1e24', color: '#e8e8f0', fontFamily: 'JetBrains Mono, monospace', fontSize: 14, padding: '12px 16px', borderRadius: 4, width: '100%' } as const
  const labelStyle = { fontFamily: 'JetBrains Mono, monospace', fontSize: 10, textTransform: 'uppercase' as const, letterSpacing: 2, color: '#6b6b80', display: 'block', marginBottom: 8, marginTop: 16 }
  const sectionHeading = { fontFamily: 'JetBrains Mono, monospace', fontSize: 11, textTransform: 'uppercase' as const, letterSpacing: 3, color: '#6b6b80', marginBottom: 16, marginTop: 24 }

  return (
    <div style={{ padding: '40px 32px', maxWidth: 1100 }}>
      <h1 style={{ fontFamily: 'Syne, sans-serif', fontSize: 32, fontWeight: 800, color: '#e8e8f0', letterSpacing: '-0.04em', lineHeight: 1.1, maxWidth: '100%', overflowWrap: 'break-word' }}>
        EBITDA Calculator
      </h1>
      <p style={{ fontFamily: 'Instrument Sans, sans-serif', fontSize: 18, color: '#7a7a90', fontWeight: 300, marginTop: 8, marginBottom: 32 }}>
        Model your path to profitability with precision. Adjust every assumption and see EBITDA in real time.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>
        {/* LEFT COLUMN — INPUTS */}
        <div>
          <div style={sectionHeading}>Revenue Inputs</div>
          <label style={labelStyle}>Monthly Recurring Revenue</label>
          <input type="number" value={mrr || ''} onChange={e => setMrr(Number(e.target.value))} placeholder="1800000" style={inputStyle} />
          <label style={labelStyle}>One-Time Revenue</label>
          <input type="number" value={oneTimeRevenue || ''} onChange={e => setOneTimeRevenue(Number(e.target.value))} placeholder="500000" style={inputStyle} />
          <label style={labelStyle}>Gross Margin %: <span style={{ color: '#06b6d4' }}>{grossMargin}%</span></label>
          <input type="range" min={0} max={100} value={grossMargin} onChange={e => setGrossMargin(Number(e.target.value))} style={{ width: '100%', accentColor: '#06b6d4' }} />
          <label style={labelStyle}>Monthly Customer Acquisitions</label>
          <input type="number" value={monthlyAcquisitions || ''} onChange={e => setMonthlyAcquisitions(Number(e.target.value))} placeholder="25" style={inputStyle} />

          <div style={sectionHeading}>Cost Inputs</div>
          <label style={labelStyle}>Monthly Burn Rate</label>
          <input type="number" value={burnRate || ''} onChange={e => setBurnRate(Number(e.target.value))} placeholder="2800000" style={inputStyle} />
          <label style={labelStyle}>Salaries & Benefits %: <span style={{ color: '#06b6d4' }}>{salariesPercent}%</span></label>
          <input type="range" min={0} max={100} value={salariesPercent} onChange={e => setSalariesPercent(Number(e.target.value))} style={{ width: '100%', accentColor: '#06b6d4' }} />
          <label style={labelStyle}>Infrastructure & Tools %: <span style={{ color: '#06b6d4' }}>{infraPercent}%</span></label>
          <input type="range" min={0} max={100} value={infraPercent} onChange={e => setInfraPercent(Number(e.target.value))} style={{ width: '100%', accentColor: '#06b6d4' }} />
          <label style={labelStyle}>Sales & Marketing %: <span style={{ color: '#06b6d4' }}>{samPercent}%</span></label>
          <input type="range" min={0} max={100} value={samPercent} onChange={e => setSamPercent(Number(e.target.value))} style={{ width: '100%', accentColor: '#06b6d4' }} />
          <label style={labelStyle}>G&A %: <span style={{ color: '#06b6d4' }}>{gaPercent}%</span></label>
          <input type="range" min={0} max={100} value={gaPercent} onChange={e => setGaPercent(Number(e.target.value))} style={{ width: '100%', accentColor: '#06b6d4' }} />

          <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, marginTop: 8, color: costTotal === 100 ? '#10b981' : '#ef4444' }}>
            Total: {costTotal}% {costTotal !== 100 ? `(${costTotal > 100 ? '+' : ''}${costTotal - 100}%)` : ''}
          </div>

          <div style={sectionHeading}>Tax & Depreciation</div>
          <label style={labelStyle}>Tax Rate %: <span style={{ color: '#06b6d4' }}>{taxRate}%</span></label>
          <input type="range" min={0} max={50} value={taxRate} onChange={e => setTaxRate(Number(e.target.value))} style={{ width: '100%', accentColor: '#06b6d4' }} />
          <label style={labelStyle}>Depreciation (Monthly)</label>
          <input type="number" value={depreciation || ''} onChange={e => setDepreciation(Number(e.target.value))} style={inputStyle} />
          <label style={labelStyle}>Amortization (Monthly)</label>
          <input type="number" value={amortization || ''} onChange={e => setAmortization(Number(e.target.value))} style={inputStyle} />
        </div>

        {/* RIGHT COLUMN — OUTPUTS */}
        <div>
          {/* Waterfall */}
          <div style={{ background: '#16161a', border: '1px solid #1e1e24', borderRadius: 4, padding: 24, marginBottom: 16 }}>
            {[
              { label: 'Gross Revenue', value: calc.grossRevenue, color: '#10b981', prefix: '' },
              { label: 'COGS', value: calc.cogs, color: '#ef4444', prefix: '- ' },
              { label: 'Gross Profit', value: calc.grossProfit, color: '#06b6d4', prefix: '= ', border: true },
              { label: 'Operating Expenses', value: calc.opEx, color: '#ef4444', prefix: '- ' },
              { label: 'EBIT (Operating Income)', value: calc.ebit, color: calc.ebit >= 0 ? '#10b981' : '#ef4444', prefix: '= ', border: true },
              { label: 'Depreciation & Amortization', value: calc.da, color: '#f59e0b', prefix: '+ ' },
            ].map(row => (
              <div key={row.label} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '8px 0', ...(row.border ? { borderTop: '1px solid #2a2a35', paddingTop: 12 } : {}),
              }}>
                <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#6b6b80' }}>{row.prefix}{row.label}</span>
                <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 16, fontWeight: 700, color: row.color }}>{formatINR(Math.abs(row.value))}</span>
              </div>
            ))}
            {/* EBITDA */}
            <div style={{ borderTop: '2px solid #2a2a35', paddingTop: 16, marginTop: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#6b6b80' }}>= EBITDA</span>
                <span style={{ fontFamily: 'Syne, sans-serif', fontSize: 32, fontWeight: 800, color: calc.ebitda >= 0 ? '#10b981' : '#ef4444' }}>
                  {calc.ebitda < 0 ? '-' : ''}{formatINR(Math.abs(calc.ebitda))}
                </span>
              </div>
            </div>
            {/* Tax + Net Income */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0' }}>
              <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#6b6b80' }}>- Tax</span>
              <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 16, fontWeight: 700, color: '#ef4444' }}>{formatINR(calc.tax)}</span>
            </div>
            <div style={{ borderTop: '2px solid #2a2a35', paddingTop: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#6b6b80' }}>= Net Income</span>
                <span style={{ fontFamily: 'Syne, sans-serif', fontSize: 24, fontWeight: 800, color: calc.netIncome >= 0 ? '#10b981' : '#ef4444' }}>
                  {calc.netIncome < 0 ? '-' : ''}{formatINR(Math.abs(calc.netIncome))}
                </span>
              </div>
            </div>
          </div>

          {/* EBITDA Margin Gauge */}
          <div style={{ background: '#111114', border: '1px solid #1e1e24', borderRadius: 4, padding: 20, textAlign: 'center', marginBottom: 16 }}>
            <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 56, fontWeight: 800, color: calc.ebitdaMargin > 20 ? '#10b981' : calc.ebitdaMargin >= 0 ? '#f59e0b' : '#ef4444' }}>
              {calc.ebitdaMargin.toFixed(1)}%
            </div>
            <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, textTransform: 'uppercase', color: '#6b6b80', letterSpacing: 3, marginTop: 4 }}>EBITDA Margin</div>
            <div style={{ height: 8, background: '#1e1e24', borderRadius: 4, marginTop: 12 }}>
              <div style={{
                height: 8, borderRadius: 4, transition: 'width 0.3s',
                width: `${Math.min(Math.abs(calc.ebitdaMargin), 100)}%`,
                background: calc.ebitdaMargin >= 0 ? '#10b981' : '#ef4444',
              }} />
            </div>
          </div>

          {/* Scenarios */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            {(['conservative', 'base', 'optimistic'] as const).map(s => (
              <button key={s} onClick={() => applyScenario(s)} style={{
                flex: 1, fontFamily: 'JetBrains Mono, monospace', fontSize: 10, textTransform: 'uppercase',
                border: `1px solid ${scenario === s ? '#06b6d4' : '#2a2a35'}`,
                color: scenario === s ? '#06b6d4' : '#6b6b80',
                background: scenario === s ? 'rgba(6,182,212,0.08)' : 'transparent',
                padding: '10px 20px', borderRadius: 4, cursor: 'pointer',
              }}>
                {s}
              </button>
            ))}
          </div>
          <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 9, color: '#3a3a4a', marginBottom: 16 }}>
            Viewing: {scenario.charAt(0).toUpperCase() + scenario.slice(1)} Scenario
          </div>

          {/* Break-even */}
          <div style={{ background: '#111114', border: '1px solid #1e1e24', borderRadius: 4, padding: 20, marginBottom: 16 }}>
            <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, textTransform: 'uppercase', color: '#6b6b80', letterSpacing: 2, marginBottom: 12 }}>Break-Even Analysis</div>
            {calc.ebitda >= 0 ? (
              <div style={{ fontFamily: 'Instrument Sans, sans-serif', fontSize: 14, color: '#10b981' }}>
                You have crossed break-even. EBITDA positive at current revenue.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div>
                  <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 9, color: '#6b6b80', textTransform: 'uppercase' }}>Break-even MRR Required</div>
                  <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 24, fontWeight: 800, color: '#06b6d4' }}>{formatINR(calc.breakEvenMRR)}</div>
                </div>
                <div>
                  <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 9, color: '#6b6b80', textTransform: 'uppercase' }}>Current MRR Gap</div>
                  <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 24, fontWeight: 800, color: '#ef4444' }}>{formatINR(calc.mrrGap)}</div>
                </div>
                <div>
                  <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 9, color: '#6b6b80', textTransform: 'uppercase' }}>Months to Break-even (8% growth)</div>
                  <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 24, fontWeight: 800, color: '#f59e0b' }}>{calc.monthsToBreakEven} months</div>
                </div>
              </div>
            )}
          </div>

          {/* Cost Donut */}
          <div style={{ background: '#16161a', border: '1px solid #1e1e24', borderRadius: 4, padding: 24, marginBottom: 16 }}>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={costData} dataKey="value" innerRadius={50} outerRadius={80} paddingAngle={2}>
                  {costData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#111114', border: '1px solid #06b6d4', fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }}
                  formatter={(value: number) => formatINR(value)} />
                <Legend wrapperStyle={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* EBITDA Projection */}
          <div style={{ background: '#16161a', border: '1px solid #1e1e24', borderRadius: 4, padding: 24 }}>
            <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, textTransform: 'uppercase', color: '#6b6b80', letterSpacing: 2, marginBottom: 16 }}>
              EBITDA Trajectory — Next 12 Months
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={projectionData}>
                <CartesianGrid stroke="#1e1e24" />
                <XAxis dataKey="month" tick={{ fill: '#6b6b80', fontFamily: 'JetBrains Mono, monospace', fontSize: 9 }} />
                <YAxis tick={{ fill: '#6b6b80', fontFamily: 'JetBrains Mono, monospace', fontSize: 9 }}
                  tickFormatter={(v: number) => formatINR(v)} />
                <Tooltip contentStyle={{ background: '#111114', border: '1px solid #06b6d4', fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }}
                  formatter={(value: number) => formatINR(value)} />
                <ReferenceLine y={0} stroke="rgba(255,255,255,0.3)" />
                <Bar dataKey="ebitda" radius={[2, 2, 0, 0]}>
                  {projectionData.map((entry, i) => (
                    <Cell key={i} fill={entry.ebitda >= 0 ? '#10b981' : '#ef4444'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}
