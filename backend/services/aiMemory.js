const { aiMemoryDB } = require('./db');

// Store a completed session's data for future learning
async function recordOutcome(caseStudyTags, caseStudyText, recommendedServices, actualScore) {
  return aiMemoryDB.store({
    caseStudyTags,
    caseStudyText: caseStudyText.substring(0, 1000), // Truncate for storage
    recommendedServices,
    actualScore,
  });
}

// Get past recommendations for similar case studies
async function getPastRecommendations(tags) {
  const similar = await aiMemoryDB.getSimilar(tags, 5);
  if (similar.length === 0) return null;

  // Build few-shot examples from past successful recommendations
  const examples = similar
    .filter(m => m.actualScore > 0.6) // Only use successful past recommendations
    .map(m => ({
      tags: m.caseStudyTags,
      services: m.recommendedServices,
      score: m.actualScore,
    }));

  return examples.length > 0 ? examples : null;
}

// Build a context-enhanced prompt with historical data
function buildEnhancedPrompt(basePrompt, pastExamples) {
  if (!pastExamples || pastExamples.length === 0) return basePrompt;

  const examplesText = pastExamples
    .map((ex, i) => `Example ${i + 1} (Score: ${(ex.score * 100).toFixed(0)}%):
  Tags: ${ex.tags.join(', ')}
  Recommended: ${ex.services.join(', ')}`)
    .join('\n\n');

  return `${basePrompt}

HISTORICAL CONTEXT (past successful recommendations for similar case studies):
${examplesText}

Use these examples as reference, but adapt your recommendations to the specific case study.`;
}

module.exports = { recordOutcome, getPastRecommendations, buildEnhancedPrompt };
