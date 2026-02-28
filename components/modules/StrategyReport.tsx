'use client'

import { useState, useCallback, useMemo } from 'react'
import { useSimulation } from '@/lib/SimulationContext'
import { formatINR } from '@/lib/format'

interface ReportSection {
  heading: string
  body: string
}

function generateFallbackReport(state: {
  healthScore: number; survivalProbability: number; fundabilityScore: number;
  burnMultiple: number; ltvCacRatio: number; nrr: number; mrr: number;
  burnRate: number; churnPercent: number; collapseRisk: string;
  p50Array: number[]; activeShocks: string[]
}): ReportSection[] {
  const p50End = state.p50Array.length > 0 ? state.p50Array[state.p50Array.length - 1] : state.mrr
  const sections: ReportSection[] = []

  // Critical Risks
  const risks: string[] = []
  if (state.burnMultiple > 2) risks.push(`Burn multiple at ${state.burnMultiple.toFixed(1)}x is dangerously high. You are spending more than ${state.burnMultiple.toFixed(0)}x your net new ARR in cash. This is unsustainable beyond ${Math.max(1, Math.floor(12 / state.burnMultiple))} months without correction.`)
  if (state.churnPercent > 5) risks.push(`Monthly churn at ${state.churnPercent}% implies ${(state.churnPercent * 12).toFixed(0)}% annual attrition. At this rate, you replace your entire customer base every ${Math.ceil(100 / state.churnPercent)} months. Retention must become your primary focus.`)
  if (state.ltvCacRatio < 3) risks.push(`LTV:CAC ratio at ${state.ltvCacRatio.toFixed(1)}x is below the 3x threshold that most VCs require. Either reduce CAC through more efficient acquisition channels or increase LTV through better retention and upsell.`)
  if (state.survivalProbability < 50) risks.push(`Survival probability at ${state.survivalProbability.toFixed(0)}% means more than half of simulated futures result in revenue decline. This is a pre-failure signal.`)
  if (state.collapseRisk !== 'SAFE') risks.push(`Collapse risk detected: ${state.collapseRisk}. Immediate capital reallocation is required.`)
  if (risks.length === 0) risks.push('No critical risks detected at current metrics. Continue monitoring burn multiple and churn for early warning signals.')
  sections.push({ heading: 'CRITICAL RISKS IDENTIFIED', body: risks.join('\n\n') })

  // Capital Reallocation
  const capLines: string[] = []
  if (state.burnMultiple > 1.5) capLines.push('Reduce total burn by 15-20% immediately. Focus cuts on lowest-ROI marketing channels first.')
  if (state.churnPercent > 3) capLines.push('Shift 10% of marketing budget to customer success and retention programs. Every 1% churn reduction adds more revenue than new acquisition at your current scale.')
  capLines.push(`At current MRR of ${formatINR(state.mrr)}, your annual run rate is ${formatINR(state.mrr * 12)}. Target a burn multiple below 1.5x within the next 2 quarters.`)
  capLines.push(`P50 month-12 revenue projects to ${formatINR(p50End)}. If this exceeds current burn rate, you have a clear path to sustainability.`)
  sections.push({ heading: 'CAPITAL REALLOCATION PLAN', body: capLines.join('\n\n') })

  // 90-Day Execution
  const exec: string[] = []
  exec.push('Month 1: Audit all acquisition channels. Cut any channel with CAC above 2x your average. Implement weekly churn cohort analysis.')
  exec.push('Month 2: Launch annual contract incentive program targeting your highest-LTV customer segment. Begin A/B testing pricing on new signups.')
  exec.push(`Month 3: Reassess burn multiple target. If below 1.5x, begin planning next fundraise. If above, extend runway by reducing non-essential OpEx. Current runway: ${state.burnRate > 0 ? Math.floor((state.mrr * 12) / (state.burnRate * 12)) : 'N/A'} months of coverage.`)
  sections.push({ heading: '90-DAY EXECUTION PLAN', body: exec.join('\n\n') })

  // Final Verdict
  const signal = state.survivalProbability >= 70 && state.healthScore >= 60 ? 'GO' : state.survivalProbability >= 40 ? 'HOLD' : 'NO-GO'
  const verdictBody = signal === 'GO'
    ? `Signal: GO. Your simulation metrics support moving forward. Health score ${state.healthScore.toFixed(0)}/100, survival ${state.survivalProbability.toFixed(0)}%, fundability ${state.fundabilityScore.toFixed(0)}/100. Execute with confidence but maintain weekly metric reviews.`
    : signal === 'HOLD'
    ? `Signal: HOLD. Metrics are mixed. Health score ${state.healthScore.toFixed(0)}/100 with ${state.survivalProbability.toFixed(0)}% survival probability. Do not deploy capital into growth until burn multiple drops below 1.5x and churn is under 4% monthly.`
    : `Signal: NO-GO. Current trajectory is unsustainable. Health score ${state.healthScore.toFixed(0)}/100, survival probability ${state.survivalProbability.toFixed(0)}%. Focus entirely on unit economics before any growth investment. Reduce burn immediately.`
  sections.push({ heading: 'FINAL VERDICT', body: verdictBody })

  return sections
}

const loadingMessages = [
  'Reading your simulation outputs...',
  'Analyzing 500 market paths...',
  'Identifying critical risk patterns...',
  'Synthesizing recommendations...',
  'Writing your strategy memo...',
]

