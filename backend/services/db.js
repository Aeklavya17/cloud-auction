const { db } = require('../config/firebase');
const { COLLECTIONS } = require('../models/collections');

// ==================== SESSIONS ====================
const sessionsRef = db.collection(COLLECTIONS.SESSIONS);

const sessionDB = {
  async create(data) {
    const docRef = sessionsRef.doc();
    const session = {
      id: docRef.id,
      code: data.code,
      teacherId: data.teacherId || 'anonymous',
      status: 'created',
      startingCC: data.startingCC || 10000,
      maxTeams: data.maxTeams || 8,
      createdAt: new Date().toISOString(),
      seasonTag: data.seasonTag || new Date().getFullYear().toString(),
      // Secret that authorizes teacher-only socket events for this session. Must never
      // reach a student — route responses go through stripSecrets() below.
      hostToken: data.hostToken || null,
    };
    await docRef.set(session);
    return session;
  },

  async getByCode(code) {
    const snap = await sessionsRef.where('code', '==', code).limit(1).get();
    if (snap.empty) return null;
    return snap.docs[0].data();
  },

  async getById(id) {
    const doc = await sessionsRef.doc(id).get();
    return doc.exists ? doc.data() : null;
  },

  async update(id, data) {
    await sessionsRef.doc(id).update(data);
    return { id, ...data };
  },

  async listAll() {
    const snap = await sessionsRef.orderBy('createdAt', 'desc').get();
    return snap.docs.map(d => d.data());
  },
};

// Remove server-only fields before a session document goes out over the REST API.
// /api/sessions and /api/sessions/:code are both unauthenticated — /admin lists every
// session — so spreading a raw session doc into a response would hand out host tokens.
function stripSecrets(session) {
  if (!session) return session;
  const { hostToken, ...safe } = session;
  return safe;
}

// ==================== TEAMS ====================
const teamsRef = db.collection(COLLECTIONS.TEAMS);

function publicTeam({ joinTokenHash, lastHintAt, members, ...team }) {
  return team;
}

function publicAuctionItem({ isOptimal, aiRationale, ...item }) {
  return item;
}

function publicCaseStudy({ referenceServices, ...caseStudy }) {
  return caseStudy;
}

const teamDB = {
  async register(sessionId, name, members, joinTokenHash) {
    const ref = teamsRef.doc();
    return db.runTransaction(async tx => {
      const sessionRef = sessionsRef.doc(sessionId);
      const session = (await tx.get(sessionRef)).data();
      if (!session) return { error: 'Session not found', status: 404 };
      const teams = await tx.get(teamsRef.where('sessionId', '==', sessionId));
      const existing = teams.docs.find(doc => doc.data().name.toLowerCase() === name.toLowerCase());
      if (existing) return { team: existing.data(), created: false };
      if (session.status === 'completed') return { error: 'This auction has ended', status: 409 };
      if (teams.size >= session.maxTeams) return { error: 'Maximum teams reached for this session', status: 409 };
      const team = {
        id: ref.id, sessionId, name, members, joinTokenHash,
        currentCC: session.startingCC, createdAt: new Date().toISOString(),
      };
      tx.set(ref, team);
      tx.update(sessionRef, { teamRegistrationVersion: (session.teamRegistrationVersion || 0) + 1 });
      return { team, created: true };
    });
  },

  async create(data) {
    const docRef = teamsRef.doc();
    const team = {
      id: docRef.id,
      sessionId: data.sessionId,
      name: data.name,
      currentCC: data.currentCC,
      members: data.members || [],
      createdAt: new Date().toISOString(),
    };
    await docRef.set(team);
    return team;
  },

  async getById(id) {
    const doc = await teamsRef.doc(id).get();
    return doc.exists ? doc.data() : null;
  },

  async getBySessionAndName(sessionId, name) {
    const snap = await teamsRef
      .where('sessionId', '==', sessionId)
      .where('name', '==', name)
      .limit(1)
      .get();
    return snap.empty ? null : snap.docs[0].data();
  },

  async getBySession(sessionId) {
    const snap = await teamsRef.where('sessionId', '==', sessionId).get();
    return snap.docs.map(d => d.data());
  },

  async update(id, data) {
    await teamsRef.doc(id).update(data);
  },

  async updateCC(id, newCC) {
    await teamsRef.doc(id).update({ currentCC: newCC });
  },

  async reserveHint(id) {
    const ref = teamsRef.doc(id);
    return db.runTransaction(async tx => {
      const team = (await tx.get(ref)).data();
      const now = Date.now();
      if (!team || now - (team.lastHintAt || 0) < 15000) return false;
      tx.update(ref, { lastHintAt: now });
      return true;
    });
  },
};

