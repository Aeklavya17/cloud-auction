const express = require('express');
const router = express.Router();
const { teamDB, sessionDB, publicTeam } = require('../services/db');
const { newToken, hashTeamToken, verifyTeamToken } = require('../services/auth');

// Create / join a team
router.post('/', async (req, res) => {
  try {
    const { sessionCode, teamName, members = [], teamToken } = req.body;
    if (typeof sessionCode !== 'string' || !sessionCode.trim() ||
        typeof teamName !== 'string' || !teamName.trim() || teamName.length > 100) {
      return res.status(400).json({ error: 'Session code and team name are required' });
    }
    if (!Array.isArray(members) || members.length > 30 ||
        members.some(name => typeof name !== 'string' || name.length > 100)) {
      return res.status(400).json({ error: 'Enter up to 30 valid member names' });
    }

    const session = await sessionDB.getByCode(sessionCode.trim());
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const token = newToken();
    const result = await teamDB.register(session.id, teamName.trim(), members.map(name => name.trim()).filter(Boolean), hashTeamToken(token));
    if (result.error) return res.status(result.status).json({ error: result.error });
    if (!result.created && !verifyTeamToken(result.team, teamToken)) {
      return res.status(409).json({ error: 'That team already exists. Use the browser that registered it or choose a different name.' });
    }
    res.set('Cache-Control', 'no-store');
    res.status(result.created ? 201 : 200).json({
      ...publicTeam(result.team), members: result.team.members, teamToken: result.created ? token : teamToken,
    });
  } catch (error) {
    console.error('Create team error:', error);
    res.status(500).json({ error: 'Failed to create team' });
  }
});

// Get teams for a session
router.get('/session/:sessionCode', async (req, res) => {
  try {
    const session = await sessionDB.getByCode(req.params.sessionCode);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const teams = await teamDB.getBySession(session.id);
    res.json(teams.map(publicTeam));
  } catch (error) {
    console.error('Get teams error:', error);
    res.status(500).json({ error: 'Failed to get teams' });
  }
});

// Get team by ID
router.get('/id/:teamId', async (req, res) => {
  try {
    const team = await teamDB.getById(req.params.teamId);
    if (!team) return res.status(404).json({ error: 'Team not found' });
    res.json(publicTeam(team));
  } catch (error) {
    console.error('Get team error:', error);
    res.status(500).json({ error: 'Failed to get team' });
  }
});

// Get team by session and name
router.get('/:sessionCode/:teamName', async (req, res) => {
  try {
    const session = await sessionDB.getByCode(req.params.sessionCode);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const team = await teamDB.getBySessionAndName(session.id, req.params.teamName);
    if (!team) return res.status(404).json({ error: 'Team not found' });

    res.json(publicTeam(team));
  } catch (error) {
    console.error('Get team error:', error);
    res.status(500).json({ error: 'Failed to get team' });
  }
});

module.exports = router;
