'use client'

import React, { createContext, useContext, useReducer, useRef, useEffect } from 'react'
import { MarketAgent } from './MarketAgent'
import { MarketLearner } from './MarketLearner'
import type { CompetitorReaction } from './CompetitiveEngine'
import type { PersonaSegment } from './PersonaGenerator'

export interface CapitalAllocation {
  product: number
  sales: number
  marketing: number
  ops: number
  hiring: number
}

export interface SimulationState {
  mrr: number
  burnRate: number
  cac: number
  ltv: number
  churnPercent: number
  runwayMonths: number
  growthVariance: number
  churnVariance: number
  expansionRate: number
  p10Array: number[]
  p50Array: number[]
  p90Array: number[]
  survivalProbability: number
  healthScore: number
  fundabilityScore: number
  burnMultiple: number
  ltvCacRatio: number
  nrr: number
  activeShocks: string[]
  shockIntensity: number
  compoundShocks: boolean
  capitalAllocation: CapitalAllocation
  collapseRisk: string
  decisionSignal: string
  confidence: number
  selectedSector: string
  emotionalProfile: null | {
    trust: number; excitement: number; fear: number; desire: number; resistance: number;
    dominantEmotion: string; emotionalConversionLift: number;
  }
  competitorReactions: CompetitorReaction[]
  marketIntelligence: null | {
    bestAction: { action: string; confidence: number }
    confidence: number
    learnedInsight: string
    weights: { growthWeight: number; retentionWeight: number; acquisitionWeight: number }
    historyLength: number
  }
  personas: PersonaSegment[]
  yoyData: { year: string; mrr: number; arr: number; customers: number; cac: number; ltv: number; churnPercent: number }[]
}

const initialState: SimulationState = {
  mrr: 0, burnRate: 0, cac: 0, ltv: 0, churnPercent: 0, runwayMonths: 0,
  growthVariance: 20, churnVariance: 10, expansionRate: 5,
  p10Array: [], p50Array: [], p90Array: [],
  survivalProbability: 0, healthScore: 0, fundabilityScore: 0,
  burnMultiple: 0, ltvCacRatio: 0, nrr: 0,
  activeShocks: [], shockIntensity: 100, compoundShocks: false,
  capitalAllocation: { product: 25, sales: 20, marketing: 25, ops: 15, hiring: 15 },
  collapseRisk: 'SAFE', decisionSignal: '', confidence: 0,
  selectedSector: 'Fintech',
  emotionalProfile: null,
  competitorReactions: [],
  marketIntelligence: null,
  personas: [],
  yoyData: [],
}

type Action = { type: string; payload?: unknown }

function reducer(state: SimulationState, action: Action): SimulationState {
  switch (action.type) {
    case 'SET_FIELD':
      return { ...state, ...(action.payload as Partial<SimulationState>) }
    case 'SET_SIMULATION_RESULTS':
      return { ...state, ...(action.payload as Partial<SimulationState>) }
    case 'SET_SHOCKS':
      return { ...state, activeShocks: action.payload as string[] }
    case 'SET_COMPOUND_SHOCKS':
      return { ...state, compoundShocks: action.payload as boolean }
    case 'SET_CAPITAL_ALLOCATION':
      return { ...state, capitalAllocation: action.payload as CapitalAllocation }
    case 'SET_COLLAPSE_RISK':
      return { ...state, collapseRisk: action.payload as string }
    case 'SET_EMOTIONAL_PROFILE':
      return { ...state, emotionalProfile: action.payload as SimulationState['emotionalProfile'] }
    case 'SET_COMPETITOR_REACTIONS':
      return { ...state, competitorReactions: action.payload as CompetitorReaction[] }
    case 'SET_MARKET_INTELLIGENCE':
      return { ...state, marketIntelligence: action.payload as SimulationState['marketIntelligence'] }
    case 'SET_PERSONAS':
      return { ...state, personas: action.payload as PersonaSegment[] }
    case 'SET_YOY_DATA':
      return { ...state, yoyData: action.payload as SimulationState['yoyData'] }
    default:
      return state
  }
}

interface SimContextValue {
  state: SimulationState
  dispatch: React.Dispatch<Action>
  agentsRef: React.RefObject<MarketAgent[]>
  marketLearnerRef: React.RefObject<MarketLearner>
}

const SimulationContext = createContext<SimContextValue | null>(null)

export function SimulationProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  const agentsRef = useRef<MarketAgent[]>([])
  const marketLearnerRef = useRef<MarketLearner>(new MarketLearner())

  useEffect(() => {
    const agents: MarketAgent[] = []
    for (let i = 0; i < 500; i++) agents.push(new MarketAgent())
    agentsRef.current = agents
  }, [])

  return (
    <SimulationContext.Provider value={{ state, dispatch, agentsRef: agentsRef as React.RefObject<MarketAgent[]>, marketLearnerRef: marketLearnerRef as React.RefObject<MarketLearner> }}>
      {children}
    </SimulationContext.Provider>
  )
}

export function useSimulation() {
  const ctx = useContext(SimulationContext)
  if (!ctx) throw new Error('useSimulation must be used within SimulationProvider')
  return ctx
}
