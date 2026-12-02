const { generateDebrief } = require('./ai');

// Points awarded per correctly-won essential service.
const POINTS_PER_OPTIMAL = 100;
// Leftover Cloud Credits convert to points at this rate, acting as an efficiency
// tie-breaker between teams that won the same services.
const CC_PER_EFFICIENCY_POINT = 100;

/**
 * Deterministic auction scoring. Pure — no I/O, no AI, no randomness — so a given
 * auction always produces the same leaderboard and the result can be recomputed or
 * unit-tested without touching Firestore.
 *
 * The AI never contributes to these numbers. It only explains them (see buildDebrief).
 *
 * @param {Array} teams  team records ({ id, name, currentCC })
 * @param {Array} items  every auction item for the case study ({ status, leadingTeamId, isOptimal, ... })
 * @returns {Array} rows sorted highest score first
 */
function computeAuctionScore({ teams = [], items = [] }) {
  const rows = {};
  teams.forEach(t => {
    rows[t.id] = {
      teamId: t.id,
      teamName: t.name,
      score: 0,
      optimalCount: 0,
      ccRemaining: t.currentCC || 0,
      details: [],
    };
  });

  for (const item of items) {
    if (item.status !== 'sold' || !item.leadingTeamId) continue;

    const row = rows[item.leadingTeamId];
    if (!row) continue; // winner is not in this session's team list

    const points = item.isOptimal ? POINTS_PER_OPTIMAL : 0;
    row.score += points;
    if (item.isOptimal) row.optimalCount += 1;
    row.details.push({
      serviceName: item.serviceName,
      serviceCategory: item.serviceCategory || '',
      isOptimal: !!item.isOptimal,
      points,
      pricePaid: item.currentPrice || 0,
      // Surfaced on the results page so every row explains itself.
      aiRationale: item.aiRationale || '',
    });
  }

  return Object.values(rows)
    .map(row => {
      const efficiency = Math.floor(row.ccRemaining / CC_PER_EFFICIENCY_POINT);
      return {
        ...row,
        efficiency,
        score: Math.max(0, row.score + efficiency),
      };
    })
    .sort((a, b) => b.score - a.score);
}

/**
 * Build the qualitative teaching review for one team.
 *
 * Asks the AI for a narrative post-mortem. If the AI is unavailable or returns junk,
 * falls back to a deterministic review assembled from each item's stored `aiRationale`,
 * so the results page always has something substantive to show.
 */
async function buildDebrief({ team, scoreRow, items = [], purchases = [], caseStudy = {}, startingCC = 0 }) {
  const ccRemaining = scoreRow?.ccRemaining ?? team?.currentCC ?? 0;

  try {
    const debrief = await generateDebrief({
      teamName: team?.name || scoreRow?.teamName || 'Unknown team',
      caseStudyTitle: caseStudy.title,
      caseStudyText: caseStudy.rawText,
      purchases,
      allItems: items,
      startingCC,
      ccRemaining,
    });
    if (debrief) return debrief;
  } catch (error) {
    console.error('AI debrief failed, using deterministic fallback:', error.message);
  }

  return deterministicDebrief({ items, purchases, startingCC, ccRemaining, scoreRow });
}

/**
 * No-AI review built entirely from data already in Firestore. Less readable than the
 * generated version but still tells a student which trap caught them and which
 * essential service they lost, with the rationale captured at upload time.
 */
function deterministicDebrief({ items = [], purchases = [], startingCC = 0, ccRemaining = 0, scoreRow = {} }) {
  const purchasedIds = new Set(purchases.map(p => p.auctionItemId));
  const boughtItems = items.filter(i => purchasedIds.has(i.id));
  const optimalItems = items.filter(i => i.isOptimal);

  const strengths = boughtItems
    .filter(i => i.isOptimal)
    .map(i => ({ service: i.serviceName, why: i.aiRationale || 'An essential component of the ideal architecture.' }));

  const mistakes = boughtItems
    .filter(i => !i.isOptimal)
    .map(i => ({
      service: i.serviceName,
      why: i.aiRationale || 'Not part of the ideal architecture for this case study.',
      consequence: 'Cloud Credits spent here bought no architectural coverage.',
    }));

  const missed = optimalItems
    .filter(i => !purchasedIds.has(i.id))
    .map(i => ({
      service: i.serviceName,
      why: i.aiRationale || 'Part of the ideal architecture for this case study.',
      impact: 'This layer of the architecture was left unsolved.',
    }));

  const spent = startingCC - ccRemaining;
  const optimalCount = strengths.length;
  const totalOptimal = optimalItems.length;

  let grade = 'D';
  if (totalOptimal > 0) {
    const coverage = optimalCount / totalOptimal;
    if (coverage >= 0.8 && mistakes.length === 0) grade = 'A';
    else if (coverage >= 0.6) grade = 'B';
    else if (coverage >= 0.3) grade = 'C';
  }

  return {
    verdict: `Won ${optimalCount} of ${totalOptimal} essential services${mistakes.length ? ` and ${mistakes.length} trap${mistakes.length === 1 ? '' : 's'}` : ''}.`,
    grade,
    strengths,
    mistakes,
    missed,
    budgetNote: `Spent ${spent} of ${startingCC} CC, leaving ${ccRemaining} CC (worth ${scoreRow.efficiency ?? Math.floor(ccRemaining / CC_PER_EFFICIENCY_POINT)} efficiency points).`,
    nextTime: missed.length
      ? `Prioritise the essential services you missed before bidding on anything optional.`
      : `Watch your spend — winning the right services cheaply is what separates the top teams.`,
    // Lets the UI label this as the offline review rather than an AI-written one.
    source: 'fallback',
  };
}

module.exports = {
  computeAuctionScore,
  buildDebrief,
  deterministicDebrief,
  POINTS_PER_OPTIMAL,
  CC_PER_EFFICIENCY_POINT,
};
