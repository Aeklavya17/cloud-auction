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

// ==================== TEAMS ====================
const teamsRef = db.collection(COLLECTIONS.TEAMS);

const teamDB = {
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

  async listAll() {
    const snap = await serviceCatalogRef.get();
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

  async update(id, data) {
    await auctionItemsRef.doc(id).update(data);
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
      createdAt: new Date().toISOString(),
    };
    await docRef.set(score);
    return score;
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
};
