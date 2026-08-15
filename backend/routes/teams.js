const express = require('express');
const router = express.Router();
const { teamDB, sessionDB } = require('../services/db');

// Create / join a team
router.post('/', async (req, res) => {
  try {
    const { sessionCode, teamName, members } = req.body;
    if (!sessionCode || !teamName) {
      return res.status(400).json({ error: 'Session code and team name are required' });
    }

    const session = await sessionDB.getByCode(sessionCode);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    // Check if team already exists
    const existing = await teamDB.getBySessionAndName(session.id, teamName);
    if (existing) return res.json(existing); // Return existing team

    // Check max teams
    const teams = await teamDB.getBySession(session.id);
    if (teams.length >= session.maxTeams) {
      return res.status(400).json({ error: 'Maximum teams reached for this session' });
    }

    const team = await teamDB.create({
      sessionId: session.id,
      name: teamName,
      currentCC: session.startingCC,
      members: members || [],
    });

    res.status(201).json(team);
  } catch (error) {
    console.error('Create team error:', error);
    res.status(500).json({ error: 'Failed to create team' });
  }
});

// Get team by session and name
router.get('/:sessionCode/:teamName', async (req, res) => {
  try {
    const session = await sessionDB.getByCode(req.params.sessionCode);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const team = await teamDB.getBySessionAndName(session.id, req.params.teamName);
    if (!team) return res.status(404).json({ error: 'Team not found' });

    res.json(team);
  } catch (error) {
    console.error('Get team error:', error);
    res.status(500).json({ error: 'Failed to get team' });
  }
});

// Get teams for a session
router.get('/session/:sessionCode', async (req, res) => {
  try {
    const session = await sessionDB.getByCode(req.params.sessionCode);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const teams = await teamDB.getBySession(session.id);
    res.json(teams);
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
    res.json(team);
  } catch (error) {
    console.error('Get team error:', error);
    res.status(500).json({ error: 'Failed to get team' });
  }
});

module.exports = router;
