import type { MarketAgent } from './MarketAgent'

interface ShockMultipliers {
  revenue?: number
  growth?: number
  expansion?: number
  runway?: number
  survivability?: number
}

interface MonteCarloResult {
  p10Array: number[]
  p50Array: number[]
  p90Array: number[]
  survivalProbability: number
}

export function runMonteCarlo(
  baseGrowthRate: number,
  baseChurn: number,
  expansionRate: number,
  currentMRR: number,
  agents: MarketAgent[],
  shockMultipliers: ShockMultipliers = {},
  decisionMonth: number = 6,
  decisionType: string | null = null
): MonteCarloResult {
  const iterations = 500
  const months = 12
  const growthVariance = 20
  const allPaths: number[][] = []

  for (let i = 0; i < iterations; i++) {
    const path: number[] = []
    let revenue = currentMRR

    for (let m = 0; m < months; m++) {
      const u1 = Math.random()
      const u2 = Math.random()
      const z = Math.sqrt(-2 * Math.log(u1 || 0.001)) * Math.cos(2 * Math.PI * u2)

      let sampledGrowth = baseGrowthRate / 100 + (z * growthVariance) / 10000
      let sampledChurn = baseChurn / 100 + (z * 10) / 10000
      let expRate = expansionRate / 100

      if (m >= decisionMonth && decisionType) {
        switch (decisionType) {
          case 'Raise Price 20%':
            revenue *= 1.2
            sampledGrowth *= 0.85
            break
          case 'Hire 3 Salespeople':
            sampledGrowth *= 1.3
            break
          case 'Cut Marketing 50%':
            sampledGrowth *= 0.75
            break
          case 'Launch Feature':
            expRate *= 1.5
            break
          case 'Raise Funding':
            break
        }
      }

      if (shockMultipliers.revenue) revenue *= shockMultipliers.revenue
      if (shockMultipliers.growth) sampledGrowth *= shockMultipliers.growth

      let conversions = 0
      const agentSubset = agents.slice(0, 500)
      for (const agent of agentSubset) {
        if (agent.makeDecision(revenue, sampledGrowth, 1)) conversions++
      }
      const adoptionRate = conversions / 500

      revenue = revenue * (1 + sampledGrowth - Math.abs(sampledChurn) + expRate) * (0.9 + adoptionRate * 0.2)
      revenue = Math.max(revenue, 0)
      path.push(revenue)
    }
    allPaths.push(path)
  }

  const p10Array: number[] = []
  const p50Array: number[] = []
  const p90Array: number[] = []

  for (let m = 0; m < months; m++) {
    const values = allPaths.map((p) => p[m]).sort((a, b) => a - b)
    p10Array.push(values[49] || 0)
    p50Array.push(values[249] || 0)
    p90Array.push(values[449] || 0)
  }

  const survivingPaths = allPaths.filter((p) => p[11] > p[0]).length
  const survivalProbability = (survivingPaths / iterations) * 100

  return { p10Array, p50Array, p90Array, survivalProbability }
}
