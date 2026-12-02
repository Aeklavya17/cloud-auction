const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
require('dotenv').config();

// Firebase & Services
const { db } = require('./config/firebase');
if (!db) throw new Error('Configure Firebase credentials before starting the API');
const {
  auctionItemDB,
  teamDB,
  teamPurchaseDB,
  sessionDB,
  sessionCaseStudyDB,
  scoreResultDB,
  caseStudyDB,
  placeBidTransaction,
  settleItemSaleTransaction,
  publicAuctionItem,
} = require('./services/db');
const AuctionTimerEngine = require('./services/auctionTimer');
const { computeAuctionScore, buildDebrief } = require('./services/scoring');
const { recordOutcome } = require('./services/aiMemory');
const { seedServices } = require('./seed/seedServices');
const { getTeacherPin, safeEqual, verifyTeamToken } = require('./services/auth');

// Routes
const sessionsRouter = require('./routes/sessions');
const teamsRouter = require('./routes/teams');
const auctionRouter = require('./routes/auction');
const caseStudiesRouter = require('./routes/caseStudies');
const leaderboardRouter = require('./routes/leaderboard');
const aiRouter = require('./routes/ai');
const testRouter = require('./routes/test');
const authRouter = require('./routes/auth');

const app = express();
const isProduction = process.env.NODE_ENV === 'production';
const allowedOrigins = (process.env.CORS_ORIGINS || '').split(',').map(origin => origin.trim()).filter(Boolean);
if (isProduction && !allowedOrigins.length) throw new Error('Set CORS_ORIGINS to the frontend origin');

