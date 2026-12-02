const express = require('express');
const router = express.Router();
const { generateHint, getProvider } = require('../services/ai');
const { teamPurchaseDB, caseStudyDB, teamDB, sessionCaseStudyDB } = require('../services/db');
const { verifyTeamToken } = require('../services/auth');

// Get AI hint for current auction item
router.post('/hint', async (req, res) => {
  try {
    const { caseStudyId, currentItemName, teamId } = req.body;
    if (typeof teamId !== 'string' || !teamId || typeof caseStudyId !== 'string' || !caseStudyId ||
        typeof currentItemName !== 'string' || currentItemName.length > 200) {
      return res.status(400).json({ error: 'Team, case study, and auction item are required' });
    }
    const team = await teamDB.getById(teamId);
    if (!verifyTeamToken(team, req.get('x-team-token'))) {
      return res.status(401).json({ error: 'Join a team before requesting a hint' });
    }
    const studies = await sessionCaseStudyDB.getBySession(team.sessionId);
    const study = studies.find(study => study.caseStudyId === caseStudyId);
    if (!study) return res.status(404).json({ error: 'Case study not found for this team' });
    if (!(await teamDB.reserveHint(teamId))) return res.status(429).json({ error: 'Wait before requesting another hint' });

    const caseStudy = await caseStudyDB.getById(caseStudyId);
    const caseText = caseStudy?.rawText || '';

    const purchases = await teamPurchaseDB.getByTeamAndSession(teamId, study.id);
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