// ==================== CASE STUDIES ====================
const caseStudiesRef = db.collection(COLLECTIONS.CASE_STUDIES);

const caseStudyDB = {
  async create(data) {
    const docRef = caseStudiesRef.doc();
    const cs = {
      id: docRef.id,
      title: data.title,
      rawText: data.rawText,
      fileUrl: data.fileUrl || null,
      tags: data.tags || [],
      referenceServices: data.referenceServices || [],
      createdAt: new Date().toISOString(),
    };
    await docRef.set(cs);
    return cs;
  },

  async getById(id) {
    const doc = await caseStudiesRef.doc(id).get();
    return doc.exists ? doc.data() : null;
  },

  async update(id, data) {
    await caseStudiesRef.doc(id).update(data);
    return { id, ...data };
  },

  async listAll() {
    const snap = await caseStudiesRef.orderBy('createdAt', 'desc').get();
    return snap.docs.map(d => d.data());
  },
};

// ==================== SESSION CASE STUDIES ====================
const sessionCaseStudiesRef = db.collection(COLLECTIONS.SESSION_CASE_STUDIES);

const sessionCaseStudyDB = {
  async create(data) {
    const docRef = sessionCaseStudiesRef.doc();
    const scs = {
      id: docRef.id,
      sessionId: data.sessionId,
      caseStudyId: data.caseStudyId,
      order: data.order || 0,
      status: 'uploaded',
      createdAt: new Date().toISOString(),
    };
    await docRef.set(scs);
    return scs;
  },

  async getById(id) {
    const doc = await sessionCaseStudiesRef.doc(id).get();
    return doc.exists ? doc.data() : null;
  },

  async getBySession(sessionId) {
    const snap = await sessionCaseStudiesRef.where('sessionId', '==', sessionId).get();
    return snap.docs.map(d => d.data()).sort((a, b) => (a.order || 0) - (b.order || 0));
  },

  async update(id, data) {
    await sessionCaseStudiesRef.doc(id).update(data);
  },
};

// ==================== SERVICE CATALOG ====================
const serviceCatalogRef = db.collection(COLLECTIONS.SERVICE_CATALOG);

const serviceCatalogDB = {
  async create(data) {
    const docRef = serviceCatalogRef.doc();
    const service = {
      id: docRef.id,
      name: data.name,
      provider: data.provider,
      category: data.category,
      description: data.description,
      basePrice: data.basePrice,
      icon: data.icon || null,
    };
    await docRef.set(service);
    return service;
  },

  async getById(id) {
    const doc = await serviceCatalogRef.doc(id).get();
    return doc.exists ? doc.data() : null;
  },

  async getByProvider(provider) {
    const snap = await serviceCatalogRef.where('provider', '==', provider).get();
    return snap.docs.map(d => d.data());
  },

  async getByCategory(category) {
    const snap = await serviceCatalogRef.where('category', '==', category).get();
    return snap.docs.map(d => d.data());
  },

  async listAll(limit) {
    const query = limit === undefined ? serviceCatalogRef : serviceCatalogRef.limit(limit);
    const snap = await query.get();
    return snap.docs.map(d => d.data());
  },
};

// ==================== AUCTION ITEMS ====================
const auctionItemsRef = db.collection(COLLECTIONS.AUCTION_ITEMS);

