'use client'

import { useState, useMemo, useRef, useCallback } from 'react'
import { useSimulation } from '@/lib/SimulationContext'
import { simulateCompetitorReaction, type CompetitorReaction } from '@/lib/CompetitiveEngine'

const shockCards = [
  { id: 'competitor', color: '#ef4444', title: 'Competitor Raises 500Cr', description: 'A well-funded competitor enters aggressive pricing war. Acquisition costs spike. Conversion drops.', impact: 'Survival -24 pts', survivalDelta: -24, revenueMult: 0.72, churnDelta: 1.8 },
  { id: 'rbi', color: '#f97316', title: 'RBI Rate Hike 200bps', description: 'Rising rates tighten consumer credit. Discretionary spending contracts.', impact: 'Revenue cone shifts down 15%', survivalDelta: -14, revenueMult: 0.85, churnDelta: 0 },
  { id: 'vcDry', color: '#ef4444', title: 'VC Funding Dries 60%', description: 'Market correction freezes institutional capital. Next raise becomes uncertain.', impact: 'Runway compresses severely', survivalDelta: -31, revenueMult: 1, churnDelta: 0 },
  { id: 'regulatory', color: '#8b5cf6', title: 'Regulatory Crackdown', description: 'New compliance requirements increase costs. Product changes required.', impact: 'Immediate revenue hit', survivalDelta: -18, revenueMult: 0.78, churnDelta: 0 },
  { id: 'inr', color: '#f59e0b', title: 'INR Depreciation Spike', description: 'Currency shock increases infrastructure and tool costs.', impact: 'Burn increases 18-25%', survivalDelta: -12, revenueMult: 0.9, churnDelta: 0.5 },
  { id: 'talent', color: '#06b6d4', title: 'Talent War Escalation', description: 'Key engineers poached. Hiring costs spike across market.', impact: 'Burn spikes, velocity drops', survivalDelta: -16, revenueMult: 0.92, churnDelta: 0.3 },
]

const hedgeRecommendations: Record<string, string> = {
  competitor: 'Accelerate product differentiation and lock in annual contracts immediately to reduce churn exposure. Pre-negotiate 12-month deals with top 20% of revenue.',
  rbi: 'Shift customer acquisition to lower-CAC organic channels. Pause paid acquisition until conversion rates stabilize in the new rate environment.',
  vcDry: 'Extend runway by 20% through a non-headcount cost audit. Identify and cut the 3 lowest-ROI spend categories within 30 days.',
  regulatory: 'Allocate 15% of ops budget to compliance immediately. Engage legal counsel to assess exposure and timeline.',
  inr: 'Audit all USD-denominated tool and infrastructure costs. Renegotiate to INR contracts or find local alternatives within 60 days.',
  talent: 'Implement retention bonuses for top 10% of engineers immediately. Freeze new headcount and protect current team velocity.',
}

