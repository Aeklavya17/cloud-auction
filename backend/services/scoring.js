const { teamPurchaseDB, scoreResultDB } = require('./db');
const { evaluateArchitecture } = require('./ai');

// Calculate scores for a team on a case study
async function calculateScore(teamId, teamName, sessionId, sessionCaseStudyId, caseStudyText, referenceServices, startingCC) {
  // Get team's purchases for this case study
  const purchases = await teamPurchaseDB.getByTeamAndSession(teamId, sessionCaseStudyId);
  const purchasedNames = purchases.map(p => p.serviceName);
  const totalSpent = purchases.reduce((sum, p) => sum + p.pricePaid, 0);

  let score;

  // Try AI evaluation first
  try {
    score = await evaluateArchitecture(purchases, referenceServices, caseStudyText);
  } catch (e) {
    console.log('AI scoring unavailable, using rule-based scoring');
    score = null;
  }

  if (!score || !score.coverage) {
    // Fallback: Rule-based scoring
    const refSet = new Set(referenceServices.map(s => s.toLowerCase()));
    const purchasedSet = new Set(purchasedNames.map(s => s.toLowerCase()));

    // Coverage: what % of reference services were purchased
    let matchCount = 0;
    refSet.forEach(s => {
      if (purchasedSet.has(s)) matchCount++;
    });
    const coverage = refSet.size > 0 ? matchCount / refSet.size : 0;

    // Correctness: what % of purchased services are in the reference
    let correctCount = 0;
    purchasedSet.forEach(s => {
      if (refSet.has(s)) correctCount++;
    });
    const correctness = purchasedSet.size > 0 ? correctCount / purchasedSet.size : 0;

    // Efficiency: based on how much CC is left
    const efficiency = Math.min(1, (startingCC - totalSpent) / startingCC);

    // Redundancy: penalty for buying multiple similar services
    const categories = purchases.map(p => p.serviceCategory || 'unknown');
    const catCounts = {};
    categories.forEach(c => { catCounts[c] = (catCounts[c] || 0) + 1; });
    const duplicates = Object.values(catCounts).filter(v => v > 2).length;
    const redundancyPenalty = Math.min(1, duplicates * 0.2);

    score = { coverage, correctness, efficiency, redundancyPenalty };
  }

  // Calculate total: Coverage(40%) + Correctness(30%) + Efficiency(20%) - Redundancy(10%)
  const totalPoints =
    score.coverage * 0.4 +
    score.correctness * 0.3 +
    score.efficiency * 0.2 -
    score.redundancyPenalty * 0.1;

  const result = await scoreResultDB.create({
    teamId,
    teamName,
    sessionCaseStudyId,
    sessionId,
    coverage: score.coverage,
    correctness: score.correctness,
    efficiency: score.efficiency,
    redundancyPenalty: score.redundancyPenalty,
    totalPoints: Math.max(0, Math.min(1, totalPoints)),
  });

  return result;
}

module.exports = { calculateScore };