const auctionItemDB = {
  async create(data) {
    const docRef = auctionItemsRef.doc();
    const item = {
      id: docRef.id,
      sessionCaseStudyId: data.sessionCaseStudyId,
      serviceCatalogId: data.serviceCatalogId,
      serviceName: data.serviceName || '',
      serviceProvider: data.serviceProvider || '',
      serviceCategory: data.serviceCategory || '',
      serviceDescription: data.serviceDescription || '',
      status: 'pending',
      currentPrice: data.basePrice || 0,
      basePrice: data.basePrice || 0,
      leadingTeamId: null,
      leadingTeamName: null,
      timerEndsAt: null,
      bidCount: 0,
      isOptimal: data.isOptimal || false,
      aiRationale: data.aiRationale || '',
    };
    await docRef.set(item);
    return item;
  },

  async getById(id) {
    const doc = await auctionItemsRef.doc(id).get();
    return doc.exists ? doc.data() : null;
  },

  async getBySessionCaseStudy(sessionCaseStudyId) {
    const snap = await auctionItemsRef.where('sessionCaseStudyId', '==', sessionCaseStudyId).get();
    return snap.docs.map(d => d.data());
  },

  // Only one item may be live at a time, so a team can never be the leading bidder on two
  // items at once — which is what keeps the per-bid funds check sufficient and stops
  // credits going negative at settlement. Filters in memory; a case study has ~8 items.
  async hasActiveItem(sessionCaseStudyId, exceptId = null) {
    const items = await this.getBySessionCaseStudy(sessionCaseStudyId);
    return items.some(i => i.status === 'active' && i.id !== exceptId);
  },

  async update(id, data) {
    await auctionItemsRef.doc(id).update(data);
  },

  async transition(sessionId, itemId, action) {
    const itemRef = auctionItemsRef.doc(itemId);
    return db.runTransaction(async tx => {
      const itemDoc = await tx.get(itemRef);
      if (!itemDoc.exists) return null;
      const item = itemDoc.data();
      const [study, session] = await tx.getAll(
        sessionCaseStudiesRef.doc(item.sessionCaseStudyId), sessionsRef.doc(sessionId),
      );
      if (study.data()?.sessionId !== sessionId || !session.exists || session.data().status === 'completed') return null;
      if (action === 'start') {
        const items = await tx.get(auctionItemsRef.where('sessionCaseStudyId', '==', item.sessionCaseStudyId));
        if (item.status !== 'pending' || items.docs.some(doc => doc.data().status === 'active')) return null;
      } else if (item.status !== 'active' || (item.salePending && (action === 'sale' || item.timerEndsAt <= Date.now()))) {
        return null;
      }
      if (action === 'skip' && (item.leadingTeamId || item.bidCount > 0)) return null;
      const update = action === 'skip'
        ? { status: 'unsold', timerEndsAt: null, salePending: false }
        : { status: 'active', timerEndsAt: Date.now() + (action === 'sale' ? 5000 : 30000), salePending: action === 'sale' };
      tx.update(itemRef, update);
      return { ...item, ...update };
    });
  },
};

// ==================== BIDS ====================
const bidsRef = db.collection(COLLECTIONS.BIDS);

const bidDB = {
  async create(data) {
    const docRef = bidsRef.doc();
    const bid = {
      id: docRef.id,
      auctionItemId: data.auctionItemId,
      teamId: data.teamId,
      teamName: data.teamName || '',
      amount: data.amount,
      createdAt: new Date().toISOString(),
    };
    await docRef.set(bid);
    return bid;
  },

  async getByAuctionItem(auctionItemId) {
    const snap = await bidsRef.where('auctionItemId', '==', auctionItemId).get();
    return snap.docs.map(d => d.data()).sort((a, b) => {
      const timeA = new Date(a.createdAt).getTime() || 0;
      const timeB = new Date(b.createdAt).getTime() || 0;
      return timeB - timeA;
    });
  },
};

// ==================== TEAM PURCHASES ====================
const teamPurchasesRef = db.collection(COLLECTIONS.TEAM_PURCHASES);

const teamPurchaseDB = {
  async create(data) {
    const docRef = teamPurchasesRef.doc();
    const purchase = {
      id: docRef.id,
      teamId: data.teamId,
      serviceCatalogId: data.serviceCatalogId,
      serviceName: data.serviceName || '',
      pricePaid: data.pricePaid,
      sessionCaseStudyId: data.sessionCaseStudyId,
      auctionItemId: data.auctionItemId,
      createdAt: new Date().toISOString(),
    };
    await docRef.set(purchase);
    return purchase;
  },

  async getByTeam(teamId) {
    const snap = await teamPurchasesRef.where('teamId', '==', teamId).get();
    return snap.docs.map(d => d.data());
  },

  async getByTeamAndSession(teamId, sessionCaseStudyId) {
    const snap = await teamPurchasesRef
      .where('teamId', '==', teamId)
      .where('sessionCaseStudyId', '==', sessionCaseStudyId)
      .get();
    return snap.docs.map(d => d.data());
  },
};

// ==================== ATOMIC AUCTION OPERATIONS ====================
// Bidding is the one place in this app where concurrency is real: a class of teams taps
// Bid on the same item within the same few milliseconds. Read-validate-write across
// separate calls lets two bids both read the same stale currentPrice, both pass the
// "higher than current" check, and then race — last write wins, so a lower bid can beat a
// higher one. These run the whole check-and-write inside a Firestore transaction, which
// retries automatically when a document it read was changed underneath it.

