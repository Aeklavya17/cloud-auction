const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
require('dotenv').config();

// Firebase & Services
require('./config/firebase'); // Initialize Firebase
const { auctionItemDB, bidDB, teamDB, teamPurchaseDB, sessionDB } = require('./services/db');
const AuctionTimerEngine = require('./services/auctionTimer');
const { calculateScore } = require('./services/scoring');
const { recordOutcome } = require('./services/aiMemory');
const { seedServices } = require('./seed/seedServices');

// Routes
const sessionsRouter = require('./routes/sessions');
const teamsRouter = require('./routes/teams');
const auctionRouter = require('./routes/auction');
const caseStudiesRouter = require('./routes/caseStudies');
const leaderboardRouter = require('./routes/leaderboard');
const aiRouter = require('./routes/ai');
const testRouter = require('./routes/test');

const app = express();
app.use(cors({
  origin: '*', // Allow all origins for local network testing
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

const server = http.createServer(app);
const io = socketIo(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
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
    endpoints: ['/api/sessions', '/api/teams', '/api/auction', '/api/case-studies', '/api/leaderboard', '/api/ai', '/health'],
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
app.use('/api/test', testRouter);

// ==================== SOCKET.IO REAL-TIME ====================
io.on('connection', (socket) => {
  console.log(`⚡ Client connected: ${socket.id}`);

  // Join a session room
  socket.on('joinSession', (sessionCode) => {
    socket.join(sessionCode);
    console.log(`📎 ${socket.id} joined session: ${sessionCode}`);
    socket.emit('joinedSession', { sessionCode, socketId: socket.id });
  });

  // Place a bid
  socket.on('placeBid', async (data) => {
    const { sessionCode, auctionItemId, teamId, teamName, amount } = data;

    try {
      // Get auction item
      const item = await auctionItemDB.getById(auctionItemId);
      if (!item) {
        socket.emit('bidError', { message: 'Auction item not found' });
        return;
      }

      if (item.status !== 'active') {
        socket.emit('bidError', { message: 'Auction item is not active' });
        return;
      }

      // Check if bid is higher than current price
      if (amount <= item.currentPrice) {
        socket.emit('bidError', { message: `Bid must be higher than current price (${item.currentPrice} CC)` });
        return;
      }

      // Check team funds
      const team = await teamDB.getById(teamId);
      if (!team || team.currentCC < amount) {
        socket.emit('bidError', { message: 'Insufficient Cloud Credits' });
        return;
      }

      // Rate limiting: 600ms debounce per team
      const now = Date.now();
      const lastBidTime = socket.lastBidTime || 0;
      if (now - lastBidTime < 600) {
        socket.emit('bidError', { message: 'Bidding too fast! Please wait a moment.' });
        return;
      }
      socket.lastBidTime = now;

      // Check if team is already leading
      if (item.leadingTeamId === teamId) {
        socket.emit('bidError', { message: 'You are already the highest bidder' });
        return;
      }

      // Record the bid
      const bid = await bidDB.create({
        auctionItemId,
        teamId,
        teamName: teamName || team.name,
        amount,
      });

      // Update auction item
      await auctionItemDB.update(auctionItemId, {
        currentPrice: amount,
        leadingTeamId: teamId,
        leadingTeamName: teamName || team.name,
        bidCount: (item.bidCount || 0) + 1,
      });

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
        teamName: teamName || team.name,
        amount,
        bidCount: (item.bidCount || 0) + 1,
        timestamp: new Date().toISOString(),
      });

      io.to(sessionCode).emit('auctionItemUpdated', {
        ...item,
        currentPrice: amount,
        leadingTeamId: teamId,
        leadingTeamName: teamName || team.name,
      });

    } catch (error) {
      console.error('Bid error:', error);
      socket.emit('bidError', { message: 'Failed to place bid' });
    }
  });

  // Start auction for an item
  socket.on('startAuction', async (data) => {
    const { sessionCode, auctionItemId } = data;

    try {
      await auctionItemDB.update(auctionItemId, { status: 'active' });
      
      // Start 30s open bidding timer
      timerEngine.startTimer(sessionCode, auctionItemId, 30000);
      
      // We don't auto-sell after 30s. We just let it sit at 0 until teacher acts.
      timerEngine.onTimerExpire(auctionItemId, async () => {
        // Do nothing automatically, wait for teacher to click Sell or Unsold
      });

      const item = await auctionItemDB.getById(auctionItemId);
      io.to(sessionCode).emit('auctionStarted', {
        auctionItemId,
        item,
        timerDuration: 30000,
      });
    } catch (error) {
      console.error('Start auction error:', error);
      socket.emit('auctionError', { message: 'Failed to start auction' });
    }
  });

  // Initiate the final 5s sale countdown
  socket.on('initiateSale', async (data) => {
    const { sessionCode, auctionItemId } = data;
    try {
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
    const { sessionCode, auctionItemId } = data;
    try {
      timerEngine.stopTimer(auctionItemId);
      const item = await auctionItemDB.getById(auctionItemId);
      if (item) {
        await auctionItemDB.update(auctionItemId, { status: 'unsold' });
        io.to(sessionCode).emit('itemUnsold', { auctionItemId, serviceName: item.serviceName });
      }
    } catch (error) {
      console.error('Mark unsold error:', error);
    }
  });

  // End the entire auction session
  socket.on('endAuction', async (data) => {
    const { sessionCode, sessionId } = data;
    try {
      // 1. Fetch all teams in session
      const teams = await teamDB.getBySession(sessionId);
      
      // 2. Fetch all purchased items
      // (Since we don't have a direct query, we can fetch all items and see which are sold)
      // Actually we can fetch sessionCaseStudy and its items.
      const scsList = await require('./services/db').sessionCaseStudyDB.getBySession(sessionId);
      if (!scsList.length) return;
      const scsId = scsList[0].id;
      const allItems = await auctionItemDB.getBySessionCaseStudy(scsId);

      const teamScores = {};
      teams.forEach(t => teamScores[t.id] = { teamId: t.id, teamName: t.name, score: 0, ccRemaining: t.currentCC, details: [] });

      for (const item of allItems) {
        if (item.status === 'sold' && item.leadingTeamId) {
          const tScore = teamScores[item.leadingTeamId];
          if (tScore) {
            let points = 0;
            if (item.isOptimal) {
              points = 100;
            } else {
              points = 0;
            }
            tScore.score += points;
            tScore.details.push({
              serviceName: item.serviceName,
              isOptimal: item.isOptimal,
              points
            });
          }
        }
      }

      // Add CC efficiency tie-breaker and ensure non-negative
      Object.values(teamScores).forEach(ts => {
        ts.score += Math.floor(ts.ccRemaining / 100);
        ts.score = Math.max(0, ts.score);
      });

      const { scoreResultDB } = require('./services/db');
      
      const results = [];
      for (const ts of Object.values(teamScores)) {
        if (scoreResultDB) {
          await scoreResultDB.create({
            teamId: ts.teamId,
            teamName: ts.teamName,
            sessionCaseStudyId: scsId,
            sessionId: sessionId,
            coverage: 100, // Dummy or computed
            correctness: 100,
            efficiency: Math.floor(ts.ccRemaining / 100),
            redundancyPenalty: 0,
            totalPoints: ts.score,
            details: ts.details
          });
        }
        results.push(ts);
      }
      
      results.sort((a, b) => b.score - a.score);

      // Update session status
      await require('./services/db').sessionDB.update(sessionId, { status: 'completed' });

      io.to(sessionCode).emit('auctionEnded', { results });
    } catch (error) {
      console.error('End auction error:', error);
    }
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log(`💤 Client disconnected: ${socket.id}`);
  });
});

// Handle item sold when timer expires
async function handleItemSold(sessionCode, auctionItemId) {
  try {
    const item = await auctionItemDB.getById(auctionItemId);
    if (!item || item.status !== 'active') return;

    if (item.leadingTeamId) {
      // Item sold to leading team
      await auctionItemDB.update(auctionItemId, { status: 'sold' });

      // Deduct CC from winning team
      const team = await teamDB.getById(item.leadingTeamId);
      if (team) {
        const newCC = team.currentCC - item.currentPrice;
        await teamDB.updateCC(item.leadingTeamId, newCC);

        // Record purchase
        await teamPurchaseDB.create({
          teamId: item.leadingTeamId,
          serviceCatalogId: item.serviceCatalogId,
          serviceName: item.serviceName,
          pricePaid: item.currentPrice,
          sessionCaseStudyId: item.sessionCaseStudyId,
          auctionItemId: item.id,
        });

        // Broadcast
        io.to(sessionCode).emit('itemSold', {
          auctionItemId,
          teamId: item.leadingTeamId,
          teamName: item.leadingTeamName,
          pricePaid: item.currentPrice,
          serviceName: item.serviceName,
        });

        io.to(sessionCode).emit('teamCCUpdated', {
          teamId: item.leadingTeamId,
          currentCC: newCC,
        });
      }
    } else {
      // No bids — item unsold
      await auctionItemDB.update(auctionItemId, { status: 'unsold' });
      io.to(sessionCode).emit('itemUnsold', { auctionItemId, serviceName: item.serviceName });
    }
  } catch (error) {
    console.error('Handle item sold error:', error);
  }
}

// ==================== SERVER START ====================
const PORT = process.env.PORT || 5000;

async function start() {
  // Seed services on first run
  try {
    await seedServices();
  } catch (e) {
    console.warn('Seed warning:', e.message);
  }

  server.listen(PORT, () => {
    console.log(`\n🚀 CloudBid Arena Server v2.0`);
    console.log(`   API:    http://localhost:${PORT}`);
    console.log(`   Socket: http://localhost:${PORT}`);
    console.log(`   AI:     ${process.env.AI_PROVIDER || 'groq'}\n`);

    // Keep-Alive Self Pinger for Render Free Tier (pings /health every 10 minutes)
    const appUrl = process.env.RENDER_EXTERNAL_URL || process.env.APP_URL;
    if (appUrl) {
      console.log(`🔄 Keep-Alive pinger enabled for: ${appUrl}/health`);
      setInterval(() => {
        fetch(`${appUrl}/health`)
          .then(r => r.json())
          .then(d => console.log(`[Keep-Alive] Pinged server: ${d.status}`))
          .catch(e => console.log(`[Keep-Alive] Ping failed:`, e.message));
      }, 10 * 60 * 1000); // Every 10 mins
    }
  });
}

start();