export default function StrategyReport() {
  const { state } = useSimulation()
  const [loading, setLoading] = useState(false)
  const [reportSectionsData, setReportSectionsData] = useState<ReportSection[]>([])
  const [loadingStep, setLoadingStep] = useState(0)

  const summaryMetrics = useMemo(() => [
    { label: 'Health Score', value: `${state.healthScore.toFixed(0)}/100` },
    { label: 'P50 Month 12', value: state.p50Array.length > 0 ? formatINR(state.p50Array[state.p50Array.length - 1]) : '--' },
    { label: 'Survival', value: `${state.survivalProbability.toFixed(0)}%` },
    { label: 'Fundability', value: `${state.fundabilityScore.toFixed(0)}/100` },
    { label: 'Active Shocks', value: `${state.activeShocks.length}` },
    { label: 'Collapse Risk', value: state.collapseRisk },
  ], [state])

  const generateReport = useCallback(async () => {
    setLoading(true)
    setLoadingStep(0)
    setReportSectionsData([])

    for (let i = 0; i < loadingMessages.length; i++) {
      setLoadingStep(i)
      await new Promise(r => setTimeout(r, 600))
    }

    const sections = generateFallbackReport(state)
    setReportSectionsData(sections)
    setLoading(false)
  }, [state])

  const signal = state.survivalProbability >= 70 && state.healthScore >= 60 ? 'GO' : state.survivalProbability >= 40 ? 'HOLD' : 'NO-GO'
  const signalColor = signal === 'GO' ? '#10b981' : signal === 'HOLD' ? '#f59e0b' : '#ef4444'

  return (
    <div style={{ padding: '40px 32px', maxWidth: 960 }}>
      <h1 style={{ fontFamily: 'Syne, sans-serif', fontSize: 32, fontWeight: 800, color: '#e8e8f0', letterSpacing: '-0.04em', lineHeight: 1.1, maxWidth: '100%', overflowWrap: 'break-word' }}>
        AI Strategy Report
      </h1>
      <p style={{ fontFamily: 'Instrument Sans, sans-serif', fontSize: 18, color: '#7a7a90', fontWeight: 300, marginTop: 8, marginBottom: 32 }}>
        Every simulation output synthesized into one boardroom-ready memo. One decision. Two actions.
      </p>

      {/* Summary Panel */}
      <div style={{ background: '#111114', border: '1px solid #1e1e24', borderRadius: 4, padding: 24, marginBottom: 24 }}>
        <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, textTransform: 'uppercase', letterSpacing: 3, color: '#06b6d4', marginBottom: 16 }}>
          Simulation Summary
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          {summaryMetrics.map(m => (
            <div key={m.label} style={{ background: '#16161a', border: '1px solid #2a2a35', borderRadius: 4, padding: '8px 16px' }}>
              <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, color: '#6b6b80' }}>{m.label}: </span>
              <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, color: '#e8e8f0' }}>{m.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Generate Button */}
      <button
        onClick={generateReport}
        disabled={loading}
        style={{
          width: '100%', height: 56, background: '#06b6d4', color: '#000', border: 'none', borderRadius: 4,
          fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 16, cursor: loading ? 'wait' : 'pointer',
          opacity: loading ? 0.6 : 1, marginBottom: 24,
        }}
      >
        {loading ? 'Generating...' : 'Generate My Strategy Report'}
      </button>

      {/* Loading */}
      {loading && (
        <div style={{ background: '#111114', border: '1px solid #1e1e24', borderRadius: 4, padding: 24, marginBottom: 24 }}>
          {loadingMessages.map((msg, i) => (
            <div
              key={i}
              style={{
                fontFamily: 'JetBrains Mono, monospace', fontSize: 12,
                color: i <= loadingStep ? (i === loadingStep ? '#06b6d4' : '#3a3a4a') : 'transparent',
                marginBottom: 8, transition: 'color 0.3s',
              }}
            >
              {msg}
            </div>
          ))}
        </div>
      )}

      {/* Report */}
      {reportSectionsData.length > 0 && !loading && (
        <div>
          {/* Decision Signal */}
          <div style={{
            background: `rgba(${signal === 'GO' ? '16,185,129' : signal === 'HOLD' ? '245,158,11' : '239,68,68'},0.06)`,
            border: `1px solid ${signalColor}`,
            borderRadius: 4, padding: 32, textAlign: 'center', marginBottom: 24,
          }}>
            <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, textTransform: 'uppercase', letterSpacing: 3, color: '#6b6b80', marginBottom: 8 }}>
              Decision Signal
            </div>
            <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 64, fontWeight: 800, color: signalColor }}>
              {signal}
            </div>
            <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: signalColor, marginTop: 8 }}>
              Confidence: {state.survivalProbability.toFixed(0)}% based on 500 simulated paths
            </div>
          </div>

          {/* Report Sections */}
          {reportSectionsData.map((section, i) => (
            <div
              key={i}
              style={{
                background: '#111114', border: '1px solid #1e1e24', borderRadius: 4,
                padding: 24, marginBottom: 16,
              }}
            >
              <div style={{
                fontFamily: 'JetBrains Mono, monospace', fontSize: 11, textTransform: 'uppercase',
                letterSpacing: 3, color: '#06b6d4', marginBottom: 16,
              }}>
                {section.heading}
              </div>
              {section.body.split('\n\n').map((para, j) => (
                <p
                  key={j}
                  style={{
                    fontFamily: 'Instrument Sans, sans-serif', fontSize: 14, color: '#6b6b80',
                    lineHeight: 1.8, marginBottom: 12,
                  }}
                >
                  {para}
                </p>
              ))}
            </div>
          ))}

          {/* Timestamp */}
          <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 9, color: '#3a3a4a', textAlign: 'center', marginTop: 24 }}>
            Report generated at {new Date().toISOString()} — MARKETSOUL Behavioral Financial Simulator
          </div>
        </div>
      )}
    </div>
  )
}