export default function ShockTesting() {
  const { state, dispatch } = useSimulation()
  const [activeShocks, setActiveShocks] = useState<string[]>([])
  const [compoundMode, setCompoundMode] = useState(false)
  const [campaignType, setCampaignType] = useState('Price Cut')
  const [budgetLevel, setBudgetLevel] = useState(5)
  const [marketPosition, setMarketPosition] = useState('Challenger')
  const [competitorResults, setCompetitorResults] = useState<CompetitorReaction[]>([])

  const baselineRef = useRef({ survival: state.survivalProbability, p50m12: state.p50Array[11] || 0, runway: state.runwayMonths, health: state.healthScore })

  const toggleShock = useCallback((id: string) => {
    setActiveShocks((prev) => {
      if (prev.length === 0) {
        baselineRef.current = { survival: state.survivalProbability, p50m12: state.p50Array[11] || 0, runway: state.runwayMonths, health: state.healthScore }
      }
      const next = prev.includes(id) ? prev.filter((s) => s !== id) : (compoundMode ? [...prev, id] : [id])
      dispatch({ type: 'SET_SHOCKS', payload: next })
      dispatch({ type: 'SET_COMPOUND_SHOCKS', payload: next.length > 1 })
      return next
    })
  }, [compoundMode, state.survivalProbability, state.p50Array, state.runwayMonths, state.healthScore, dispatch])

  const shockedMetrics = useMemo(() => {
    const active = shockCards.filter((s) => activeShocks.includes(s.id))
    const totalSurvivalDelta = active.reduce((s, a) => s + a.survivalDelta, 0)
    const combinedRevMult = active.reduce((m, a) => m * a.revenueMult, 1)
    const shockedSurvival = Math.max(0, (state.survivalProbability || 50) + totalSurvivalDelta)
    const shockedP50 = (state.p50Array[11] || state.mrr) * combinedRevMult
    return { shockedSurvival, shockedP50, totalSurvivalDelta, combinedRevMult }
  }, [activeShocks, state.survivalProbability, state.p50Array, state.mrr])

  const handleCompetitorSim = useCallback(() => {
    const results = simulateCompetitorReaction(campaignType, budgetLevel, marketPosition, budgetLevel / 10)
    setCompetitorResults(results)
    dispatch({ type: 'SET_COMPETITOR_REACTIONS', payload: results })
  }, [campaignType, budgetLevel, marketPosition, dispatch])

  return (
    <div style={{ padding: 32, maxWidth: 1200 }}>
      <h2 className="module-heading">Market Shock Stress Tester</h2>
      <p className="module-subheading">The market will not behave. Test every scenario before it happens to you.</p>
      <p style={{ fontFamily: 'var(--font-sans)', fontSize: 14, color: '#7a7a90', marginBottom: 24 }}>
        Select any shock to re-run your simulation under that condition. Watch your revenue cone, survival probability, and health score change in real time.
      </p>

      {/* Compound toggle */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button
          onClick={() => setCompoundMode(!compoundMode)}
          style={{
            fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 2, textTransform: 'uppercase',
            padding: '8px 16px', borderRadius: 4, cursor: 'pointer',
            background: compoundMode ? 'rgba(239,68,68,0.08)' : 'transparent',
            border: `1px solid ${compoundMode ? '#ef4444' : '#2a2a35'}`,
            color: compoundMode ? '#ef4444' : '#6b6b80',
          }}
        >
          Compound Shocks: {compoundMode ? 'ON' : 'OFF'}
        </button>
      </div>

      {/* Shock cards grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
        {shockCards.map((shock) => {
          const active = activeShocks.includes(shock.id)
          return (
            <div
              key={shock.id}
              onClick={() => toggleShock(shock.id)}
              style={{
                background: '#111114', border: `1px solid ${shock.color}`,
                padding: 24, borderRadius: 4, cursor: 'pointer',
                transition: 'border-color 0.2s, box-shadow 0.2s',
                boxShadow: active ? `0 0 20px ${shock.color}30` : 'none',
                opacity: active ? 1 : 0.7,
              }}
            >
              <div style={{ fontFamily: 'var(--font-heading)', fontSize: 16, fontWeight: 700, color: '#e8e8f0', marginBottom: 8 }}>{shock.title}</div>
              <p style={{ fontFamily: 'var(--font-sans)', fontSize: 15, color: '#7a7a90', lineHeight: 1.5, marginBottom: 8 }}>{shock.description}</p>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: shock.color }}>{shock.impact}</span>
            </div>
          )
        })}
      </div>

      {/* Before/After comparison */}
      {activeShocks.length > 0 && (
        <>
          <div className="section-heading">IMPACT vs BASELINE</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 24 }}>
            {[
              { label: 'Survival', old: baselineRef.current.survival, new: shockedMetrics.shockedSurvival, suffix: '%' },
              { label: 'P50 M12', old: baselineRef.current.p50m12, new: shockedMetrics.shockedP50, isCurrency: true },
              { label: 'Runway', old: baselineRef.current.runway, new: Math.max(0, baselineRef.current.runway + shockedMetrics.totalSurvivalDelta * 0.1), suffix: 'mo' },
              { label: 'Health', old: baselineRef.current.health, new: Math.max(0, baselineRef.current.health + shockedMetrics.totalSurvivalDelta * 0.5), suffix: '/100' },
            ].map((m) => {
              const delta = m.new - m.old
              const worse = delta < 0
              return (
                <div key={m.label} style={{ background: '#111114', border: '1px solid #1e1e24', padding: 16, borderRadius: 4 }}>
                  <div className="metric-label" style={{ marginBottom: 8 }}>{m.label}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: '#3a3a4a', textDecoration: 'line-through' }}>{m.old.toFixed(0)}{m.suffix || ''}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: '#2a2a35' }}>{'\u2192'}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: worse ? '#ef4444' : '#10b981' }}>{m.new.toFixed(0)}{m.suffix || ''}</span>
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: worse ? '#ef4444' : '#10b981', marginTop: 4 }}>
                    {delta >= 0 ? '+' : ''}{delta.toFixed(1)} pts
                  </div>
                </div>
              )
            })}
          </div>

          {/* Hedge recommendations */}
          {activeShocks.map((id) => {
            const shock = shockCards.find((s) => s.id === id)!
            const recoveryMonths = Math.ceil(Math.abs(shock.survivalDelta) / 4)
            return (
              <div key={id}>
                <div style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)', padding: 16, borderRadius: 4, marginTop: 8 }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#10b981', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 8 }}>HEDGE RECOMMENDATION</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#e8e8f0', marginBottom: 6 }}>{shock.title}</div>
                  <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: '#7a7a90', lineHeight: 1.6 }}>{hedgeRecommendations[id]}</p>
                </div>
                {/* Recovery estimate */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8, marginBottom: 16 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6b6b80' }}>
                    Estimated recovery time if hedge implemented: {recoveryMonths} months
                  </span>
                  <div style={{ width: 200, height: 3, background: '#1e1e24', borderRadius: 2, overflow: 'hidden' }}>
                    <div style={{
                      width: `${(recoveryMonths / 12) * 100}%`, height: '100%', borderRadius: 2,
                      background: recoveryMonths < 3 ? '#10b981' : recoveryMonths <= 6 ? '#f59e0b' : '#ef4444',
                    }} />
                  </div>
                </div>
              </div>
            )
          })}
        </>
      )}

      {/* Compound shock matrix */}
      {compoundMode && activeShocks.length > 1 && (
        <div style={{ background: '#111114', border: '1px solid #ef4444', padding: 20, borderRadius: 4, marginBottom: 24 }}>
          <div className="section-heading" style={{ color: '#ef4444' }}>COMPOUND SHOCK RISK MATRIX</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#e8e8f0' }}>
              {activeShocks.map((id) => shockCards.find((s) => s.id === id)?.title).join(' + ')}
            </span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#ef4444' }}>
              {shockedMetrics.totalSurvivalDelta}%
            </span>
            <span style={{
              fontFamily: 'var(--font-mono)', fontSize: 11,
              color: Math.abs(shockedMetrics.totalSurvivalDelta) > 40 ? '#ef4444' : Math.abs(shockedMetrics.totalSurvivalDelta) > 20 ? '#f59e0b' : '#f59e0b',
            }}>
              {Math.abs(shockedMetrics.totalSurvivalDelta) > 40 ? 'EXTREME' : Math.abs(shockedMetrics.totalSurvivalDelta) > 20 ? 'HIGH' : 'MODERATE'}
            </span>
          </div>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: '#ef4444', marginTop: 12 }}>
            Compound shocks create non-linear risk. Real market conditions rarely isolate single factors. This combination represents a severe downside scenario.
          </p>
        </div>
      )}

      {/* Competitive Reaction Simulator */}
      <div style={{ marginTop: 32 }}>
        <div className="section-heading" style={{ color: '#8b5cf6' }}>COMPETITIVE REACTION SIMULATOR</div>
        <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
          <select value={campaignType} onChange={(e) => setCampaignType(e.target.value)} style={{ background: '#111114', border: '1px solid #1e1e24', color: '#e8e8f0', padding: '10px 16px', fontFamily: 'var(--font-mono)', fontSize: 12, borderRadius: 4 }}>
            {['Price Cut', 'Feature Launch', 'Market Expansion', 'Brand Push'].map((o) => <option key={o}>{o}</option>)}
          </select>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <label className="metric-label">Budget Level</label>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#06b6d4' }}>{budgetLevel}</span>
            </div>
            <input type="range" min={1} max={10} value={budgetLevel} onChange={(e) => setBudgetLevel(Number(e.target.value))} style={{ width: '100%', accentColor: '#8b5cf6' }} />
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            {['Leader', 'Challenger'].map((p) => (
              <button key={p} onClick={() => setMarketPosition(p)} style={{
                padding: '8px 16px', fontFamily: 'var(--font-mono)', fontSize: 10, textTransform: 'uppercase',
                background: marketPosition === p ? 'rgba(139,92,246,0.08)' : 'transparent',
                border: `1px solid ${marketPosition === p ? '#8b5cf6' : '#1e1e24'}`,
                color: marketPosition === p ? '#8b5cf6' : '#6b6b80', borderRadius: 4, cursor: 'pointer',
              }}>{p}</button>
            ))}
          </div>
        </div>

        <button onClick={handleCompetitorSim} style={{
          width: '100%', padding: 12, border: '1px solid #8b5cf6', background: 'rgba(139,92,246,0.08)',
          color: '#8b5cf6', fontFamily: 'var(--font-mono)', fontSize: 11, textTransform: 'uppercase', borderRadius: 4, cursor: 'pointer', marginBottom: 16,
        }}>
          Simulate Competitor Reactions
        </button>

        {/* Results */}
        {competitorResults.length > 0 && (
          <div className="animate-fadeIn">
            {competitorResults.map((cr, i) => (
              <div key={i} style={{ padding: '16px 0', borderBottom: '1px solid #1e1e24' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                  <span style={{ fontFamily: 'var(--font-heading)', fontSize: 16, fontWeight: 700, color: '#e8e8f0' }}>{cr.competitorName}</span>
                  <span style={{
                    fontFamily: 'var(--font-mono)', fontSize: 9, padding: '2px 8px', borderRadius: 2,
                    background: cr.reacts ? 'rgba(239,68,68,0.1)' : 'transparent',
                    border: `1px solid ${cr.reacts ? '#ef4444' : '#2a2a35'}`,
                    color: cr.reacts ? '#ef4444' : '#3a3a4a',
                  }}>
                    {cr.reacts ? 'REACTS' : 'SILENT'}
                  </span>
                </div>
                <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: '#7a7a90', marginBottom: 8 }}>{cr.predictedMove}</p>
                {cr.reacts && (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, background: 'rgba(239,68,68,0.1)', border: '1px solid #ef4444', color: '#ef4444', padding: '2px 8px', borderRadius: 2 }}>
                      {(cr.revenueImpact * 100).toFixed(1)}%
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, background: 'rgba(245,158,11,0.1)', border: '1px solid #f59e0b', color: '#f59e0b', padding: '2px 8px', borderRadius: 2 }}>
                      +{(cr.cacImpact * 100).toFixed(1)}% CAC
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#6b6b80' }}>Reaction in {cr.timelineMonths} months</span>
                  </div>
                )}
              </div>
            ))}

            <div style={{ background: '#16161a', border: '1px solid #1e1e24', padding: 16, borderRadius: 4, marginTop: 16, display: 'flex', gap: 32 }}>
              <div>
                <div className="metric-label" style={{ marginBottom: 4 }}>Worst Case Revenue Impact</div>
                <div style={{ fontFamily: 'var(--font-heading)', fontSize: 24, fontWeight: 800, color: '#ef4444' }}>
                  {(competitorResults.filter((c) => c.reacts).reduce((s, c) => s + c.revenueImpact, 0) * 100).toFixed(1)}%
                </div>
              </div>
              <div>
                <div className="metric-label" style={{ marginBottom: 4 }}>Estimated CAC Surge</div>
                <div style={{ fontFamily: 'var(--font-heading)', fontSize: 24, fontWeight: 800, color: '#f59e0b' }}>
                  +{(Math.max(...competitorResults.filter((c) => c.reacts).map((c) => c.cacImpact), 0) * 100).toFixed(1)}%
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
