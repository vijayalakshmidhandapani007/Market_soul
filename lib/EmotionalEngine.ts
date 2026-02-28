import type { MarketAgent } from './MarketAgent'

interface EmotionalProfile {
  trust: number
  excitement: number
  fear: number
  desire: number
  resistance: number
  dominantEmotion: string
  emotionalConversionLift: number
}

export function simulateEmotionalResponse(
  _adCopyText: string,
  agentPopulation: MarketAgent[]
): EmotionalProfile {
  let totalTrust = 0, totalExcitement = 0, totalFear = 0, totalDesire = 0, totalResistance = 0
  const count = agentPopulation.length

  for (const agent of agentPopulation) {
    totalTrust += agent.loyaltyScore * 0.6 + Math.random() * 0.4
    totalExcitement += agent.riskTolerance * 0.5 + Math.random() * 0.5
    totalFear += (1 - agent.riskTolerance) * 0.4 + Math.random() * 0.3
    totalDesire += agent.priceSensitivity * 0.3 + agent.herdInfluence * 0.4 + Math.random() * 0.3
    totalResistance += agent.priceSensitivity * 0.5 + (1 - agent.loyaltyScore) * 0.3
  }

  const trust = totalTrust / count
  const excitement = totalExcitement / count
  const fear = totalFear / count
  const desire = totalDesire / count
  const resistance = totalResistance / count

  const emotions: Record<string, number> = { trust, excitement, fear, desire, resistance }
  const dominantEmotion = Object.entries(emotions).sort((a, b) => b[1] - a[1])[0][0]
  const emotionalConversionLift = Math.max(-1, Math.min(1, (trust + excitement - fear - resistance) / 2))

  return { trust, excitement, fear, desire, resistance, dominantEmotion, emotionalConversionLift }
}
