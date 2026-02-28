import type { MarketAgent } from './MarketAgent'

export interface PersonaSegment {
  name: string
  color: string
  ltvMultiplier: number
  churnRisk: string
  behavior: string
  count: number
  percentage: number
  avgPriceSensitivity: number
  avgLoyaltyScore: number
  avgIncomeLevel: number
  avgRiskTolerance: number
  agents: { id: string; priceSensitivity: number; loyaltyScore: number }[]
}

export function generatePersonas(agentPopulation: MarketAgent[]): PersonaSegment[] {
  const segments: Omit<PersonaSegment, 'count' | 'percentage' | 'avgPriceSensitivity' | 'avgLoyaltyScore' | 'avgIncomeLevel' | 'avgRiskTolerance' | 'agents'>[] = [
    { name: 'The Deal Hunter', color: '#ef4444', ltvMultiplier: 0.6, churnRisk: 'HIGH', behavior: 'Converts only on discounts. High churn risk. Low LTV.' },
    { name: 'The Brand Loyalist', color: '#10b981', ltvMultiplier: 1.8, churnRisk: 'VERY LOW', behavior: 'High retention. Referral driver. Prime upsell candidate.' },
    { name: 'The Early Adopter', color: '#06b6d4', ltvMultiplier: 1.4, churnRisk: 'LOW', behavior: 'Converts fast on new features. Low price sensitivity.' },
    { name: 'The Pragmatist', color: '#f59e0b', ltvMultiplier: 1.0, churnRisk: 'MEDIUM', behavior: 'Converts on clear value. Price-aware but not price-driven.' },
  ]

  const buckets: MarketAgent[][] = [[], [], [], []]

  for (const agent of agentPopulation) {
    if (agent.priceSensitivity > 0.7 && agent.loyaltyScore < 0.4) {
      buckets[0].push(agent)
    } else if (agent.loyaltyScore > 0.65 && agent.herdInfluence > 0.5) {
      buckets[1].push(agent)
    } else if (agent.riskTolerance > 0.65 && agent.incomeLevel > 200000) {
      buckets[2].push(agent)
    } else {
      buckets[3].push(agent)
    }
  }

  return segments.map((seg, i) => {
    const agents = buckets[i]
    const count = agents.length
    return {
      ...seg,
      count,
      percentage: (count / agentPopulation.length) * 100,
      avgPriceSensitivity: count ? agents.reduce((s, a) => s + a.priceSensitivity, 0) / count : 0,
      avgLoyaltyScore: count ? agents.reduce((s, a) => s + a.loyaltyScore, 0) / count : 0,
      avgIncomeLevel: count ? agents.reduce((s, a) => s + a.incomeLevel, 0) / count : 0,
      avgRiskTolerance: count ? agents.reduce((s, a) => s + a.riskTolerance, 0) / count : 0,
      agents: agents.map((a) => ({ id: a.id, priceSensitivity: a.priceSensitivity, loyaltyScore: a.loyaltyScore })),
    }
  })
}
