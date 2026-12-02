const express = require('express');
const router = express.Router();
const { scoreResultDB, teamDB, sessionDB, sessionCaseStudyDB, auctionItemDB, teamPurchaseDB, caseStudyDB } = require('../services/db');
const { buildDebrief } = require('../services/scoring');

// Debrief generation is slow (one LLM call) and the results page may poll it while the
// background job from endAuction is still running. Share one in-flight promise per team
// so concurrent requests never trigger duplicate calls.
const inFlightDebriefs = new Map();

// Get score for a team on a case study
router.get('/score/:teamId/:sessionCaseStudyId', async (req, res) => {
  try {
    const score = await scoreResultDB.getByTeamAndSession(
      req.params.teamId,
      req.params.sessionCaseStudyId
    );
    if (!score) return res.status(404).json({ error: 'Score not found' });
    const study = await sessionCaseStudyDB.getById(req.params.sessionCaseStudyId);
    const session = study && await sessionDB.getById(study.sessionId);
    if (session?.status !== 'completed') return res.status(404).json({ error: 'Results are available after the auction' });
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
    if (session.status !== 'completed') return res.status(404).json({ error: 'Results are available after the auction' });

    const teamScore = await scoreResultDB.getBySessionAndTeam(session.id, req.params.teamId);

    if (!teamScore) return res.status(404).json({ error: 'Score not found for this team' });

    // Expected architecture, with the rationale captured when the case study was analyzed
    // so the results page can explain what each missing service was for.
    const scsList = await sessionCaseStudyDB.getBySession(session.id);
    let expectedArchitecture = [];
    if (scsList.length > 0) {
      const allItems = await auctionItemDB.getBySessionCaseStudy(scsList[0].id);
      expectedArchitecture = allItems
        .filter(item => item.isOptimal)
        .map(item => ({
          serviceName: item.serviceName,
          serviceProvider: item.serviceProvider || '',
          serviceCategory: item.serviceCategory || '',
          aiRationale: item.aiRationale || '',
          isOptimal: true,
          soldTo: item.status === 'sold' ? item.leadingTeamName : null,
          pricePaid: item.status === 'sold' ? item.currentPrice : null,
        }));
    }

    res.json({ ...teamScore, expectedArchitecture, startingCC: session.startingCC });
  } catch (error) {
    console.error('Get team score error:', error);
    res.status(500).json({ error: 'Failed to get team score' });
  }
});

// Get (or generate on demand) a team's AI architecture review.
// Returns the cached review when the background job from endAuction has finished;
// otherwise generates it now. Never fails hard — falls back to the deterministic review.
router.get('/debrief/:sessionCode/:teamId', async (req, res) => {
  const { sessionCode, teamId } = req.params;
  const cacheKey = `${sessionCode}:${teamId}`;

  try {
    const session = await sessionDB.getByCode(sessionCode);
    if (!session) return res.status(404).json({ error: 'Session not found' });
    if (session.status !== 'completed') return res.status(404).json({ error: 'Results are available after the auction' });

    const scoreResult = await scoreResultDB.getBySessionAndTeam(session.id, teamId);
    if (!scoreResult) return res.status(404).json({ error: 'Score not found for this team' });

    if (scoreResult.debriefStatus === 'ready' && scoreResult.debrief) {
      return res.json({ debrief: scoreResult.debrief, debriefStatus: 'ready' });
    }

    if (!inFlightDebriefs.has(cacheKey)) {
      inFlightDebriefs.set(
        cacheKey,
        (async () => {
          const scsList = await sessionCaseStudyDB.getBySession(session.id);
          if (!scsList.length) throw new Error('No case study for session');
          const scs = scsList[0];

          const [team, items, purchases, caseStudy] = await Promise.all([
            teamDB.getById(teamId),
            auctionItemDB.getBySessionCaseStudy(scs.id),
            teamPurchaseDB.getByTeamAndSession(teamId, scs.id),
            caseStudyDB.getById(scs.caseStudyId),
          ]);

          const debrief = await buildDebrief({
            team,
            scoreRow: {
              teamName: scoreResult.teamName,
              ccRemaining: team?.currentCC ?? 0,
              efficiency: scoreResult.efficiency,
            },
            items,
            purchases,
            caseStudy: caseStudy || {},
            startingCC: session.startingCC || 0,
          });

          await scoreResultDB.update(scoreResult.id, { debrief, debriefStatus: 'ready' });
          return debrief;
        })().finally(() => inFlightDebriefs.delete(cacheKey))
      );
    }

    const debrief = await inFlightDebriefs.get(cacheKey);
    res.json({ debrief, debriefStatus: 'ready' });
  } catch (error) {
    console.error('Get debrief error:', error);
    res.status(500).json({ error: 'Failed to generate debrief' });
  }
});

// Get live leaderboard for an active session
router.get('/live/:sessionCode', async (req, res) => {
  try {
    const session = await sessionDB.getByCode(req.params.sessionCode);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    // Fetch all teams
    const teams = await teamDB.getBySession(session.id);
    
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

    if (session.status === 'completed') {
      const [study] = await sessionCaseStudyDB.getBySession(session.id);
      const items = study ? await auctionItemDB.getBySessionCaseStudy(study.id) : [];
      for (const item of items) {
        if (item.status === 'sold' && item.isOptimal && teamScores[item.leadingTeamId]) {
          teamScores[item.leadingTeamId].totalPoints += 100;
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
    if (session.status !== 'completed') return res.json([]);

    const leaderboard = await scoreResultDB.getLeaderboard(session.id);
    
    // Enrich with team data
    const enriched = await Promise.all(leaderboard.map(async (entry) => {
      const team = await teamDB.getById(entry.teamId);
      return {
        ...entry,
        teamName: team?.name || entry.teamName,
        currentCC: team?.currentCC || 0,
      };
    }));

    res.json(enriched);
  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({ error: 'Failed to get leaderboard' });
  }
});

module.exports = router;
