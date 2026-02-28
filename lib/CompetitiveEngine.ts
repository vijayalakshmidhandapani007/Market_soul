export interface CompetitorReaction {
  competitorName: string
  reacts: boolean
  revenueImpact: number
  cacImpact: number
  timelineMonths: number
  predictedMove: string
}

const archetypes = [
  { name: 'Incumbent Giant', timeToReact: 4, predictedMove: 'Heavy counter-marketing campaign. Price held stable.' },
  { name: 'Funded Challenger', timeToReact: 1, predictedMove: 'Aggressive pricing cut. Doubles ad spend immediately.' },
  { name: 'Bootstrapped Rival', timeToReact: 3, predictedMove: 'Niche focus intensifies. Avoids direct price war.' },
  { name: 'International Player', timeToReact: 2, predictedMove: 'Brand awareness play. Ecosystem lock-in strategy.' },
  { name: 'Niche Specialist', timeToReact: 5, predictedMove: 'Deep feature response. Ignores pricing entirely.' },
]

export function simulateCompetitorReaction(
  _campaignType: string,
  budgetLevel: number,
  _marketPosition: string,
  aggressiveness: number
): CompetitorReaction[] {
  return archetypes.map((archetype) => {
    const reactionProbability = aggressiveness * 0.4 + (budgetLevel / 10) * 0.3 + Math.random() * 0.3
    const reacts = reactionProbability > 0.5
    return {
      competitorName: archetype.name,
      reacts,
      revenueImpact: reacts ? -(reactionProbability * 0.15) : 0,
      cacImpact: reacts ? reactionProbability * 0.2 : 0,
      timelineMonths: archetype.timeToReact,
      predictedMove: archetype.predictedMove,
    }
  })
}