// Result codes rather than thrown errors, so the socket layer can map each rejection to
// the exact message the client already displays.
async function placeBidTransaction({ auctionItemId, teamId, amount }) {
  if (!Number.isSafeInteger(amount) || amount <= 0) return { ok: false, code: 'INVALID_AMOUNT' };
  const itemRef = auctionItemsRef.doc(auctionItemId);
  const teamRef = teamsRef.doc(teamId);

  return db.runTransaction(async (t) => {
    const [itemDoc, teamDoc] = await t.getAll(itemRef, teamRef);

    if (!itemDoc.exists) return { ok: false, code: 'ITEM_NOT_FOUND' };
    if (!teamDoc.exists) return { ok: false, code: 'TEAM_NOT_FOUND' };

    const item = itemDoc.data();
    const team = teamDoc.data();
    const [study, session] = await t.getAll(
      sessionCaseStudiesRef.doc(item.sessionCaseStudyId), sessionsRef.doc(team.sessionId),
    );
    if (study.data()?.sessionId !== team.sessionId || !session.exists || session.data().status === 'completed') {
      return { ok: false, code: 'NOT_ACTIVE' };
    }

    if (item.status !== 'active') return { ok: false, code: 'NOT_ACTIVE' };
    if (item.salePending && item.timerEndsAt <= Date.now()) return { ok: false, code: 'NOT_ACTIVE' };
    if (amount <= item.currentPrice) return { ok: false, code: 'TOO_LOW', currentPrice: item.currentPrice };
    if (item.leadingTeamId === teamId) return { ok: false, code: 'ALREADY_LEADING' };
    if (team.currentCC < amount) return { ok: false, code: 'INSUFFICIENT', currentCC: team.currentCC };

    const bidCount = (item.bidCount || 0) + 1;
    const timerEndsAt = Date.now() + 30000;

    // teamName comes from the team document, never from the bid payload — otherwise a
    // student could post bids that appear in the live feed under a rival's name.
    t.update(itemRef, {
      currentPrice: amount,
      leadingTeamId: teamId,
      leadingTeamName: team.name,
      bidCount,
      timerEndsAt,
      salePending: false,
    });

    const bidRef = bidsRef.doc();
    const bid = {
      id: bidRef.id,
      auctionItemId,
      teamId,
      teamName: team.name,
      amount,
      createdAt: new Date().toISOString(),
    };
    t.set(bidRef, bid);

    return {
      ok: true,
      bid,
      item: { ...item, currentPrice: amount, leadingTeamId: teamId, leadingTeamName: team.name, bidCount, timerEndsAt, salePending: false },
    };
  });
}

// Settle a sale: flip the item to sold, deduct the winner's credits, and record the
// purchase as one unit. Without a transaction a double-fired sale timer could deduct
// twice; the status re-check inside makes the second attempt a no-op.
async function settleItemSaleTransaction(auctionItemId, { requireDue = false } = {}) {
  const itemRef = auctionItemsRef.doc(auctionItemId);

  return db.runTransaction(async (t) => {
    const itemDoc = await t.get(itemRef);
    if (!itemDoc.exists) return { ok: false, code: 'ITEM_NOT_FOUND' };

    const item = itemDoc.data();
    if (item.status !== 'active') return { ok: false, code: 'NOT_ACTIVE' };
    if (requireDue && (!item.salePending || item.timerEndsAt > Date.now())) return { ok: false, code: 'NOT_DUE' };

    // Nobody bid — skip the item without touching anyone's credits.
    if (!item.leadingTeamId) {
      const update = { status: 'unsold', salePending: false, timerEndsAt: null };
      t.update(itemRef, update);
      return { ok: true, sold: false, item: { ...item, ...update } };
    }

    const teamRef = teamsRef.doc(item.leadingTeamId);
    const teamDoc = await t.get(teamRef);
    if (!teamDoc.exists) return { ok: false, code: 'TEAM_NOT_FOUND' };

    const team = teamDoc.data();
    const price = item.currentPrice || 0;
    const rawCC = (team.currentCC || 0) - price;
    const newCC = Math.max(0, rawCC);

    // Should be unreachable: only one item is ever active, and every bid is checked
    // against the team's balance. If it fires, the single-active-item rule has regressed.
    if (rawCC < 0) {
      console.warn(
        `⚠️  Credit floor applied: team "${team.name}" owed ${price} CC with only ` +
        `${team.currentCC} CC for "${item.serviceName}". Clamped to 0.`
      );
    }

    const update = { status: 'sold', salePending: false, timerEndsAt: null };
    t.update(itemRef, update);
    t.update(teamRef, { currentCC: newCC });

    // Same field set as teamPurchaseDB.create — the debrief prompt reads auctionItemId,
    // serviceName and pricePaid off these documents.
    const purchaseRef = teamPurchasesRef.doc();
    const purchase = {
      id: purchaseRef.id,
      teamId: item.leadingTeamId,
      serviceCatalogId: item.serviceCatalogId,
      serviceName: item.serviceName || '',
      pricePaid: price,
      sessionCaseStudyId: item.sessionCaseStudyId,
      auctionItemId: item.id,
      createdAt: new Date().toISOString(),
    };
    t.set(purchaseRef, purchase);

    return { ok: true, sold: true, item: { ...item, ...update }, purchase, newCC, teamName: team.name, flooredBy: rawCC < 0 ? -rawCC : 0 };
  });
}

