const express = require('express');
const router = express.Router();
const { checkPinRequest } = require('../services/auth');

// Verify the teacher PIN. Backs the gate on the /teacher page so the passcode list no
// longer has to live in the client bundle. Returns nothing but a boolean — the PIN itself
// never leaves the server, and session powers still require a host token.
router.post('/teacher', (req, res) => {
  if (!checkPinRequest(req, res)) return;
  res.json({ ok: true });
});

module.exports = router;
