const express = require('express');
const router = express.Router();
const { sessionDB, caseStudyDB, sessionCaseStudyDB, serviceCatalogDB, auctionItemDB, teamDB } = require('../services/db');
const { newToken } = require('../services/auth');

// Setup a quick test session with mock data so we can easily test the auction flow
router.post('/setup', async (req, res) => {
  try {
    const code = 'TEST' + Math.floor(Math.random() * 10000);
    const session = await sessionDB.create({ code, startingCC: 15000, maxTeams: 5, hostToken: newToken() });
    
    const cs = await caseStudyDB.create({
      title: 'Global E-Commerce Migration (High-Availability)',
      rawText: 'TechNova, a rapidly growing e-commerce company, is migrating its monolithic on-premise infrastructure to the cloud. They experience huge traffic spikes during holiday seasons and require a highly available, scalable architecture. They need a scalable compute solution for their frontend web servers, a fully-managed relational database that supports multi-region read replicas for their product catalog, a fast caching layer to reduce database load, and an object storage solution for user-uploaded product images.\n\nYour task is to bid on the optimal cloud services to build this architecture.',
      tags: ['ecommerce', 'migration', 'high-availability'],
    });

    const scs = await sessionCaseStudyDB.create({
      sessionId: session.id,
      caseStudyId: cs.id,
      order: 0,
    });

    const allServices = await serviceCatalogDB.listAll();

    // Rationales mirror what analyzeCaseStudy would produce on a real upload, so the
    // post-auction debrief is exercised with the same grounding it gets in production.
    const RATIONALES = {
      'Amazon EC2': 'Scalable compute for the frontend web tier, able to sit behind an auto-scaling group during holiday spikes.',
      'Google Compute Engine': 'Scalable VM compute for the frontend web tier with managed instance group autoscaling.',
      'Amazon RDS': 'Fully-managed relational database with multi-region read replicas for the product catalog.',
      'Cloud SQL': 'Managed relational database with read replicas to serve product catalog queries.',
      'Amazon S3': 'Durable object storage for user-uploaded product images, served directly over HTTP.',
      'Cloud Storage': 'Durable object storage for product imagery with low-latency public reads.',
      'Amazon ElastiCache': 'In-memory cache that absorbs repeated catalog reads and shields the database during traffic spikes.',
      'AWS Lambda': 'Trap: the case study describes migrating an existing monolith, which cannot be dropped into a 15-minute function runtime without a rewrite.',
      'Amazon DynamoDB': 'Trap: the product catalog is explicitly relational with read replicas; a key-value store cannot serve those join-heavy queries.',
      'Amazon S3 Glacier': 'Trap: archival storage with retrieval times of minutes to hours, so every product image request would time out.',
      'Cloud Run': 'Trap: request-scoped containers do not fit a stateful monolith migration without significant re-architecture.',
    };

    const optimalServiceNames = [
      'Amazon EC2', 'Google Compute Engine', 'Amazon RDS', 'Cloud SQL', 'Amazon S3', 'Cloud Storage', 'Amazon ElastiCache'
    ];
    const distractorServiceNames = [
      'AWS Lambda', 'Amazon DynamoDB', 'Amazon S3 Glacier', 'Cloud Run'
    ];

    const testServices = allServices.filter(s => optimalServiceNames.includes(s.name) || distractorServiceNames.includes(s.name)).slice(0, 8);

    const createdItems = [];
    for (const service of testServices) {
      const isOptimal = optimalServiceNames.includes(service.name);
      const item = await auctionItemDB.create({
        sessionCaseStudyId: scs.id,
        serviceCatalogId: service.id,
        serviceName: service.name,
        serviceProvider: service.provider,
        serviceCategory: service.category,
        serviceDescription: service.description,
        basePrice: service.basePrice,
        isOptimal: isOptimal,
        aiRationale: RATIONALES[service.name] || '',
      });
      createdItems.push(item);
    }

    // Intentionally omitted 'Test Team Alpha' so the user can create their own teams.
    // `session` still carries its hostToken here — deliberate, so an automated driver can
    // authenticate as host without a PIN. This route is for local testing only.
    res.json({ session, scs, itemsCount: createdItems.length });
  } catch (error) {
    console.error('Test setup error:', error);
    res.status(500).json({ error: 'Failed to setup test' });
  }
});

module.exports = router;