// ==================== SCORE RESULTS ====================
const scoreResultsRef = db.collection(COLLECTIONS.SCORE_RESULTS);

const scoreResultDB = {
  async create(data) {
    const docRef = scoreResultsRef.doc();
    const score = {
      id: docRef.id,
      teamId: data.teamId,
      teamName: data.teamName || '',
      sessionCaseStudyId: data.sessionCaseStudyId,
      sessionId: data.sessionId,
      coverage: data.coverage,
      correctness: data.correctness,
      efficiency: data.efficiency,
      redundancyPenalty: data.redundancyPenalty,
      totalPoints: data.totalPoints,
      details: data.details || [],
      // Qualitative AI review of the team's architecture. Never affects totalPoints —
      // ranking stays deterministic so an AI outage can't reshuffle the leaderboard.
      debrief: data.debrief || null,
      debriefStatus: data.debriefStatus || 'pending', // pending | ready | failed
      createdAt: new Date().toISOString(),
    };
    await docRef.set(score);
    return score;
  },

  async update(id, data) {
    await scoreResultsRef.doc(id).update(data);
    return { id, ...data };
  },

  async getByTeamAndSession(teamId, sessionCaseStudyId) {
    const snap = await scoreResultsRef
      .where('teamId', '==', teamId)
      .where('sessionCaseStudyId', '==', sessionCaseStudyId)
      .limit(1)
      .get();
    return snap.empty ? null : snap.docs[0].data();
  },

  async getLeaderboard(sessionId) {
    const snap = await scoreResultsRef.where('sessionId', '==', sessionId).get();
    const scores = snap.docs.map(d => d.data());
    
    // Aggregate by team
    const teamScores = {};
    scores.forEach(s => {
      if (!teamScores[s.teamId]) {
        teamScores[s.teamId] = { teamId: s.teamId, teamName: s.teamName, totalPoints: 0, rounds: 0 };
      }
      teamScores[s.teamId].totalPoints += s.totalPoints;
      teamScores[s.teamId].rounds += 1;
    });

    return Object.values(teamScores)
      .sort((a, b) => b.totalPoints - a.totalPoints)
      .map((t, i) => ({ ...t, rank: i + 1 }));
  },

  async getBySessionAndTeam(sessionId, teamId) {
    const snap = await scoreResultsRef
      .where('sessionId', '==', sessionId)
      .where('teamId', '==', teamId)
      .limit(1)
      .get();
    return snap.empty ? null : snap.docs[0].data();
  },
};

// ==================== AI MEMORY ====================
const aiMemoryRef = db.collection(COLLECTIONS.AI_MEMORY);

const aiMemoryDB = {
  async store(data) {
    const docRef = aiMemoryRef.doc();
    const memory = {
      id: docRef.id,
      caseStudyTags: data.caseStudyTags || [],
      caseStudyText: data.caseStudyText || '',
      recommendedServices: data.recommendedServices || [],
      actualScore: data.actualScore || 0,
      createdAt: new Date().toISOString(),
    };
    await docRef.set(memory);
    return memory;
  },

  async getSimilar(tags, limit = 5) {
    // Get recent memories and filter by tag overlap
    const snap = await aiMemoryRef.orderBy('createdAt', 'desc').limit(50).get();
    const memories = snap.docs.map(d => d.data());

    // Simple tag-based similarity
    return memories
      .map(m => {
        const overlap = m.caseStudyTags.filter(t => tags.includes(t)).length;
        return { ...m, similarity: overlap / Math.max(tags.length, 1) };
      })
      .filter(m => m.similarity > 0)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit);
  },
};

module.exports = {
  sessionDB,
  teamDB,
  caseStudyDB,
  sessionCaseStudyDB,
  serviceCatalogDB,
  auctionItemDB,
  bidDB,
  teamPurchaseDB,
  scoreResultDB,
  aiMemoryDB,
  stripSecrets,
  publicTeam,
  publicAuctionItem,
  publicCaseStudy,
  placeBidTransaction,
  settleItemSaleTransaction,
};
