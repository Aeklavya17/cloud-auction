/**
 * Comprehensive Backend Health & Integration Test Suite
 * Tests all core database operations, routes logic, bidding validations,
 * extra services injection, and scoring algorithms.
 */

const {
  sessionDB,
  teamDB,
  caseStudyDB,
  sessionCaseStudyDB,
  serviceCatalogDB,
  auctionItemDB,
  teamPurchaseDB,
  scoreResultDB,
  stripSecrets,
} = require('./services/db');

const { computeAuctionScore, POINTS_PER_OPTIMAL, CC_PER_EFFICIENCY_POINT } = require('./services/scoring');

async function runAllTests() {
  console.log('\n========================================');
  console.log('🧪 RUNNING CLOUDBID BACKEND TEST SUITE');
  console.log('========================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failed++;
    }
  }

  try {
    // ---------------------------------------------------------
    // TEST 1: Service Catalog Database
    // ---------------------------------------------------------
    console.log('📦 1. Testing Service Catalog DB...');
    const allServices = await serviceCatalogDB.listAll();
    assert(Array.isArray(allServices) && allServices.length >= 50, `Catalog loaded ${allServices.length} services (expected >= 50)`);

    const awsServices = await serviceCatalogDB.getByProvider('AWS');
    const azureServices = await serviceCatalogDB.getByProvider('Azure');
    const gcpServices = await serviceCatalogDB.getByProvider('GCP');
    assert(awsServices.length > 0, `AWS services found: ${awsServices.length}`);
    assert(azureServices.length > 0, `Azure services found: ${azureServices.length}`);
    assert(gcpServices.length > 0, `GCP services found: ${gcpServices.length}`);

    // ---------------------------------------------------------
    // TEST 2: Session Creation & Lookup
    // ---------------------------------------------------------
    console.log('\n📋 2. Testing Session Lifecycle...');
    const testCode = 'TEST_' + Math.random().toString(36).substring(2, 7).toUpperCase();
    const session = await sessionDB.create({
      code: testCode,
      startingCC: 15000,
      maxTeams: 4,
    });
    assert(session && session.code === testCode, `Session created with code: ${session.code}`);

    const foundSession = await sessionDB.getByCode(testCode);
    assert(foundSession && foundSession.id === session.id, `Session lookup by code succeeded`);
    assert(foundSession.startingCC === 15000, `Starting CC configured to 15,000`);

    // The host token authorizes teacher-only socket events, and /api/sessions is
    // unauthenticated — so it must never survive a trip through the REST layer.
    const exposed = stripSecrets({ ...session, hostToken: 'super-secret-token' });
    assert(!('hostToken' in exposed), `stripSecrets removes hostToken from API responses`);
    assert(exposed.code === testCode && exposed.startingCC === 15000, `stripSecrets preserves the fields clients need`);

    // ---------------------------------------------------------
    // TEST 3: Team Registration & Credit Budget
    // ---------------------------------------------------------
    console.log('\n👥 3. Testing Team Registration...');
    const teamA = await teamDB.create({
      sessionId: session.id,
      name: 'Alpha Architects',
      members: ['Alice', 'Bob'],
      currentCC: session.startingCC,
    });
    assert(teamA && teamA.name === 'Alpha Architects', `Team Alpha registered`);
    assert(teamA.currentCC === 15000, `Team Alpha starting credits: 15,000 CC`);

    const teamB = await teamDB.create({
      sessionId: session.id,
      name: 'Beta Builders',
      members: ['Charlie', 'Dave'],
      currentCC: session.startingCC,
    });
    assert(teamB && teamB.currentCC === 15000, `Team Beta registered with 15,000 CC`);

    const sessionTeams = await teamDB.getBySession(session.id);
    assert(sessionTeams.length === 2, `Session has 2 active teams`);

    // ---------------------------------------------------------
    // TEST 4: Case Study & Extra Services
    // ---------------------------------------------------------
    console.log('\n📖 4. Testing Case Study & Auction Items Setup...');
    const caseStudy = await caseStudyDB.create({
      title: 'High-Throughput Fintech Pipeline',
      rawText: 'FinTech Corp needs a serverless event processing architecture with Redis cache and DynamoDB storage.',
      tags: ['fintech', 'serverless', 'nosql'],
    });
    assert(caseStudy && caseStudy.title, `Case study created: "${caseStudy.title}"`);

    const sessionCS = await sessionCaseStudyDB.create({
      sessionId: session.id,
      caseStudyId: caseStudy.id,
      order: 0,
    });
    assert(sessionCS && sessionCS.id, `Session linked to Case Study`);

    // Create Auction Items
    const item1 = await auctionItemDB.create({
      sessionCaseStudyId: sessionCS.id,
      serviceCatalogId: allServices[0].id,
      serviceName: 'AWS Lambda',
      serviceProvider: 'AWS',
      serviceCategory: 'Compute',
      serviceDescription: 'Serverless event execution',
      basePrice: 500,
      isOptimal: true,
    });
    assert(item1 && item1.serviceName === 'AWS Lambda', `Auction item created: AWS Lambda`);

    const item2 = await auctionItemDB.create({
      sessionCaseStudyId: sessionCS.id,
      serviceCatalogId: allServices[1].id,
      serviceName: 'Amazon DynamoDB',
      serviceProvider: 'AWS',
      serviceCategory: 'Database',
      serviceDescription: 'NoSQL Key-Value Store',
      basePrice: 800,
      isOptimal: true,
    });
    assert(item2 && item2.serviceName === 'Amazon DynamoDB', `Auction item created: Amazon DynamoDB`);

    // Only one item may be live at a time — this is what stops a team leading two items
    // with credits it can only spend once and settling to a negative balance.
    assert((await auctionItemDB.hasActiveItem(sessionCS.id)) === false, `hasActiveItem is false while every item is pending`);
    await auctionItemDB.update(item1.id, { status: 'active' });
    assert((await auctionItemDB.hasActiveItem(sessionCS.id)) === true, `hasActiveItem detects a live item`);
    assert((await auctionItemDB.hasActiveItem(sessionCS.id, item1.id)) === false, `hasActiveItem ignores the item being started`);
    await auctionItemDB.update(item1.id, { status: 'pending' });

    // ---------------------------------------------------------
    // TEST 5: Bidding, Purchase & CC Deduction
    // ---------------------------------------------------------
    console.log('\n💰 5. Testing Bidding & Purchase CC Tracking...');
    
    // Team Alpha buys AWS Lambda for 1,200 CC
    const purchase1 = await teamPurchaseDB.create({
      teamId: teamA.id,
      sessionCaseStudyId: sessionCS.id,
      auctionItemId: item1.id,
      serviceName: item1.serviceName,
      serviceCategory: item1.serviceCategory,
      serviceProvider: item1.serviceProvider,
      pricePaid: 1200,
      isOptimal: item1.isOptimal,
    });
    assert(purchase1 && purchase1.pricePaid === 1200, `Team Alpha purchase recorded: 1,200 CC`);

    await teamDB.updateCC(teamA.id, 15000 - 1200);
    const updatedTeamA = await teamDB.getById(teamA.id);
    assert(updatedTeamA.currentCC === 13800, `Team Alpha updated CC: ${updatedTeamA.currentCC} (expected 13,800)`);

    // Team Beta buys DynamoDB for 1,500 CC
    const purchase2 = await teamPurchaseDB.create({
      teamId: teamB.id,
      sessionCaseStudyId: sessionCS.id,
      auctionItemId: item2.id,
      serviceName: item2.serviceName,
      serviceCategory: item2.serviceCategory,
      serviceProvider: item2.serviceProvider,
      pricePaid: 1500,
      isOptimal: item2.isOptimal,
    });
    await teamDB.updateCC(teamB.id, 15000 - 1500);
    const updatedTeamB = await teamDB.getById(teamB.id);
    assert(updatedTeamB.currentCC === 13500, `Team Beta updated CC: ${updatedTeamB.currentCC} (expected 13,500)`);

    // ---------------------------------------------------------
    // TEST 6: Scoring Algorithm Matrix
    // ---------------------------------------------------------
    // computeAuctionScore is pure, so these assertions run against fixtures rather
    // than seeding real score documents into Firestore (which the old calculateScore
    // test did, on an incompatible 0-1 scale).
    console.log('\n🎯 6. Testing Architectural Score Matrix...');

    const mkItem = (over) => ({
      serviceName: 'X', serviceCategory: 'Compute', status: 'sold',
      isOptimal: false, currentPrice: 0, aiRationale: '', leadingTeamId: null, ...over,
    });

    // Alpha wins two optimal services; Beta wins two distractors; Gamma wins nothing.
    const fixtureTeams = [
      { id: 'alpha', name: 'Alpha Architects', currentCC: 5000 },
      { id: 'beta', name: 'Beta Builders', currentCC: 9000 },
      { id: 'gamma', name: 'Gamma Guessers', currentCC: 0 },
    ];
    const fixtureItems = [
      mkItem({ serviceName: 'AWS Lambda', isOptimal: true, leadingTeamId: 'alpha', currentPrice: 1200, aiRationale: 'Serverless event processing fits the pipeline.' }),
      mkItem({ serviceName: 'Amazon DynamoDB', isOptimal: true, leadingTeamId: 'alpha', currentPrice: 1500, aiRationale: 'Key-value store for high-throughput writes.' }),
      mkItem({ serviceName: 'Amazon S3 Glacier', isOptimal: false, leadingTeamId: 'beta', currentPrice: 400, aiRationale: 'Trap: archival retrieval is far too slow.' }),
      mkItem({ serviceName: 'Amazon RDS', isOptimal: false, leadingTeamId: 'beta', currentPrice: 900 }),
      mkItem({ serviceName: 'Amazon ElastiCache', isOptimal: true, status: 'pending', leadingTeamId: null }),
    ];

    const ranked = computeAuctionScore({ teams: fixtureTeams, items: fixtureItems });
    const byId = Object.fromEntries(ranked.map(r => [r.teamId, r]));

    const expectedAlpha = 2 * POINTS_PER_OPTIMAL + Math.floor(5000 / CC_PER_EFFICIENCY_POINT);
    assert(byId.alpha.score === expectedAlpha, `Optimal-only team scores 100 x n + floor(cc/100): ${byId.alpha.score} (expected ${expectedAlpha})`);
    assert(byId.alpha.optimalCount === 2, `Optimal count tracked: ${byId.alpha.optimalCount}`);

    const expectedBeta = Math.floor(9000 / CC_PER_EFFICIENCY_POINT);
    assert(byId.beta.score === expectedBeta, `Distractor-heavy team earns points only from CC efficiency: ${byId.beta.score} (expected ${expectedBeta})`);
    assert(byId.beta.optimalCount === 0, `Distractor purchases award no optimal credit`);

    assert(byId.gamma.score === 0, `Team with no purchases does not go negative: ${byId.gamma.score}`);

    assert(ranked[0].teamId === 'alpha', `Leaderboard sorted descending (1st: ${ranked[0].teamName})`);
    assert(fixtureItems.filter(i => i.status === 'sold').length === 4 && byId.alpha.details.length + byId.beta.details.length === 4,
      `Unsold items excluded from scoring (4 sold items accounted for)`);

    // CC efficiency as a tie-breaker between teams with identical optimal counts
    const tieRanked = computeAuctionScore({
      teams: [
        { id: 'lean', name: 'Lean', currentCC: 7000 },
        { id: 'spendy', name: 'Spendy', currentCC: 200 },
      ],
      items: [
        mkItem({ serviceName: 'AWS Lambda', isOptimal: true, leadingTeamId: 'lean', currentPrice: 800 }),
        mkItem({ serviceName: 'Amazon DynamoDB', isOptimal: true, leadingTeamId: 'spendy', currentPrice: 7600 }),
      ],
    });
    assert(tieRanked[0].teamId === 'lean', `CC efficiency breaks ties between equal-optimal teams (winner: ${tieRanked[0].teamName})`);

    const lambdaDetail = byId.alpha.details.find(d => d.serviceName === 'AWS Lambda');
    assert(lambdaDetail.pricePaid === 1200, `Detail entry carries pricePaid: ${lambdaDetail.pricePaid}`);
    assert(lambdaDetail.aiRationale.length > 0, `Detail entry carries aiRationale for the results page`);
    assert(lambdaDetail.points === POINTS_PER_OPTIMAL, `Detail entry carries per-item points: ${lambdaDetail.points}`);

    // A sold item won by a team outside the supplied list must not crash or leak points
    const orphanRanked = computeAuctionScore({
      teams: [{ id: 'only', name: 'Only', currentCC: 0 }],
      items: [mkItem({ serviceName: 'AWS Lambda', isOptimal: true, leadingTeamId: 'ghost' })],
    });
    assert(orphanRanked.length === 1 && orphanRanked[0].score === 0, `Items won by unknown teams are ignored safely`);

    // ---------------------------------------------------------
    // TEST 7: Leaderboard Aggregation
    // ---------------------------------------------------------
    // Mirrors what endAuction does: settle the sold items, score them, persist one
    // scoreResult per team, then read the leaderboard back.
    console.log('\n🏆 7. Testing Leaderboard Rankings...');

    await auctionItemDB.update(item1.id, {
      status: 'sold', leadingTeamId: teamA.id, leadingTeamName: teamA.name, currentPrice: 1200,
    });
    await auctionItemDB.update(item2.id, {
      status: 'sold', leadingTeamId: teamB.id, leadingTeamName: teamB.name, currentPrice: 1500,
    });

    const liveTeams = await teamDB.getBySession(session.id);
    const liveItems = await auctionItemDB.getBySessionCaseStudy(sessionCS.id);
    const liveRanked = computeAuctionScore({ teams: liveTeams, items: liveItems });

    for (const row of liveRanked) {
      await scoreResultDB.create({
        teamId: row.teamId,
        teamName: row.teamName,
        sessionCaseStudyId: sessionCS.id,
        sessionId: session.id,
        coverage: row.optimalCount,
        correctness: row.details.filter(d => d.isOptimal).length,
        efficiency: row.efficiency,
        redundancyPenalty: 0,
        totalPoints: row.score,
        details: row.details,
        debriefStatus: 'pending',
      });
    }

    const sessionScores = await scoreResultDB.getLeaderboard(session.id);
    assert(Array.isArray(sessionScores) && sessionScores.length === 2, `Leaderboard scores retrieved: ${sessionScores.length} team results`);
    assert(sessionScores[0].totalPoints >= sessionScores[1].totalPoints, `Leaderboard correctly ranked in descending order (1st: ${sessionScores[0].teamName} - ${sessionScores[0].totalPoints} pts)`);
    assert(sessionScores.every(s => s.totalPoints >= 100), `Persisted scores are on the production point scale, not normalized 0-1`);

    const storedA = await scoreResultDB.getBySessionAndTeam(session.id, teamA.id);
    assert(storedA && storedA.debriefStatus === 'pending', `Score document seeded with debriefStatus 'pending' for background AI review`);
    assert(storedA.details.some(d => d.serviceName === 'AWS Lambda'), `Persisted details include the purchased service breakdown`);

    console.log('\n========================================');
    console.log(`🎉 TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log('========================================\n');

    process.exit(failed === 0 ? 0 : 1);
  } catch (err) {
    console.error('💥 Test suite crashed with error:', err);
    process.exit(1);
  }
}

runAllTests();
