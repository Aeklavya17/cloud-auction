const { serviceCatalogDB } = require('../services/db');

const CLOUD_SERVICES = [
  // ==================== AWS ====================
  // Compute
  { name: 'Amazon EC2', provider: 'AWS', category: 'compute', description: 'Virtual servers in the cloud with resizable capacity', basePrice: 1000 },
  { name: 'AWS Lambda', provider: 'AWS', category: 'serverless', description: 'Run code without provisioning servers, pay per invocation', basePrice: 600 },
  { name: 'AWS Fargate', provider: 'AWS', category: 'containers', description: 'Serverless compute engine for containers', basePrice: 800 },
  { name: 'Amazon ECS', provider: 'AWS', category: 'containers', description: 'Highly scalable container management service', basePrice: 750 },
  { name: 'Amazon EKS', provider: 'AWS', category: 'containers', description: 'Managed Kubernetes service', basePrice: 900 },
  // Storage
  { name: 'Amazon S3', provider: 'AWS', category: 'storage', description: 'Object storage with industry-leading scalability', basePrice: 500 },
  { name: 'Amazon EBS', provider: 'AWS', category: 'storage', description: 'Block-level storage volumes for EC2 instances', basePrice: 400 },
  { name: 'Amazon EFS', provider: 'AWS', category: 'storage', description: 'Fully managed elastic NFS file system', basePrice: 550 },
  // Database
  { name: 'Amazon RDS', provider: 'AWS', category: 'database', description: 'Managed relational database service (MySQL, PostgreSQL, etc.)', basePrice: 800 },
  { name: 'Amazon DynamoDB', provider: 'AWS', category: 'database', description: 'Fast NoSQL key-value and document database', basePrice: 700 },
  { name: 'Amazon Aurora', provider: 'AWS', category: 'database', description: 'MySQL/PostgreSQL-compatible relational database with 5x performance', basePrice: 1200 },
  { name: 'Amazon ElastiCache', provider: 'AWS', category: 'database', description: 'In-memory caching service (Redis, Memcached)', basePrice: 650 },
  // Networking
  { name: 'Amazon VPC', provider: 'AWS', category: 'networking', description: 'Isolated cloud resources with virtual networking', basePrice: 300 },
  { name: 'Amazon CloudFront', provider: 'AWS', category: 'cdn', description: 'Fast content delivery network (CDN) service', basePrice: 450 },
  { name: 'Amazon Route 53', provider: 'AWS', category: 'networking', description: 'Highly available DNS web service', basePrice: 200 },
  { name: 'Elastic Load Balancing', provider: 'AWS', category: 'networking', description: 'Distribute incoming traffic across targets', basePrice: 350 },
  // Security
  { name: 'AWS IAM', provider: 'AWS', category: 'security', description: 'Identity and access management for AWS resources', basePrice: 150 },
  { name: 'AWS WAF', provider: 'AWS', category: 'security', description: 'Web application firewall to protect against exploits', basePrice: 400 },
  { name: 'AWS Shield', provider: 'AWS', category: 'security', description: 'Managed DDoS protection', basePrice: 500 },
  { name: 'AWS KMS', provider: 'AWS', category: 'security', description: 'Create and manage cryptographic keys', basePrice: 300 },
  // AI/ML
  { name: 'Amazon SageMaker', provider: 'AWS', category: 'ai_ml', description: 'Build, train, and deploy ML models at scale', basePrice: 1500 },
  { name: 'Amazon Rekognition', provider: 'AWS', category: 'ai_ml', description: 'Image and video analysis with deep learning', basePrice: 800 },
  // Monitoring
  { name: 'Amazon CloudWatch', provider: 'AWS', category: 'monitoring', description: 'Monitoring and observability service', basePrice: 250 },
  { name: 'AWS CloudTrail', provider: 'AWS', category: 'monitoring', description: 'Track user activity and API usage', basePrice: 200 },

  // ==================== AZURE ====================
  // Compute
  { name: 'Azure Virtual Machines', provider: 'Azure', category: 'compute', description: 'On-demand scalable computing resources', basePrice: 950 },
  { name: 'Azure Functions', provider: 'Azure', category: 'serverless', description: 'Event-driven serverless compute platform', basePrice: 550 },
  { name: 'Azure App Service', provider: 'Azure', category: 'compute', description: 'Build, deploy, and scale web apps', basePrice: 700 },
  { name: 'Azure Kubernetes Service', provider: 'Azure', category: 'containers', description: 'Managed Kubernetes for containerized apps', basePrice: 850 },
  // Storage
  { name: 'Azure Blob Storage', provider: 'Azure', category: 'storage', description: 'Massively scalable object storage', basePrice: 450 },
  { name: 'Azure Files', provider: 'Azure', category: 'storage', description: 'Fully managed cloud file shares', basePrice: 400 },
  // Database
  { name: 'Azure SQL Database', provider: 'Azure', category: 'database', description: 'Intelligent, scalable cloud database service', basePrice: 900 },
  { name: 'Azure Cosmos DB', provider: 'Azure', category: 'database', description: 'Globally distributed multi-model database', basePrice: 1100 },
  { name: 'Azure Cache for Redis', provider: 'Azure', category: 'database', description: 'Fully managed in-memory data store', basePrice: 600 },
  // Networking
  { name: 'Azure Virtual Network', provider: 'Azure', category: 'networking', description: 'Private network in the cloud', basePrice: 280 },
  { name: 'Azure CDN', provider: 'Azure', category: 'cdn', description: 'Deliver content with global reach', basePrice: 400 },
  { name: 'Azure Load Balancer', provider: 'Azure', category: 'networking', description: 'Deliver high availability and network performance', basePrice: 320 },
  { name: 'Azure DNS', provider: 'Azure', category: 'networking', description: 'Host your DNS domain in Azure', basePrice: 180 },
  // Security
  { name: 'Azure Active Directory', provider: 'Azure', category: 'security', description: 'Cloud-based identity and access management', basePrice: 350 },
  { name: 'Azure Firewall', provider: 'Azure', category: 'security', description: 'Cloud-native network security', basePrice: 500 },
  { name: 'Azure Key Vault', provider: 'Azure', category: 'security', description: 'Safeguard cryptographic keys and secrets', basePrice: 250 },
  // AI/ML
  { name: 'Azure Machine Learning', provider: 'Azure', category: 'ai_ml', description: 'Build and deploy ML models', basePrice: 1400 },
  { name: 'Azure Cognitive Services', provider: 'Azure', category: 'ai_ml', description: 'AI APIs for vision, speech, language, and decision', basePrice: 750 },
  // Monitoring
  { name: 'Azure Monitor', provider: 'Azure', category: 'monitoring', description: 'Full-stack monitoring for apps and infrastructure', basePrice: 300 },

  // ==================== GCP ====================
  // Compute
  { name: 'Google Compute Engine', provider: 'GCP', category: 'compute', description: 'Customizable virtual machines running in Google data centers', basePrice: 900 },
  { name: 'Cloud Functions', provider: 'GCP', category: 'serverless', description: 'Event-driven serverless functions', basePrice: 500 },
  { name: 'Cloud Run', provider: 'GCP', category: 'serverless', description: 'Run stateless containers with serverless', basePrice: 650 },
  { name: 'Google Kubernetes Engine', provider: 'GCP', category: 'containers', description: 'Managed Kubernetes for containerized applications', basePrice: 800 },
  // Storage
  { name: 'Cloud Storage', provider: 'GCP', category: 'storage', description: 'Object storage for companies of all sizes', basePrice: 420 },
  { name: 'Persistent Disk', provider: 'GCP', category: 'storage', description: 'Block storage for VM instances', basePrice: 380 },
  // Database
  { name: 'Cloud SQL', provider: 'GCP', category: 'database', description: 'Fully managed relational database (MySQL, PostgreSQL, SQL Server)', basePrice: 850 },
  { name: 'Cloud Firestore', provider: 'GCP', category: 'database', description: 'Serverless NoSQL document database', basePrice: 600 },
  { name: 'Cloud Spanner', provider: 'GCP', category: 'database', description: 'Globally distributed, horizontally scalable relational database', basePrice: 1300 },
  { name: 'Memorystore', provider: 'GCP', category: 'database', description: 'Fully managed Redis and Memcached', basePrice: 580 },
  // Networking
  { name: 'Cloud VPC', provider: 'GCP', category: 'networking', description: 'Managed virtual network for Google Cloud resources', basePrice: 260 },
  { name: 'Cloud CDN', provider: 'GCP', category: 'cdn', description: 'Content delivery with Google\'s global edge network', basePrice: 380 },
  { name: 'Cloud Load Balancing', provider: 'GCP', category: 'networking', description: 'High performance, scalable load balancing', basePrice: 300 },
  { name: 'Cloud DNS', provider: 'GCP', category: 'networking', description: 'Reliable DNS serving with low latency', basePrice: 170 },
  // Security
  { name: 'Cloud IAM', provider: 'GCP', category: 'security', description: 'Fine-grained identity and access management', basePrice: 140 },
  { name: 'Cloud Armor', provider: 'GCP', category: 'security', description: 'DDoS protection and WAF', basePrice: 450 },
  { name: 'Cloud KMS', provider: 'GCP', category: 'security', description: 'Manage encryption keys on Google Cloud', basePrice: 280 },
  // AI/ML
  { name: 'Vertex AI', provider: 'GCP', category: 'ai_ml', description: 'ML platform to build, deploy, and scale AI models', basePrice: 1350 },
  { name: 'Cloud Vision AI', provider: 'GCP', category: 'ai_ml', description: 'Derive insights from images with pre-trained models', basePrice: 700 },
  // Monitoring
  { name: 'Cloud Monitoring', provider: 'GCP', category: 'monitoring', description: 'Monitor and manage cloud services', basePrice: 220 },
  { name: 'Cloud Logging', provider: 'GCP', category: 'monitoring', description: 'Store, search, analyze cloud logs', basePrice: 200 },
];

async function seedServices() {
  console.log('🌱 Seeding cloud services catalog...');
  
  // Check if already seeded
  const existing = await serviceCatalogDB.listAll();
  if (existing.length > 0) {
    console.log(`ℹ️  Already have ${existing.length} services. Skipping seed.`);
    return existing;
  }

  let count = 0;
  for (const service of CLOUD_SERVICES) {
    await serviceCatalogDB.create(service);
    count++;
    if (count % 10 === 0) console.log(`  ✅ Seeded ${count}/${CLOUD_SERVICES.length} services...`);
  }

  console.log(`🎉 Successfully seeded ${count} cloud services!`);
  return CLOUD_SERVICES;
}

// Run directly
if (require.main === module) {
  seedServices()
    .then(() => process.exit(0))
    .catch(err => {
      console.error('❌ Seed failed:', err);
      process.exit(1);
    });
}

module.exports = { seedServices, CLOUD_SERVICES };
