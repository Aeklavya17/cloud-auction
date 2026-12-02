const express = require('express');
const router = express.Router();
const { sessionDB, teamDB, stripSecrets, publicTeam } = require('../services/db');
const { newToken, checkPinRequest, requireTeacher } = require('../services/auth');

// Create a new session
router.post('/', requireTeacher, async (req, res) => {
  try {
    const { code, startingCC, maxTeams, teacherId } = req.body;
    if (!code) return res.status(400).json({ error: 'Session code is required' });

    // Check if code already exists
    const existing = await sessionDB.getByCode(code);
    if (existing) return res.status(409).json({ error: 'Session code already exists' });

    const session = await sessionDB.create({ code, startingCC, maxTeams, teacherId, hostToken: newToken() });

    // The one response that carries the host token. Whoever created the session is the
    // teacher; every later request for it has to present the teacher PIN.
    res.status(201).json(session);
  } catch (error) {
    console.error('Create session error:', error);
    res.status(500).json({ error: 'Failed to create session' });
  }
});

// Re-issue the host token to a teacher who can prove the PIN. Needed after a page reload
// or on a second device, since the token only ever crosses the wire at creation time.
router.post('/:code/host-token', async (req, res) => {
  try {
    if (!checkPinRequest(req, res)) return;

    const session = await sessionDB.getByCode(req.params.code);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    // Sessions created before host tokens existed have none. Mint one on first claim so
    // an in-progress class keeps working without a migration.
    let hostToken = session.hostToken;
    if (!hostToken) {
      hostToken = newToken();
      await sessionDB.update(session.id, { hostToken });
    }

    res.json({ hostToken, sessionId: session.id, code: session.code });
  } catch (error) {
    console.error('Host token error:', error);
    res.status(500).json({ error: 'Failed to issue host token' });
  }
});

// Get session by code
router.get('/:code', async (req, res) => {
  try {
    const session = await sessionDB.getByCode(req.params.code);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    // Also get teams for this session
    const teams = await teamDB.getBySession(session.id);
    res.json({ ...stripSecrets(session), teams: teams.map(publicTeam) });
  } catch (error) {
    console.error('Get session error:', error);
    res.status(500).json({ error: 'Failed to get session' });
  }
});

// Update session status
router.patch('/:id/status', requireTeacher, async (req, res) => {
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
    res.json(sessions.map(stripSecrets));
  } catch (error) {
    console.error('List sessions error:', error);
    res.status(500).json({ error: 'Failed to list sessions' });
  }
});

module.exports = router;
