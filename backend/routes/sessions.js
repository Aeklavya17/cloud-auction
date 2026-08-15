const express = require('express');
const router = express.Router();
const { sessionDB, teamDB } = require('../services/db');

// Create a new session
router.post('/', async (req, res) => {
  try {
    const { code, startingCC, maxTeams, teacherId } = req.body;
    if (!code) return res.status(400).json({ error: 'Session code is required' });

    // Check if code already exists
    const existing = await sessionDB.getByCode(code);
    if (existing) return res.status(409).json({ error: 'Session code already exists' });

    const session = await sessionDB.create({ code, startingCC, maxTeams, teacherId });
    res.status(201).json(session);
  } catch (error) {
    console.error('Create session error:', error);
    res.status(500).json({ error: 'Failed to create session' });
  }
});

// Get session by code
router.get('/:code', async (req, res) => {
  try {
    const session = await sessionDB.getByCode(req.params.code);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    // Also get teams for this session
    const teams = await teamDB.getBySession(session.id);
    res.json({ ...session, teams });
  } catch (error) {
    console.error('Get session error:', error);
    res.status(500).json({ error: 'Failed to get session' });
  }
});

// Update session status
router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const result = await sessionDB.update(req.params.id, { status });
    res.json(result);
  } catch (error) {
    console.error('Update session error:', error);
    res.status(500).json({ error: 'Failed to update session' });
  }
});

// List all sessions
router.get('/', async (req, res) => {
  try {
    const sessions = await sessionDB.listAll();
    res.json(sessions);
  } catch (error) {
    console.error('List sessions error:', error);
    res.status(500).json({ error: 'Failed to list sessions' });
  }
});

module.exports = router;
