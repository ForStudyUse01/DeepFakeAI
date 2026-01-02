import admin from 'firebase-admin';

let app;
if (!admin.apps.length) {
  // Prefer Application Default Credentials; falls back to service account if provided
  app = admin.initializeApp({
    credential: admin.credential.applicationDefault()
  });
} else {
  app = admin.app();
}

export const firebaseAdmin = app;
export const verifyIdToken = (token) => admin.auth().verifyIdToken(token);
