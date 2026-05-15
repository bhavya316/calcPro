const fs = require('fs');
const path = require('path');
const admin = require('firebase-admin');
const env = require('./env');

let firebaseApp = null;

function getFirebaseApp() {
  if (firebaseApp) {
    return firebaseApp;
  }

  const serviceAccountPath = path.resolve(process.cwd(), env.firebaseServiceAccountPath);

  if (!fs.existsSync(serviceAccountPath)) {
    throw new Error(`Firebase service account file not found at ${serviceAccountPath}`);
  }

  const serviceAccount = require(serviceAccountPath);

  firebaseApp = admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });

  return firebaseApp;
}

function verifyFirebaseIdToken(idToken) {
  return getFirebaseApp().auth().verifyIdToken(idToken);
}

module.exports = {
  getFirebaseApp,
  verifyFirebaseIdToken
};
