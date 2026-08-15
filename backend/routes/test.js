const express = require('express');
const router = express.Router();
const { sessionDB, caseStudyDB, sessionCaseStudyDB, serviceCatalogDB, auctionItemDB, teamDB } = require('../services/db');

// Setup a quick test session with mock data so we can easily test the auction flow
router.post('/setup', async (req, res) => {
  try {
    const code = 'TEST' + Math.floor(Math.random() * 10000);
    const session = await sessionDB.create({ code, startingCC: 15000, maxTeams: 5 });
    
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
        isOptimal: isOptimal
      });
      createdItems.push(item);
    }

    // Intentionally omitted 'Test Team Alpha' so the user can create their own teams
    res.json({ session, scs, itemsCount: createdItems.length });
  } catch (error) {
    console.error('Test setup error:', error);
    res.status(500).json({ error: 'Failed to setup test' });
  }
});

module.exports = router;
