'use client'

/* MARKETSOUL — Behavioral Market Simulator */
import { useState, useCallback } from 'react'
import { SimulationProvider, useSimulation } from '@/lib/SimulationContext'
import TopBanner from '@/components/TopBanner'
import Sidebar from '@/components/Sidebar'
import WelcomeScreen from '@/components/WelcomeScreen'
import ToastContainer, { showToast } from '@/components/Toast'
import FinancialHealth from '@/components/modules/FinancialHealth'
import RevenueSimulation from '@/components/modules/RevenueSimulation'
import CapitalOptimizer from '@/components/modules/CapitalOptimizer'
import ShockTesting from '@/components/modules/ShockTesting'
import VCFundability from '@/components/modules/VCFundability'
import StrategyReport from '@/components/modules/StrategyReport'
import YoYGrowth from '@/components/modules/YoYGrowth'
import EbitdaCalculator from '@/components/modules/EbitdaCalculator'

function AppContent() {
  const { state } = useSimulation()
  const [activeModule, setActiveModule] = useState('welcome')

  const handleNavigate = useCallback((id: string) => {
    if (state.mrr === 0 && id !== 'financialHealth' && activeModule === 'welcome') {
      showToast('Please enter your financial data first in the Financial Health module.', '#f59e0b')
      return
    }
    setActiveModule(id)
  }, [state.mrr, activeModule])

  const handleStart = useCallback(() => {
    setActiveModule('financialHealth')
  }, [])

  const renderModule = () => {
    switch (activeModule) {
      case 'welcome': return <WelcomeScreen onStart={handleStart} />
      case 'financialHealth': return <FinancialHealth />
      case 'revenueSimulation': return <RevenueSimulation />
      case 'capitalOptimizer': return <CapitalOptimizer />
      case 'shockTesting': return <ShockTesting />
      case 'vcFundability': return <VCFundability />
      case 'strategyReport': return <StrategyReport />
      case 'yoyGrowth': return <YoYGrowth />
      case 'ebitdaCalculator': return <EbitdaCalculator />
      default: return <WelcomeScreen onStart={handleStart} />
    }
  }

  return (
    <div style={{ background: '#09090b', minHeight: '100vh' }}>
      <TopBanner />
      {activeModule !== 'welcome' && (
        <Sidebar activeModule={activeModule} onNavigate={handleNavigate} />
      )}
      <main
        style={{
          marginTop: 40,
          marginLeft: activeModule !== 'welcome' ? 240 : 0,
          minHeight: 'calc(100vh - 40px)',
          overflowY: 'auto',
          transition: 'margin-left 0.3s',
        }}
      >
        {renderModule()}
      </main>
      <ToastContainer />
    </div>
  )
}

export default function Page() {
  return (
    <SimulationProvider>
      <AppContent />
    </SimulationProvider>
  )
}
