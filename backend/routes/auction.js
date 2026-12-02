const express = require('express');
const router = express.Router();
const {
  auctionItemDB, serviceCatalogDB, bidDB, teamDB, teamPurchaseDB,
  sessionDB, sessionCaseStudyDB, settleItemSaleTransaction, publicAuctionItem,
} = require('../services/db');
const { safeEqual, requireTeacher } = require('../services/auth');

router.get('/live/:code', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const session = await sessionDB.getByCode(req.params.code);
    if (!session) return res.status(404).json({ error: 'Session not found' });
    const teamId = typeof req.query.teamId === 'string' ? req.query.teamId.trim() : '';
    const [[study], initialTeam] = await Promise.all([
      sessionCaseStudyDB.getBySession(session.id),
      teamId ? teamDB.getById(teamId) : null,
    ]);
    let team = initialTeam;
    let items = study ? await auctionItemDB.getBySessionCaseStudy(study.id) : [];
    const due = items.find(item => item.status === 'active' && item.salePending && item.timerEndsAt <= Date.now());
    if (due) {
      await settleItemSaleTransaction(due.id, { requireDue: true });
      [items, team] = await Promise.all([
        auctionItemDB.getBySessionCaseStudy(study.id),
        teamId ? teamDB.getById(teamId) : null,
      ]);
    }
    const active = items.find(item => item.status === 'active');
    const revision = active ? `${active.id}:${active.bidCount}` : '';
    const bids = active && revision !== req.query.revision ? await bidDB.getByAuctionItem(active.id) : null;
    const isHost = session.hostToken && safeEqual(req.get('x-host-token'), session.hostToken);
    res.json({
      status: session.status,
      serverTime: Date.now(),
      items: isHost ? items : items.map(publicAuctionItem),
      currentCC: team?.sessionId === session.id ? team.currentCC : null,
      revision,
      bids: bids?.slice(0, 20) ?? null,
    });
  } catch (error) {
    console.error('Get live auction error:', error.message);
    res.status(500).json({ error: 'Failed to sync auction' });
  }
});

// Get auction items for a session case study
router.get('/items/:sessionCaseStudyId', async (req, res) => {
  try {
    const items = await auctionItemDB.getBySessionCaseStudy(req.params.sessionCaseStudyId);
    res.json(items.map(publicAuctionItem));
  } catch (error) {
    console.error('Get auction items error:', error);
    res.status(500).json({ error: 'Failed to get auction items' });
  }
});

// Get a single auction item
router.get('/items/item/:auctionItemId', async (req, res) => {
  try {
    const item = await auctionItemDB.getById(req.params.auctionItemId);
    if (!item) return res.status(404).json({ error: 'Auction item not found' });
    res.json(publicAuctionItem(item));
  } catch (error) {
    console.error('Get auction item error:', error);
    res.status(500).json({ error: 'Failed to get auction item' });
  }
});

// Create auction items from service catalog for a session case study
router.post('/items/generate', requireTeacher, async (req, res) => {
  try {
    const { sessionCaseStudyId, serviceIds } = req.body;
    if (!sessionCaseStudyId || !serviceIds || !serviceIds.length) {
      return res.status(400).json({ error: 'sessionCaseStudyId and serviceIds are required' });
    }

    const items = [];
    for (const serviceId of serviceIds) {
      const service = await serviceCatalogDB.getById(serviceId);
      if (service) {
        const item = await auctionItemDB.create({
          sessionCaseStudyId,
          serviceCatalogId: service.id,
          serviceName: service.name,
          serviceProvider: service.provider,
          serviceCategory: service.category,
          serviceDescription: service.description,
          basePrice: service.basePrice,
        });
        items.push(item);
      }
    }

    res.status(201).json(items);
  } catch (error) {
    console.error('Generate auction items error:', error);
    res.status(500).json({ error: 'Failed to generate auction items' });
  }
});

// Get bids for an auction item
router.get('/bids/:auctionItemId', async (req, res) => {
  try {
    const bids = await bidDB.getByAuctionItem(req.params.auctionItemId);
    res.json(bids);
  } catch (error) {
    console.error('Get bids error:', error);
    res.status(500).json({ error: 'Failed to get bids' });
  }
});

// Get all services from catalog
router.get('/services', async (req, res) => {
  try {
    const { provider, category } = req.query;
    let services;
    if (provider) {
      services = await serviceCatalogDB.getByProvider(provider);
    } else if (category) {
      services = await serviceCatalogDB.getByCategory(category);
    } else {
      services = await serviceCatalogDB.listAll();
    }
    res.json(services);
  } catch (error) {
    console.error('Get services error:', error);
    res.status(500).json({ error: 'Failed to get services' });
  }
});

// Get team purchases
router.get('/purchases/:teamId', async (req, res) => {
  try {
    const purchases = await teamPurchaseDB.getByTeam(req.params.teamId);
    res.json(purchases);
  } catch (error) {
    console.error('Get purchases error:', error);
    res.status(500).json({ error: 'Failed to get purchases' });
  }
});

module.exports = router;
