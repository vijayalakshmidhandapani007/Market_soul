interface CampaignResult {
  growthRate: number
  churnRate: number
  cacSpend: number
  conversions: number
  month: number
}

interface CurrentMetrics {
  ltvCac: number
  nrr: number
  burnMultiple: number
  survivalProbability: number
}

interface Prediction {
  action: string
  confidence: number
}

export class MarketLearner {
  campaignHistory: CampaignResult[] = []
  learningRate = 0.1
  weights = { growthWeight: 0.5, retentionWeight: 0.3, acquisitionWeight: 0.2 }

  recordCampaignResult(obj: CampaignResult) {
    this.campaignHistory.push(obj)
  }

  optimizeWeights() {
    if (this.campaignHistory.length <= 3) return
    const recent = this.campaignHistory.slice(-3)
    const older = this.campaignHistory.slice(-6, -3)
    if (older.length < 3) return

    const avgRecentGrowth = recent.reduce((s, c) => s + c.growthRate, 0) / 3
    const avgOlderGrowth = older.reduce((s, c) => s + c.growthRate, 0) / 3
    const avgRecentChurn = recent.reduce((s, c) => s + c.churnRate, 0) / 3
    const avgOlderChurn = older.reduce((s, c) => s + c.churnRate, 0) / 3
    const avgRecentConv = recent.reduce((s, c) => s + c.conversions, 0) / 3
    const avgOlderConv = older.reduce((s, c) => s + c.conversions, 0) / 3

    if (avgRecentGrowth > avgOlderGrowth) this.weights.growthWeight += this.learningRate
    if (avgRecentChurn < avgOlderChurn) this.weights.retentionWeight += this.learningRate
    if (avgRecentConv > avgOlderConv) this.weights.acquisitionWeight += this.learningRate

    const total = this.weights.growthWeight + this.weights.retentionWeight + this.weights.acquisitionWeight
    this.weights.growthWeight /= total
    this.weights.retentionWeight /= total
    this.weights.acquisitionWeight /= total
  }

  predictNextBestAction(currentMetrics: CurrentMetrics): Prediction {
    const scores: Record<string, number> = {
      'Increase Spend': this.weights.acquisitionWeight * (currentMetrics.ltvCac || 1),
      'Reduce Churn Focus': this.weights.retentionWeight * ((currentMetrics.nrr || 100) / 100),
      'Optimize Pricing': this.weights.growthWeight * (1 / (currentMetrics.burnMultiple || 1)),
      'Expand Market': (this.weights.growthWeight + this.weights.retentionWeight + this.weights.acquisitionWeight) * ((currentMetrics.survivalProbability || 50) / 100),
    }
    const totalScore = Object.values(scores).reduce((s, v) => s + v, 0)
    const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0]
    return { action: best[0], confidence: (best[1] / totalScore) * 100 }
  }

  getLearnedInsight(): string {
    const w = this.weights
    if (w.retentionWeight >= w.growthWeight && w.retentionWeight >= w.acquisitionWeight) {
      return 'Retention is your biggest lever right now. Every 1% churn reduction outperforms acquisition spend.'
    }
    if (w.growthWeight >= w.retentionWeight && w.growthWeight >= w.acquisitionWeight) {
      return 'Growth velocity matters most at your stage. Focus capital on channels driving the highest MRR growth rate.'
    }
    return 'Acquisition efficiency is your primary lever. Optimize CAC before scaling spend further.'
  }
}
