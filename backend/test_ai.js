const { analyzeCaseStudy, evaluateArchitecture } = require('./services/ai');
const { serviceCatalogDB } = require('./services/db');

async function testAI() {
  console.log('🤖 Testing AI Analysis Engine...');
  const allServices = await serviceCatalogDB.listAll();
  
  const sampleCaseStudy = `TechNova is an e-commerce platform that experiences massive 20x traffic spikes during Black Friday sales.
They need an auto-scaling container orchestration platform for their microservices, a managed relational database with automated read-replicas, an in-memory cache for product catalog queries, and scalable object storage for product images. They do not want to manage raw VMs directly.`;

  console.log('Sending case study to AI...');
  const analysis = await analyzeCaseStudy(sampleCaseStudy, allServices.slice(0, 20));
  console.log('Analysis Result:', JSON.stringify(analysis, null, 2));

  if (analysis && (analysis.optimalServices || analysis.recommendedServices)) {
    console.log('✅ AI Analysis Succeeded!');
  } else {
    console.log('⚠️ AI Analysis returned fallback or null');
  }
  process.exit(0);
}

testAI();
