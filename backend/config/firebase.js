const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const { getStorage } = require('firebase-admin/storage');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

// Resolve service account either from JSON environment variable string or local file
let serviceAccount;

if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
  try {
    serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  } catch {
    // JSON.parse error messages can contain excerpts of the credential.
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON must contain the raw Firebase service account JSON object');
  }
  if (!serviceAccount || typeof serviceAccount !== 'object' ||
      !['project_id', 'client_email', 'private_key'].every(
        key => typeof serviceAccount[key] === 'string' && serviceAccount[key].trim()
      )) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON must include project_id, client_email, and private_key');
  }
}

if (!serviceAccount) {
  const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || './firebaseServiceAccount.json';
  const resolvedPath = path.resolve(__dirname, '..', serviceAccountPath);
  if (fs.existsSync(resolvedPath)) {
    serviceAccount = require(resolvedPath);
  } else {
    console.warn(`⚠️ Warning: Firebase service account file not found at ${resolvedPath}`);
  }
}

let app;
if (getApps().length === 0 && serviceAccount) {
  let credential;
  try {
    credential = cert(serviceAccount);
  } catch {
    throw new Error('Firebase service account credentials are invalid. Use a Firebase Admin service account key JSON file.');
  }
  app = initializeApp({
    credential,
    projectId: serviceAccount.project_id,
    storageBucket: `${serviceAccount.project_id}.firebasestorage.app`,
  });
} else if (getApps().length > 0) {
  app = getApps()[0];
}

const db = app ? getFirestore(app) : null;
const auth = app ? getAuth(app) : null;
const storage = app ? getStorage(app) : null;

if (db) {
  db.settings({ ignoreUndefinedProperties: true });
}

module.exports = { db, auth, storage };
