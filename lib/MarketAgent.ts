export class MarketAgent {
  id: string
  incomeLevel: number
  priceSensitivity: number
  loyaltyScore: number
  herdInfluence: number
  riskTolerance: number

  constructor() {
    this.incomeLevel = 20000 + Math.random() * 480000
    this.priceSensitivity = 0.1 + Math.random() * 0.9
    this.loyaltyScore = 0.2 + Math.random() * 0.75
    this.herdInfluence = 0.1 + Math.random() * 0.7
    this.riskTolerance = 0.2 + Math.random() * 0.7
    this.id = Math.random().toString(36).substr(2, 9)
  }

  makeDecision(currentPrice: number, marketSentiment: number, _competitorPriceRatio: number): boolean {
    const affordabilityScore = Math.min(this.incomeLevel / (currentPrice / 12), 1)
    const valuePerception = Math.min(currentPrice / 10000, 1)
    const socialProof = this.herdInfluence * marketSentiment
    const purchaseProbability = Math.min(
      affordabilityScore * 0.3 + valuePerception * 0.3 + socialProof * 0.2 + this.loyaltyScore * 0.2,
      1
    )
    return Math.random() < purchaseProbability
  }
}
