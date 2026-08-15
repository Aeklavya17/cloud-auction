/**
 * Database Sanitizer & Reset Script
 * Keeps active 'CCS1' / 'ccs1' session intact, clears old temporary test sessions and orphaned items.
 */

const { db } = require('./config/firebase');
const { COLLECTIONS } = require('./models/collections');
const {
  sessionDB,
  caseStudyDB,
  sessionCaseStudyDB,
  serviceCatalogDB,
  auctionItemDB,
} = require('./services/db');

async function cleanDatabase() {
  console.log('\n🧹 Starting Database Cleanup...');

  try {
    // 1. Find all sessions
    const sessionsSnap = await db.collection(COLLECTIONS.SESSIONS).get();
    console.log(`Found ${sessionsSnap.size} sessions in DB.`);

    const keepSessionIds = new Set();
    let ccs1Found = false;

    for (const doc of sessionsSnap.docs) {
      const s = doc.data();
      const isCCS1 = s.code && s.code.toUpperCase() === 'CCS1';

      if (isCCS1) {
        console.log(`⭐ Preserving active session: ${s.code} (ID: ${s.id})`);
        keepSessionIds.add(s.id);
        ccs1Found = true;
      } else {
        console.log(`🗑️ Deleting old session: ${s.code} (ID: ${s.id})`);
        await doc.ref.delete();
      }
    }

    // 2. Clean up Teams not in keepSessionIds
    const teamsSnap = await db.collection(COLLECTIONS.TEAMS).get();
    for (const doc of teamsSnap.docs) {
      const t = doc.data();
      if (!keepSessionIds.has(t.sessionId)) {
        await doc.ref.delete();
      }
    }

    // 3. Clean up SessionCaseStudies
    const scsSnap = await db.collection(COLLECTIONS.SESSION_CASE_STUDIES).get();
    const keepScsIds = new Set();
    for (const doc of scsSnap.docs) {
      const scs = doc.data();
      if (keepSessionIds.has(scs.sessionId)) {
        keepScsIds.add(scs.id);
      } else {
        await doc.ref.delete();
      }
    }

    // 4. Clean up Auction Items not in keepScsIds
    const itemsSnap = await db.collection(COLLECTIONS.AUCTION_ITEMS).get();
    for (const doc of itemsSnap.docs) {
      const item = doc.data();
      if (!keepScsIds.has(item.sessionCaseStudyId)) {
        await doc.ref.delete();
      }
    }

    // 5. Clean up Score Results not in keepSessionIds
    const scoresSnap = await db.collection(COLLECTIONS.SCORE_RESULTS).get();
    for (const doc of scoresSnap.docs) {
      const score = doc.data();
      if (!keepSessionIds.has(score.sessionId)) {
        await doc.ref.delete();
      }
    }

    // 6. Clean up Team Purchases not in keepScsIds
    const purchasesSnap = await db.collection(COLLECTIONS.TEAM_PURCHASES).get();
    for (const doc of purchasesSnap.docs) {
      const p = doc.data();
      if (!keepScsIds.has(p.sessionCaseStudyId)) {
        await doc.ref.delete();
      }
    }

    // 7. If CCS1 does not exist, create a clean CCS1 active session
    if (!ccs1Found) {
      console.log('\n✨ Initializing pristine CCS1 session for classroom activity...');
      const session = await sessionDB.create({
        code: 'CCS1',
        startingCC: 15000,
        maxTeams: 8,
      });

      const cs = await caseStudyDB.create({
        title: 'Global E-Commerce Migration (Black Friday Scalability)',
        rawText: 'ShopSphere is migrating its high-traffic retail catalog to the cloud. During Black Friday, traffic surges 30x with up to 250,000 requests/sec. The system requires an auto-scaling compute layer for microservices, a high-availability ACID relational database with read-replicas, an in-memory cache for catalog queries, object storage for product images, and global CDN caching to minimize latency.',
        tags: ['ecommerce', 'autoscaling', 'caching', 'microservices'],
      });

      const scs = await sessionCaseStudyDB.create({
        sessionId: session.id,
        caseStudyId: cs.id,
        order: 0,
      });

      const allServices = await serviceCatalogDB.listAll();
      const optimalNames = ['AWS Lambda', 'Amazon Aurora', 'Amazon ElastiCache', 'Amazon S3', 'Amazon CloudFront'];
      const distractorNames = ['Amazon S3 Glacier', 'Amazon DynamoDB', 'AWS Shield'];

      const chosen = allServices.filter(s => optimalNames.includes(s.name) || distractorNames.includes(s.name));

      for (const service of chosen) {
        await auctionItemDB.create({
          sessionCaseStudyId: scs.id,
          serviceCatalogId: service.id,
          serviceName: service.name,
          serviceProvider: service.provider,
          serviceCategory: service.category,
          serviceDescription: service.description,
          basePrice: service.basePrice || 500,
          isOptimal: optimalNames.includes(service.name),
        });
      }

      console.log(`✅ CCS1 session created with ${chosen.length} auction items!`);
    } else {
      console.log('✅ Active CCS1 session preserved.');
    }

    console.log('\n🎉 Database cleanup completed successfully!\n');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error cleaning database:', err);
    process.exit(1);
  }
}

cleanDatabase();
