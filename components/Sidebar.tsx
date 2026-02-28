'use client'

const navItems = [
  { id: 'financialHealth', num: '01', label: 'Financial Health' },
  { id: 'revenueSimulation', num: '02', label: 'Revenue Simulation' },
  { id: 'capitalOptimizer', num: '03', label: 'Capital Optimizer' },
  { id: 'shockTesting', num: '04', label: 'Shock Testing' },
  { id: 'vcFundability', num: '05', label: 'VC Fundability' },
  { id: 'strategyReport', num: '06', label: 'Strategy Report' },
  { id: 'yoyGrowth', num: '07', label: 'YoY Growth Tracker' },
  { id: 'ebitdaCalculator', num: '08', label: 'EBITDA Calculator' },
]

interface SidebarProps {
  activeModule: string
  onNavigate: (id: string) => void
}

export default function Sidebar({ activeModule, onNavigate }: SidebarProps) {
  return (
    <div
      style={{
        position: 'fixed', left: 0, top: 40, width: 240,
        height: 'calc(100vh - 40px)', background: '#080808',
        borderRight: '1px solid #1e1e24', display: 'flex', flexDirection: 'column',
        zIndex: 90,
      }}
    >
      <div style={{ padding: 24 }}>
        <div style={{ fontFamily: 'var(--font-heading)', fontSize: 18, fontWeight: 800, color: '#e8e8f0', letterSpacing: '-0.04em' }}>
          MARKETSOUL<sup style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: '#3a3a4a' }}>TM</sup>
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#6b6b80', letterSpacing: 2, marginTop: 4 }}>
          Behavioral Market Simulator
        </div>
      </div>

      <nav style={{ flex: 1, padding: '16px 0', overflowY: 'auto' }}>
        {navItems.map((item) => {
          const active = activeModule === item.id
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              style={{
                width: '100%', height: 48, padding: '0 20px',
                display: 'flex', alignItems: 'center', gap: 12,
                background: active ? 'rgba(6,182,212,0.06)' : 'transparent',
                color: active ? '#06b6d4' : '#6b6b80',
                fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 2,
                textTransform: 'uppercase',
                borderTop: 'none', borderBottom: 'none', borderRight: 'none',
                borderLeft: active ? '2px solid #06b6d4' : '2px solid transparent',
                cursor: 'pointer', textAlign: 'left',
                transition: 'all 0.2s',
              }}
            >
              <span style={{ opacity: 0.5 }}>{item.num}</span>
              {item.label}
            </button>
          )
        })}
      </nav>

      <div style={{ padding: '16px 20px', borderTop: '1px solid #1e1e24' }}>
        <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#3a3a4a', lineHeight: 1.5 }}>
          All calculations run locally in your browser. Your data never leaves this device.
        </p>
      </div>
    </div>
  )
}
