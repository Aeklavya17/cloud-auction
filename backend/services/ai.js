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
    
    // Clean potential markdown blocks
    const cleaned = content.replace(/```json\n?/g, '').replace(/```\n?/g, '');
    const result = JSON.parse(cleaned);
    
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
  if (!result) {
    return { coverage: 0.5, correctness: 0.5, efficiency: 0.5, redundancyPenalty: 0.1, feedback: 'AI evaluation unavailable' };
  }

  try {
    const cleaned = result.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(cleaned);
  } catch (e) {
    return { coverage: 0.5, correctness: 0.5, efficiency: 0.5, redundancyPenalty: 0.1, feedback: 'Failed to parse evaluation' };
  }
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
  if (!result) return { hint: 'Consider if this fits your architecture.', relevance: 'medium' };

  try {
    const cleaned = result.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(cleaned);
  } catch (e) {
    return { hint: 'Consider if this fits your architecture.', relevance: 'medium' };
  }
}

module.exports = { callAI, analyzeCaseStudy, evaluateArchitecture, generateHint, getProvider };

