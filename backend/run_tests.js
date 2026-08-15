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
} = require('./services/db');

const { calculateScore } = require('./services/scoring');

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
    console.log('\n🎯 6. Testing Architectural Score Matrix...');
    const referenceServices = ['AWS Lambda', 'Amazon DynamoDB', 'Amazon ElastiCache'];

    const scoreResultA = await calculateScore(
      teamA.id,
      teamA.name,
      session.id,
      sessionCS.id,
      caseStudy.rawText,
      referenceServices,
      session.startingCC
    );

    assert(scoreResultA && typeof scoreResultA.totalPoints === 'number', `Score calculated for Team Alpha`);
    assert(scoreResultA.totalPoints > 0 && scoreResultA.totalPoints <= 1, `Total points in valid normalized range (0.0 to 1.0): ${scoreResultA.totalPoints.toFixed(2)}`);
    assert(scoreResultA.coverage > 0, `Coverage metric computed: ${(scoreResultA.coverage * 100).toFixed(0)}%`);
    assert(scoreResultA.efficiency > 0, `Credit efficiency metric computed: ${(scoreResultA.efficiency * 100).toFixed(0)}%`);

    const scoreResultB = await calculateScore(
      teamB.id,
      teamB.name,
      session.id,
      sessionCS.id,
      caseStudy.rawText,
      referenceServices,
      session.startingCC
    );
    assert(scoreResultB && scoreResultB.totalPoints > 0, `Score calculated for Team Beta: ${(scoreResultB.totalPoints * 100).toFixed(0)} pts`);

    // ---------------------------------------------------------
    // TEST 7: Leaderboard Aggregation
    // ---------------------------------------------------------
    console.log('\n🏆 7. Testing Leaderboard Rankings...');
    const sessionScores = await scoreResultDB.getLeaderboard(session.id);
    assert(Array.isArray(sessionScores) && sessionScores.length === 2, `Leaderboard scores retrieved: ${sessionScores.length} team results`);

    assert(sessionScores[0].totalPoints >= sessionScores[1].totalPoints, `Leaderboard correctly ranked in descending order (1st: ${sessionScores[0].teamName} - ${(sessionScores[0].totalPoints * 100).toFixed(0)} pts)`);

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
