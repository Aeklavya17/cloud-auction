const express = require('express');
const router = express.Router();
const { scoreResultDB, teamDB, sessionDB, sessionCaseStudyDB, auctionItemDB } = require('../services/db');
const { calculateScore } = require('../services/scoring');

// Get score for a team on a case study
router.get('/score/:teamId/:sessionCaseStudyId', async (req, res) => {
  try {
    const score = await scoreResultDB.getByTeamAndSession(
      req.params.teamId,
      req.params.sessionCaseStudyId
    );
    if (!score) return res.status(404).json({ error: 'Score not found' });
    res.json(score);
  } catch (error) {
    console.error('Get score error:', error);
    res.status(500).json({ error: 'Failed to get score' });
  }
});

// Get score by teamId and sessionCode
router.get('/session/:sessionCode/team/:teamId', async (req, res) => {
  try {
    const session = await sessionDB.getByCode(req.params.sessionCode);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const teamScore = await scoreResultDB.getBySessionAndTeam(session.id, req.params.teamId);
    
    if (!teamScore) return res.status(404).json({ error: 'Score not found for this team' });
    
    // Also fetch expected architecture (optimal items) for comparison
    const scsList = await sessionCaseStudyDB.getBySession(session.id);
    let expectedArchitecture = [];
    if (scsList.length > 0) {
      const allItems = await auctionItemDB.getBySessionCaseStudy(scsList[0].id);
      expectedArchitecture = allItems.filter(item => item.isOptimal).map(item => item.serviceName);
    }
    
    res.json({ ...teamScore, expectedArchitecture });
  } catch (error) {
    console.error('Get team score error:', error);
    res.status(500).json({ error: 'Failed to get team score' });
  }
});

// Get live leaderboard for an active session
router.get('/live/:sessionCode', async (req, res) => {
  try {
    const session = await sessionDB.getByCode(req.params.sessionCode);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    // Fetch all teams
    const teams = await teamDB.getBySession(session.id);
    
    // Fetch all sold items
    const scsList = await sessionCaseStudyDB.getBySession(session.id);
    let allItems = [];
    if (scsList.length > 0) {
      allItems = await auctionItemDB.getBySessionCaseStudy(scsList[0].id);
    }

    const teamScores = {};
    teams.forEach(t => {
      teamScores[t.id] = {
        teamId: t.id,
        teamName: t.name,
        currentCC: t.currentCC,
        totalPoints: 0,
        rounds: 1
      };
    });

    for (const item of allItems) {
      if (item.status === 'sold' && item.leadingTeamId) {
        const tScore = teamScores[item.leadingTeamId];
        if (tScore) {
          tScore.totalPoints += item.isOptimal ? 100 : 0;
        }
      }
    }

    // Add CC efficiency dynamically and ensure non-negative
    Object.values(teamScores).forEach(ts => {
      ts.totalPoints += Math.floor(ts.currentCC / 100);
      ts.totalPoints = Math.max(0, ts.totalPoints);
    });

    const liveLeaderboard = Object.values(teamScores)
      .sort((a, b) => b.totalPoints - a.totalPoints)
      .map((t, i) => ({ ...t, rank: i + 1 }));

    res.json(liveLeaderboard);
  } catch (error) {
    console.error('Get live leaderboard error:', error);
    res.status(500).json({ error: 'Failed to get live leaderboard' });
  }
});

// Get leaderboard for a session (Historical/Final)
router.get('/:sessionCode', async (req, res) => {
  try {
    const session = await sessionDB.getByCode(req.params.sessionCode);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const leaderboard = await scoreResultDB.getLeaderboard(session.id);
    
    // Enrich with team data
    const enriched = await Promise.all(leaderboard.map(async (entry) => {
      const team = await teamDB.getById(entry.teamId);
      return {
        ...entry,
        teamName: team?.name || entry.teamName,
        currentCC: team?.currentCC || 0,
        members: team?.members || [],
      };
    }));

    res.json(enriched);
  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({ error: 'Failed to get leaderboard' });
  }
});

module.exports = router;