const origin = allowedOrigins.length ? allowedOrigins : '*';
app.use(cors({
  origin,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

const server = http.createServer(app);
const io = socketIo(server, {
  cors: { origin, methods: ['GET', 'POST'] },
  allowRequest: (req, callback) => {
    const requestOrigin = req.headers.origin;
    callback(null, !requestOrigin || origin === '*' || origin.includes(requestOrigin));
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

// Initialize auction timer engine
const timerEngine = new AuctionTimerEngine(io);

// ==================== REST API ROUTES ====================
app.get('/', (req, res) => {
  res.json({
    name: 'CloudBid Arena API',
    version: '2.0.0',
    status: 'online 🚀',
    uptime: `${Math.floor(process.uptime())}s`,
    timestamp: new Date().toISOString(),
    endpoints: ['/api/sessions', '/api/teams', '/api/auction', '/api/case-studies', '/api/leaderboard', '/api/ai', '/api/auth', '/health'],
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: Date.now(),
    message: 'CloudBid Arena Server is Active and Healthy 🟢'
  });
});

app.use('/api/sessions', sessionsRouter);
app.use('/api/teams', teamsRouter);
app.use('/api/auction', auctionRouter);
app.use('/api/case-studies', caseStudiesRouter);
app.use('/api/leaderboard', leaderboardRouter);
app.use('/api/ai', aiRouter);
if (!isProduction) app.use('/api/test', testRouter);
app.use('/api/auth', authRouter);

// ==================== SOCKET AUTHORIZATION ====================
// Every student in the room knows the session code, so the code alone authorizes nothing.
// Teacher powers require the session's host token; bids are attributed to whichever team
// the socket identified as, never to a team id supplied in the bid payload.

function requireHost(socket, sessionCode) {
  if (socket.data?.isHost && socket.data.sessionCode === sessionCode) return true;
  socket.emit('authError', { message: 'Not authorized to control this auction' });
  console.warn(`🚫 Unauthorized teacher action from ${socket.id} on session ${sessionCode}`);
  return false;
}

// Bid rate limit keyed by team rather than socket — a second browser tab is a second
// socket, which made the old per-socket debounce trivial to bypass.
const BID_COOLDOWN_MS = 600;
const lastBidByTeam = new Map(); // teamId -> timestamp

function sweepBidCooldowns(now) {
  if (lastBidByTeam.size < 64) return; // cheap: only worth walking once it has grown
  for (const [teamId, at] of lastBidByTeam) {
    if (now - at > 10 * 60 * 1000) lastBidByTeam.delete(teamId);
  }
}

// Maps a placeBidTransaction rejection to the message the client already renders.
function bidErrorMessage(result) {
  switch (result.code) {
    case 'ITEM_NOT_FOUND': return 'Auction item not found';
    case 'NOT_ACTIVE': return 'Auction item is not active';
    case 'INVALID_AMOUNT': return 'Bid must be a positive whole number';
    case 'TOO_LOW': return `Bid must be higher than current price (${result.currentPrice} CC)`;
    case 'ALREADY_LEADING': return 'You are already the highest bidder';
    case 'TEAM_NOT_FOUND': return 'Team not found';
    case 'INSUFFICIENT': return 'Insufficient Cloud Credits';
    default: return 'Failed to place bid';
  }
}

// ==================== SOCKET.IO REAL-TIME ====================
io.on('connection', (socket) => {
  console.log(`⚡ Client connected: ${socket.id}`);

  // Join a session room
  socket.on('joinSession', (sessionCode) => {
    if (typeof sessionCode !== 'string' || !sessionCode || sessionCode.length > 100) return;
    socket.join(sessionCode);
    console.log(`📎 ${socket.id} joined session: ${sessionCode}`);
    socket.emit('joinedSession', { sessionCode, socketId: socket.id });
  });

  // Prove possession of the session's host token. Until this succeeds the socket cannot
  // start items, sell, mark unsold, or end the auction.
  socket.on('authenticateHost', async (data) => {
    const { sessionCode, hostToken } = data || {};
    try {
      const session = await sessionDB.getByCode(sessionCode);
      if (!session || !session.hostToken || !hostToken || !safeEqual(hostToken, session.hostToken)) {
        socket.emit('authError', { message: 'Invalid host credentials for this session' });
        return;
      }

      socket.data.isHost = true;
      socket.data.sessionCode = sessionCode;
      socket.data.sessionId = session.id;
      console.log(`🎓 Host authenticated on ${sessionCode}: ${socket.id}`);
      socket.emit('hostAuthenticated', { sessionCode, sessionId: session.id });
    } catch (error) {
      console.error('Host auth error:', error);
      socket.emit('authError', { message: 'Host authentication failed' });
    }
  });

  // Bind this socket to one team. Bids are attributed from here, so a student cannot bid
  // as a rival team by editing the payload.
  socket.on('identifyTeam', async (data) => {
    const { sessionCode, teamId, teamToken } = data || {};
    delete socket.data.teamId;
    delete socket.data.teamSessionCode;
    try {
      const session = await sessionDB.getByCode(sessionCode);
      const team = typeof teamId === 'string' && teamId ? await teamDB.getById(teamId) : null;
      if (!session || !team || team.sessionId !== session.id || !verifyTeamToken(team, teamToken)) {
        socket.emit('authError', { message: 'This browser is not registered to bid for that team. Open the auction from Student Join.' });
        return;
      }

      socket.data.teamId = team.id;
      socket.data.teamName = team.name;
      socket.data.teamSessionCode = sessionCode;
      socket.emit('teamIdentified', { teamId: team.id, teamName: team.name });
    } catch (error) {
      console.error('Team identify error:', error);
      socket.emit('authError', { message: 'Failed to identify team' });
    }
  });

  // Place a bid
  socket.on('placeBid', async (data) => {
    const { sessionCode, auctionItemId, teamId: claimedTeamId, amount } = data || {};

    try {
      // Identity comes from the socket, not the payload.
      const teamId = socket.data?.teamId;
      if (!teamId || socket.data.teamSessionCode !== sessionCode) {
        socket.emit('bidError', { message: 'Rejoin the session before bidding' });
        return;
      }
      if (claimedTeamId && claimedTeamId !== teamId) {
        console.warn(`🚫 ${socket.id} tried to bid as ${claimedTeamId} while identified as ${teamId}`);
        socket.emit('bidError', { message: 'You can only bid for your own team' });
        return;
      }

      const now = Date.now();
      if (now - (lastBidByTeam.get(teamId) || 0) < BID_COOLDOWN_MS) {
        socket.emit('bidError', { message: 'Bidding too fast! Please wait a moment.' });
        return;
      }
      lastBidByTeam.set(teamId, now);
      sweepBidCooldowns(now);

      // Validate and write as one atomic step, so simultaneous bids cannot both pass the
      // "higher than current price" check against the same stale value.
      const result = await placeBidTransaction({ auctionItemId, teamId, amount });
      if (!result.ok) {
        socket.emit('bidError', { message: bidErrorMessage(result) });
        return;
      }

      const { item } = result;

      // Restart the 30s timer on a new bid
      timerEngine.startTimer(sessionCode, auctionItemId, 30000);
      timerEngine.onTimerExpire(auctionItemId, async () => {
        // Do nothing automatically, wait for teacher to click Sell or Unsold
      });
      // Emit a specific event if needed, but auctionStarted with timerDuration can just act as a timer reset
      io.to(sessionCode).emit('timerReset', { timerDuration: 30000 });
      // Broadcast to all in session
      io.to(sessionCode).emit('bidPlaced', {
        auctionItemId,
        teamId,
        teamName: item.leadingTeamName,
        amount,
        bidCount: item.bidCount,
        timestamp: new Date().toISOString(),
      });

      io.to(sessionCode).emit('auctionItemUpdated', publicAuctionItem(item));

    } catch (error) {
      console.error('Bid error:', error);
      socket.emit('bidError', { message: 'Failed to place bid' });
    }
  });

  // Start auction for an item
  socket.on('startAuction', async (data) => {
    const { sessionCode, auctionItemId } = data || {};
    if (!requireHost(socket, sessionCode)) return;

    try {
      const item = await auctionItemDB.transition(socket.data.sessionId, auctionItemId, 'start');
      if (!item) return socket.emit('auctionError', { message: 'This item cannot start. Finish any live item first.' });

      // Start 30s open bidding timer
      timerEngine.startTimer(sessionCode, auctionItemId, 30000);

      // We don't auto-sell after 30s. We just let it sit at 0 until teacher acts.
      timerEngine.onTimerExpire(auctionItemId, async () => {
        // Do nothing automatically, wait for teacher to click Sell or Unsold
      });

      io.to(sessionCode).emit('auctionStarted', {
        auctionItemId,
        item: publicAuctionItem(item),
        timerDuration: 30000,
      });
    } catch (error) {
      console.error('Start auction error:', error);
      socket.emit('auctionError', { message: 'Failed to start auction' });
    }
  });

  // Initiate the final 5s sale countdown
  socket.on('initiateSale', async (data) => {
    const { sessionCode, auctionItemId } = data || {};
    if (!requireHost(socket, sessionCode)) return;

    try {
      const item = await auctionItemDB.transition(socket.data.sessionId, auctionItemId, 'sale');
      if (!item) return socket.emit('auctionError', { message: 'This item cannot enter final call' });
      timerEngine.startTimer(sessionCode, auctionItemId, 5000);
      timerEngine.onTimerExpire(auctionItemId, async () => {
        await handleItemSold(sessionCode, auctionItemId);
      });
      io.to(sessionCode).emit('saleInitiated', { auctionItemId, timerDuration: 5000 });
    } catch (error) {
      console.error('Initiate sale error:', error);
    }
  });

  // Mark item as unsold and skip it
  socket.on('markUnsold', async (data) => {
    const { sessionCode, auctionItemId } = data || {};
    if (!requireHost(socket, sessionCode)) return;

    try {
      const item = await auctionItemDB.transition(socket.data.sessionId, auctionItemId, 'skip');
      if (item) {
        timerEngine.stopTimer(auctionItemId);
        io.to(sessionCode).emit('itemUnsold', { auctionItemId, serviceName: item.serviceName });
      } else {
        socket.emit('auctionError', { message: 'Only live items without bids can be skipped' });
      }
    } catch (error) {
      console.error('Mark unsold error:', error);
    }
  });

  // End the entire auction session
  socket.on('endAuction', async (data) => {
    const { sessionCode } = data || {};
    if (!requireHost(socket, sessionCode)) return;

    // Taken from the authenticated socket, not the payload — otherwise a host of one
    // session could end someone else's.
    const sessionId = socket.data.sessionId;

    try {
      const session = await sessionDB.getById(sessionId);
      if (!session || session.status === 'completed') return;

      const scsList = await sessionCaseStudyDB.getBySession(sessionId);
      if (!scsList.length) return;
      const scs = scsList[0];
      const allItems = await auctionItemDB.getBySessionCaseStudy(scs.id);
      if (allItems.some(item => item.status === 'active')) {
        return socket.emit('auctionError', { message: 'Finish the live item before ending the auction' });
      }
      const teams = await teamDB.getBySession(sessionId);

      // Deterministic scoring — same numbers the game has always produced.
      const results = computeAuctionScore({ teams, items: allItems });

      // Persist scores, reusing an existing row if the teacher ends the auction twice.
      // scoreResultDB.getBySessionAndTeam does .limit(1) with no ordering, so duplicate
      // rows would make the results page pick one arbitrarily.
      const savedScores = {};
      for (const row of results) {
        const existing = await scoreResultDB.getBySessionAndTeam(sessionId, row.teamId);
        const payload = {
          teamId: row.teamId,
          teamName: row.teamName,
          sessionCaseStudyId: scs.id,
          sessionId,
          coverage: row.optimalCount,
          correctness: row.details.filter(d => d.isOptimal).length,
          efficiency: row.efficiency,
          redundancyPenalty: 0,
          totalPoints: row.score,
          details: row.details,
          debriefStatus: 'pending',
          debrief: null,
        };

        if (existing) {
          await scoreResultDB.update(existing.id, payload);
          savedScores[row.teamId] = { ...existing, ...payload };
        } else {
          savedScores[row.teamId] = await scoreResultDB.create(payload);
        }
      }

      await sessionDB.update(sessionId, { status: 'completed' });

      // Tell everyone the auction is over *before* touching the AI. Scores are final
      // at this point; the written review streams in behind it.
      io.to(sessionCode).emit('auctionEnded', { results });

      generateDebriefsInBackground({
        sessionCode,
        session,
        scs,
        teams,
        results,
        savedScores,
        allItems,
      });
    } catch (error) {
      console.error('End auction error:', error);
    }
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log(`💤 Client disconnected: ${socket.id}`);
  });
});

// Generate each team's written architecture review after the auction has already ended.
//
// Deliberately not awaited by the endAuction handler: with 8 teams this is 8 sequential
// LLM calls, and the teacher should not watch a frozen button while the class waits.
// Teams are typically still navigating to /results while this runs, so the review is
// usually cached by the time they arrive. GET /api/leaderboard/debrief regenerates on
// demand for anyone who beats it or reloads after a restart.
async function generateDebriefsInBackground({ sessionCode, session, scs, teams, results, savedScores, allItems }) {
  try {
    const caseStudy = (await caseStudyDB.getById(scs.caseStudyId)) || {};
    const startingCC = session?.startingCC || 0;

    await Promise.allSettled(
      results.map(async (row) => {
        const saved = savedScores[row.teamId];
        if (!saved) return;

        try {
          const purchases = await teamPurchaseDB.getByTeamAndSession(row.teamId, scs.id);
          const debrief = await buildDebrief({
            team: teams.find(t => t.id === row.teamId),
            scoreRow: row,
            items: allItems,
            purchases,
            caseStudy,
            startingCC,
          });

          await scoreResultDB.update(saved.id, { debrief, debriefStatus: 'ready' });
        } catch (error) {
          console.error(`Debrief failed for team ${row.teamName}:`, error.message);
          await scoreResultDB.update(saved.id, { debriefStatus: 'failed' }).catch(() => {});
        }
      })
    );

    io.to(sessionCode).emit('debriefReady', { sessionCode });

    // Close the AI-memory loop: record how achievable this generated answer key turned
    // out to be, so future case studies with similar tags get better few-shot examples.
    const optimalItems = allItems.filter(i => i.isOptimal);
    if (optimalItems.length) {
      const bestCoverage = Math.max(0, ...results.map(r => r.optimalCount / optimalItems.length));
      await recordOutcome(
        caseStudy.tags || [],
        caseStudy.rawText || '',
        optimalItems.map(i => i.serviceName),
        bestCoverage
      ).catch(e => console.warn('recordOutcome failed:', e.message));
    }
  } catch (error) {
    console.error('Background debrief generation error:', error.message);
  }
}

// Handle item sold when timer expires
async function handleItemSold(sessionCode, auctionItemId) {
  try {
    // Flip the item, deduct credits and record the purchase atomically. The status
    // re-check inside makes a duplicate sale timer a no-op instead of a double charge.
    const result = await settleItemSaleTransaction(auctionItemId, { requireDue: true });
    if (!result.ok) return;

    const { item } = result;

    if (!result.sold) {
      // No bids — item unsold
      io.to(sessionCode).emit('itemUnsold', { auctionItemId, serviceName: item.serviceName });
      return;
    }

    io.to(sessionCode).emit('itemSold', {
      auctionItemId,
      teamId: item.leadingTeamId,
      teamName: item.leadingTeamName,
      pricePaid: item.currentPrice,
      serviceName: item.serviceName,
    });

    io.to(sessionCode).emit('teamCCUpdated', {
      teamId: item.leadingTeamId,
      currentCC: result.newCC,
    });
  } catch (error) {
    console.error('Handle item sold error:', error);
  }
}

// ==================== SERVER START ====================
const PORT = process.env.PORT || 5000;

async function start() {
  // Resolve the teacher PIN up front so it appears in the boot log rather than on the
  // first login attempt.
  if (isProduction && !process.env.TEACHER_PIN?.trim()) {
    throw new Error('Set TEACHER_PIN in the hosting environment');
  }
  getTeacherPin();

  // Seed services on first run
  try {
    await seedServices();
  } catch (e) {
    if (isProduction) throw e;
    console.warn('Seed warning:', e.message);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🚀 CloudBid Arena Server v2.0`);
    console.log(`   API:    http://localhost:${PORT}`);
    console.log(`   Socket: http://localhost:${PORT}`);
    console.log(`   AI:     ${process.env.AI_PROVIDER || 'groq'}\n`);
  });
}

start().catch(error => {
  console.error('API startup failed:', error.message);
  process.exitCode = 1;
});
