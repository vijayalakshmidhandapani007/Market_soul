'use client'

export default function TopBanner() {
  return (
    <div
      style={{
        position: 'fixed', top: 0, left: 0, right: 0, height: 40, zIndex: 100,
        background: '#080808', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 24px', borderBottom: '1px solid #1e1e24',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div
          style={{
            width: 6, height: 6, borderRadius: '50%', background: '#10b981',
            animation: 'pulse-green 2s infinite',
          }}
        />
        <span
          style={{
            fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 3,
            color: '#10b981', textTransform: 'uppercase',
          }}
        >
          Simulation Active
        </span>
      </div>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#3a3a4a' }}>
        {'Simulation mode active — zero capital at risk. Deploy only when GO signal appears.'}
      </span>
    </div>
  )
}
