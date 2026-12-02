const express = require('express');
const router = express.Router();
const multer = require('multer');
const { caseStudyDB, sessionCaseStudyDB, serviceCatalogDB, auctionItemDB, publicCaseStudy, publicAuctionItem } = require('../services/db');
const { requireTeacher } = require('../services/auth');
const { analyzeCaseStudy } = require('../services/ai');
const { getPastRecommendations, buildEnhancedPrompt } = require('../services/aiMemory');

// Multer for file uploads (in-memory for now)
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// Upload and process a case study
router.post('/', requireTeacher, upload.single('file'), async (req, res) => {
  try {
    const { title, rawText, sessionId } = req.body;
    let text = rawText || '';

    // If file uploaded, extract text
    if (req.file) {
      text = req.file.buffer.toString('utf-8');
    }

    if (!title || !text) {
      return res.status(400).json({ error: 'Title and content are required' });
    }

    // Create the case study
    const caseStudy = await caseStudyDB.create({ title, rawText: text });

    // If sessionId provided, link to session
    let sessionCaseStudy = null;
    if (sessionId) {
      const existingSCS = await sessionCaseStudyDB.getBySession(sessionId);
      sessionCaseStudy = await sessionCaseStudyDB.create({
        sessionId,
        caseStudyId: caseStudy.id,
        order: existingSCS.length,
      });
    }

    // AI Analysis
    let aiAnalysis = null;
    try {
      const allServices = await serviceCatalogDB.listAll();
      
      // Check for past recommendations
      const pastExamples = await getPastRecommendations(caseStudy.tags || [title.toLowerCase()]);
      
      aiAnalysis = await analyzeCaseStudy(text, allServices);

      if (aiAnalysis) {
        // Update case study with AI-derived tags and reference services
        const refServiceNames = aiAnalysis.recommendedServices
          ?.filter(s => s.priority === 'essential' || s.priority === 'recommended')
          ?.map(s => s.serviceName) || [];

        // Update the existing case study in place. Calling create() here would mint a new
        // doc id and leave the document actually linked to the session without tags or
        // reference services.
        await caseStudyDB.update(caseStudy.id, {
          tags: aiAnalysis.tags || [],
          referenceServices: refServiceNames,
        });
        caseStudy.tags = aiAnalysis.tags || [];
        caseStudy.referenceServices = refServiceNames;

        // If we have a session case study, generate auction items from recommendations
        if (sessionCaseStudy && (aiAnalysis.optimalServices || aiAnalysis.recommendedServices)) {
          const allServicesList = await serviceCatalogDB.listAll();
          const itemsToCreate = [];

          const processList = (list, isOptimal) => {
            if (!list) return;
            for (const rec of list) {
              const match = allServicesList.find(s => 
                s.name.toLowerCase().includes(rec.serviceName.toLowerCase()) ||
                rec.serviceName.toLowerCase().includes(s.name.toLowerCase())
              );
              if (match) {
                // Prevent duplicates
                if (!itemsToCreate.find(i => i.serviceCatalogId === match.id)) {
                  itemsToCreate.push({
                    sessionCaseStudyId: sessionCaseStudy.id,
                    serviceCatalogId: match.id,
                    serviceName: match.name,
                    serviceProvider: match.provider,
                    serviceCategory: match.category,
                    serviceDescription: match.description,
                    basePrice: match.basePrice,
                    isOptimal,
                    aiRationale: rec.reason || ''
                  });
                }
              }
            }
          };

          processList(aiAnalysis.optimalServices || aiAnalysis.recommendedServices, true);
          processList(aiAnalysis.distractorServices, false);

          // Shuffle the items so distractors are mixed in
          itemsToCreate.sort(() => Math.random() - 0.5);

          for (const item of itemsToCreate) {
            await auctionItemDB.create(item);
          }

          await sessionCaseStudyDB.update(sessionCaseStudy.id, { status: 'aiSuggested' });
        }
      }
    } catch (aiError) {
      console.error('AI analysis failed (non-blocking):', aiError.message);
    }

    res.status(201).json({
      caseStudy,
      sessionCaseStudy,
      aiAnalysis,
    });
  } catch (error) {
    console.error('Upload case study error:', error);
    res.status(500).json({ error: 'Failed to process case study' });
  }
});

// Get all case studies
router.get('/', async (req, res) => {
  try {
    const caseStudies = await caseStudyDB.listAll();
    res.json(caseStudies.map(publicCaseStudy));
  } catch (error) {
    console.error('List case studies error:', error);
    res.status(500).json({ error: 'Failed to list case studies' });
  }
});

// Get case study by ID
router.get('/:id', async (req, res) => {
  try {
    const cs = await caseStudyDB.getById(req.params.id);
    if (!cs) return res.status(404).json({ error: 'Case study not found' });
    res.json(publicCaseStudy(cs));
  } catch (error) {
    console.error('Get case study error:', error);
    res.status(500).json({ error: 'Failed to get case study' });
  }
});

// Get session case studies
router.get('/session/:sessionId', async (req, res) => {
  try {
    const scs = await sessionCaseStudyDB.getBySession(req.params.sessionId);
    
    // Enrich with case study data
    const enriched = await Promise.all(scs.map(async (sc) => {
      const cs = await caseStudyDB.getById(sc.caseStudyId);
      const items = await auctionItemDB.getBySessionCaseStudy(sc.id);
      return { ...sc, caseStudy: cs && publicCaseStudy(cs), auctionItems: items.map(publicAuctionItem) };
    }));

    res.json(enriched);
  } catch (error) {
    console.error('Get session case studies error:', error);
    res.status(500).json({ error: 'Failed to get session case studies' });
  }
});

module.exports = router;
