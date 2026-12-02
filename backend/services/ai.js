require('dotenv').config();

const PROVIDERS = {
  groq: {
    baseUrl: 'https://api.groq.com/openai/v1/chat/completions',
    apiKey: process.env.GROQ_API_KEY,
    model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
  },
  openrouter: {
    baseUrl: 'https://openrouter.ai/api/v1/chat/completions',
    apiKey: process.env.OPENROUTER_API_KEY,
    model: process.env.OPENROUTER_MODEL || 'openai/gpt-oss-120b',
  },
};

function getProvider() {
  const name = (process.env.AI_PROVIDER || 'groq').toLowerCase();
  const provider = PROVIDERS[name];
  if (!provider || !provider.apiKey) {
    console.warn(`⚠️ AI provider "${name}" not configured, falling back to groq`);
    return PROVIDERS.groq;
  }
  return provider;
}

async function callAI(messages, options = {}) {
  const provider = getProvider();
  const body = {
    model: options.model || provider.model,
    messages,
    temperature: options.temperature || 1,
    max_completion_tokens: options.maxTokens || 2048,
    max_tokens: options.maxTokens || 2048, // Keeping for fallback compatibility
    top_p: 1,
    reasoning_effort: "medium",
    stop: null
  };

  try {
    const response = await fetch(provider.baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${provider.apiKey}`,
        ...(provider === PROVIDERS.openrouter && {
          'HTTP-Referer': 'https://cloudbid-arena.vercel.app',
          'X-Title': 'CloudBid Arena',
        }),
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`AI API error (${response.status}): ${err}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  } catch (error) {
    console.error('AI call failed:', error.message);
    // Try fallback provider
    const fallbackName = process.env.AI_PROVIDER === 'groq' ? 'openrouter' : 'groq';
    const fallback = PROVIDERS[fallbackName];
    if (fallback && fallback.apiKey) {
      console.log(`Trying fallback provider: ${fallbackName}`);
      try {
        const response = await fetch(fallback.baseUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${fallback.apiKey}`,
          },
          body: JSON.stringify({ ...body, model: fallback.model }),
        });
        const data = await response.json();
        return data.choices[0].message.content;
      } catch (e) {
        console.error('Fallback also failed:', e.message);
      }
    }
    return null;
  }
}

// Models sometimes wrap JSON in markdown fences or add a sentence of preamble.
// Strip fences, then take the outermost {...} span before parsing.
function parseAIJson(content) {
  if (!content) return null;
  const withoutFences = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  const start = withoutFences.indexOf('{');
  const end = withoutFences.lastIndexOf('}');
  if (start === -1 || end === -1 || end < start) return null;
  try {
    return JSON.parse(withoutFences.slice(start, end + 1));
  } catch (e) {
    console.error('Failed to parse AI JSON:', e.message);
    return null;
  }
}

// Analyze a case study and extract requirements
async function analyzeCaseStudy(caseStudyText, availableServices = []) {
  const serviceList = availableServices.map(s => `- ${s.name} (${s.provider}, ${s.category}): ${s.description}`).join('\n');
  
  const messages = [
    {
      role: 'system',
      content: `You are a cloud architecture expert creating a game. Analyze the given case study and recommend cloud services. 
You MUST respond with valid JSON only, no markdown formatting, no code blocks. Just raw JSON.
Response format:
{
  "requirements": ["requirement1", "requirement2"],
  "tags": ["tag1", "tag2"],
  "optimalServices": [
    {"serviceName": "Service Name", "reason": "Why this service is needed", "priority": "essential", "category": "compute"}
  ],
  "distractorServices": [
    {"serviceName": "Different Service Name", "reason": "Why this might seem right but is actually wrong or sub-optimal", "priority": "distractor", "category": "compute"}
  ],
  "architectureSummary": "Brief summary of the ideal architecture"
}
Rules: 
- Select 3 to 5 optimalServices that correctly solve the case study.
- Select 2 to 3 distractorServices that sound plausible but are incorrect or unnecessary for this case study.
- Use only services from the provided list.`
    },
    {
      role: 'user',
      content: `Available Services:\n${serviceList}\n\nCase Study:\n${caseStudyText}`
    }
  ];

  try {
    const content = await callAI(messages);
    if (!content) return null;

    const result = parseAIJson(content);
    if (!result) return null;

    // Backward compatibility: map optimalServices to recommendedServices if needed by other components,
    // or just let the caller handle optimal vs distractor.
    return {
      ...result,
      recommendedServices: result.optimalServices || result.recommendedServices || []
    };
  } catch (error) {
    console.error('Failed to parse AI response:', error.message);
    return null;
  }
}

// Evaluate a team's architecture against the ideal
async function evaluateArchitecture(teamPurchases, idealServices, caseStudyText) {
  const purchased = teamPurchases.map(p => p.serviceName || p.serviceCatalogId).join(', ');
  const ideal = idealServices.join(', ');

  const messages = [
    {
      role: 'system',
      content: `You are a cloud architecture evaluator. Score the team's cloud architecture choices.
Respond with valid JSON only, no code blocks:
{
  "coverage": 0.0-1.0,
  "correctness": 0.0-1.0, 
  "efficiency": 0.0-1.0,
  "redundancyPenalty": 0.0-1.0,
  "feedback": "Detailed feedback on the team's architecture choices",
  "missedServices": ["services they should have picked"],
  "unnecessaryServices": ["services that were not needed"]
}`
    },
    {
      role: 'user',
      content: `Case Study: ${caseStudyText}

Team purchased: ${purchased}
Ideal services: ${ideal}

Evaluate and respond with JSON only.`
    }
  ];

  const result = await callAI(messages);
  const fallback = { coverage: 0.5, correctness: 0.5, efficiency: 0.5, redundancyPenalty: 0.1, feedback: 'AI evaluation unavailable' };
  if (!result) return fallback;

  return parseAIJson(result) || { ...fallback, feedback: 'Failed to parse evaluation' };
}

// Generate real-time hints during auction
async function generateHint(caseStudyText, currentItem, teamPurchases) {
  const messages = [
    {
      role: 'system',
      content: 'You are a helpful cloud architecture advisor. Give a brief, one-sentence hint about whether the current service being auctioned would be useful for the case study. Keep it under 100 characters. Respond with JSON: {"hint": "your hint", "relevance": "high|medium|low"}'
    },
    {
      role: 'user',
      content: `Case: ${caseStudyText.substring(0, 500)}
Current item: ${currentItem}
Already purchased: ${teamPurchases.join(', ') || 'nothing yet'}
Respond with JSON only.`
    }
  ];

  const result = await callAI(messages, { maxTokens: 150 });
  const fallback = { hint: 'Consider if this fits your architecture.', relevance: 'medium' };
  if (!result) return fallback;

  return parseAIJson(result) || fallback;
}

// Generate a post-auction teaching debrief for one team.
//
// Grounded on the answer key the game actually graded against: each auction item's
// stored `isOptimal` flag and `aiRationale` (written at case-study upload time). Without
// that grounding the model tends to invent a different "correct" architecture, which
// contradicts the score the team just saw.
//
// Returns null on any failure — callers are expected to fall back to a deterministic
// review rather than showing an error.
async function generateDebrief({
  teamName,
  caseStudyTitle,
  caseStudyText,
  purchases = [],
  allItems = [],
  startingCC = 0,
  ccRemaining = 0,
}) {
  const describe = (item) => {
    const rationale = item.aiRationale ? ` — ${item.aiRationale}` : '';
    return `- ${item.serviceName} (${item.serviceProvider || 'unknown'}, ${item.serviceCategory || 'unknown'})${rationale}`;
  };

  const purchasedIds = new Set(purchases.map(p => p.auctionItemId));
  const optimalItems = allItems.filter(i => i.isOptimal);
  const distractorItems = allItems.filter(i => !i.isOptimal);
  const missedItems = optimalItems.filter(i => !purchasedIds.has(i.id));

  const purchasedLines = purchases.length
    ? purchases.map(p => {
        const item = allItems.find(i => i.id === p.auctionItemId) || {};
        const verdict = item.isOptimal ? 'CORRECT CHOICE' : 'TRAP / SUBOPTIMAL';
        const rationale = item.aiRationale ? ` — ${item.aiRationale}` : '';
        return `- ${p.serviceName} — paid ${p.pricePaid} CC — ${verdict}${rationale}`;
      }).join('\n')
    : '(this team bought nothing)';

  const messages = [
    {
      role: 'system',
      content: `You are a senior cloud architect running a post-mortem for a student team in a classroom auction game.

Write for a student who is learning cloud architecture. Be direct and specific. Name real
failure modes rather than generic advice. Never invent services that are not in the lists
you are given, and never contradict the CORRECT CHOICE / TRAP labels provided — they are
the graded answer key.

Respond with valid JSON only, no markdown, no code blocks:
{
  "verdict": "one punchy sentence summarizing how this team did",
  "grade": "A" | "B" | "C" | "D",
  "strengths": [{"service": "name", "why": "what this correctly solved in the case study"}],
  "mistakes": [{"service": "name", "why": "why this was the wrong pick here", "consequence": "the concrete production failure this would cause"}],
  "missed": [{"service": "name", "why": "what role this plays in the ideal architecture", "impact": "what breaks without it"}],
  "budgetNote": "one sentence on how well they spent their Cloud Credits",
  "nextTime": "one actionable sentence of coaching"
}

Rules:
- "consequence" and "impact" must be concrete technical outcomes (timeouts, data loss,
  cold-start latency, compliance failure), not vague warnings.
- "service" must be the bare service name exactly as listed, with no provider or
  category suffix — "Cloud Storage", never "Cloud Storage (GCP, storage)".
- Grade on architecture quality: A = got the essential stack with no traps, D = mostly traps or nothing bought.
- Keep every string under 220 characters.
- Use empty arrays where a category does not apply. Do not pad.`,
    },
    {
      role: 'user',
      content: `CASE STUDY: ${caseStudyTitle || 'Untitled'}
${(caseStudyText || '').substring(0, 2000)}

IDEAL ARCHITECTURE (the graded answer key):
${optimalItems.map(describe).join('\n') || '(none defined)'}

KNOWN TRAPS in this auction (plausible but wrong for this case study):
${distractorItems.map(describe).join('\n') || '(none defined)'}

TEAM "${teamName}" BOUGHT:
${purchasedLines}

ESSENTIAL SERVICES THEY FAILED TO WIN:
${missedItems.map(describe).join('\n') || '(none — they won every essential service)'}

BUDGET: started with ${startingCC} CC, finished with ${ccRemaining} CC (spent ${startingCC - ccRemaining} CC).

Respond with JSON only.`,
    },
  ];

  const result = await callAI(messages, { maxTokens: 1200 });
  if (!result) return null;

  const parsed = parseAIJson(result);
  if (!parsed || !parsed.verdict) return null;

  // Models sometimes echo the "Name (provider, category)" format from the prompt lists.
  // Strip the suffix and snap back to a real catalog name so the UI shows clean labels.
  const knownNames = allItems.map(i => i.serviceName).filter(Boolean);
  const cleanName = (raw) => {
    const stripped = String(raw || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
    return knownNames.find(n => n.toLowerCase() === stripped.toLowerCase()) || stripped;
  };
  const cleanList = (list) => (Array.isArray(list) ? list : [])
    .filter(e => e && typeof e === 'object')
    .map(e => ({ ...e, service: cleanName(e.service) }));

  // Normalize so the UI can render without defensive checks on every field.
  return {
    verdict: parsed.verdict,
    grade: parsed.grade || '—',
    strengths: cleanList(parsed.strengths),
    mistakes: cleanList(parsed.mistakes),
    missed: cleanList(parsed.missed),
    budgetNote: parsed.budgetNote || '',
    nextTime: parsed.nextTime || '',
    source: 'ai',
  };
}

module.exports = { callAI, parseAIJson, analyzeCaseStudy, evaluateArchitecture, generateHint, generateDebrief, getProvider };

