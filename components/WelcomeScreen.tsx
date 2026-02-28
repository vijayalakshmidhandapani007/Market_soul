'use client'

import { Activity, BarChart3, Shield } from 'lucide-react'

interface WelcomeScreenProps {
  onStart: () => void
}

export default function WelcomeScreen({ onStart }: WelcomeScreenProps) {
  return (
    <div
      style={{
        minHeight: 'calc(100vh - 40px)', background: '#09090b',
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', padding: '48px 24px',
      }}
    >
      {/* Animation placeholder */}
      <div
        style={{
          width: 600, maxWidth: '100%', height: 200, marginBottom: 48,
          background: '#111114', borderRadius: 4, border: '1px solid #1e1e24',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          overflow: 'hidden', position: 'relative',
        }}
      >
        <svg width="100%" height="100%" viewBox="0 0 600 200">
          <defs>
            <linearGradient id="coneGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.4" />
            </linearGradient>
          </defs>
          <path d="M 50,100 L 550,30 L 550,170 Z" fill="url(#coneGrad)" opacity="0.3">
            <animate attributeName="opacity" values="0;0.3;0.3" dur="5s" repeatCount="indefinite" />
          </path>
          <path d="M 50,100 L 550,60 L 550,140 Z" fill="none" stroke="#06b6d4" strokeWidth="1" opacity="0.5">
            <animate attributeName="opacity" values="0;0.5;0.5" dur="5s" repeatCount="indefinite" />
          </path>
          <line x1="50" y1="100" x2="550" y2="100" stroke="#06b6d4" strokeWidth="2" opacity="0.8">
            <animate attributeName="opacity" values="0;0.8;0.8" dur="5s" repeatCount="indefinite" />
          </line>
          <text x="420" y="55" fill="#6b6b80" fontFamily="var(--font-mono)" fontSize="10" opacity="0.6">P90</text>
          <text x="420" y="105" fill="#06b6d4" fontFamily="var(--font-mono)" fontSize="10">P50 24L</text>
          <text x="420" y="155" fill="#ef4444" fontFamily="var(--font-mono)" fontSize="10" opacity="0.6">P10</text>
          <text x="480" y="185" fill="#10b981" fontFamily="var(--font-heading)" fontSize="14" fontWeight="800">
            <animate attributeName="opacity" values="0;0;1;1" dur="5s" repeatCount="indefinite" />
            GO
          </text>
          <text x="250" y="185" fill="#3a3a4a" fontFamily="var(--font-mono)" fontSize="9">Survival 82%</text>
        </svg>
      </div>

      <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 56, fontWeight: 800, color: '#e8e8f0', textAlign: 'center', marginBottom: 16, letterSpacing: '-0.04em' }}>
        Test your strategy here.
        <br />
        <span style={{ color: '#3a3a4a' }}>Not in the market.</span>
      </h1>

      <p style={{ fontFamily: 'var(--font-sans)', fontSize: 20, color: '#7a7a90', textAlign: 'center', maxWidth: 600, marginBottom: 48, fontWeight: 300 }}>
        Enter your financials once. Run infinite simulations. Deploy only when your signal says GO.
      </p>

      <div style={{ display: 'flex', gap: 40, marginBottom: 48, flexWrap: 'wrap', justifyContent: 'center' }}>
        {[
          { icon: <BarChart3 size={24} color="#06b6d4" />, text: 'Every competitor tool measures what already happened.' },
          { icon: <Activity size={24} color="#f59e0b" />, text: 'You are about to make a decision that cannot be undone.' },
          { icon: <Shield size={24} color="#10b981" />, text: 'MARKETSOUL simulates the outcome before you commit.' },
        ].map((col, i) => (
          <div key={i} style={{ width: 280, textAlign: 'center' }}>
            <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'center' }}>{col.icon}</div>
            <p style={{ fontFamily: 'var(--font-sans)', fontSize: 16, color: '#7a7a90', lineHeight: 1.6, fontWeight: 300 }}>{col.text}</p>
          </div>
        ))}
      </div>

      <div
        style={{
          background: '#111114', border: '1px solid #2a2a35', padding: 24,
          maxWidth: 600, borderRadius: 4, marginBottom: 48, textAlign: 'center',
        }}
      >
        <p style={{ fontFamily: 'var(--font-sans)', fontSize: 20, color: '#6b6b80', fontStyle: 'italic', fontWeight: 300, lineHeight: 1.6 }}>
          {'The last time you made a major financial decision — what did you simulate it against?'}
        </p>
      </div>

      <button
        onClick={onStart}
        style={{
          fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 16,
          padding: '16px 48px', background: '#10b981', color: '#000000',
          border: 'none', borderRadius: 4, cursor: 'pointer',
          transition: 'transform 0.2s, box-shadow 0.2s',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 4px 20px rgba(16,185,129,0.3)' }}
        onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none' }}
      >
        Start Simulation
      </button>
    </div>
  )
}
