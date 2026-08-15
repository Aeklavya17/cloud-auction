const express = require('express');
const router = express.Router();
const { generateHint, getProvider } = require('../services/ai');
const { teamPurchaseDB, caseStudyDB } = require('../services/db');

// Get AI hint for current auction item
router.post('/hint', async (req, res) => {
  try {
    const { caseStudyId, currentItemName, teamId } = req.body;

    const caseStudy = await caseStudyDB.getById(caseStudyId);
    const caseText = caseStudy?.rawText || '';

    const purchases = await teamPurchaseDB.getByTeam(teamId || '');
    const purchaseNames = purchases.map(p => p.serviceName);

    const hint = await generateHint(caseText, currentItemName, purchaseNames);
    res.json(hint);
  } catch (error) {
    console.error('AI hint error:', error);
    res.json({ hint: 'Consider your architecture needs carefully.', relevance: 'medium' });
  }
});

// Get current AI provider info
router.get('/status', (req, res) => {
  const provider = getProvider();
  res.json({
    provider: process.env.AI_PROVIDER || 'groq',
    model: provider.model,
    status: provider.apiKey ? 'configured' : 'not configured',
  });
});

module.exports = router;
