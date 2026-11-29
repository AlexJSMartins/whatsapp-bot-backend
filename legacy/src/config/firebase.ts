import admin from 'firebase-admin';

const serviceAccountPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || '';

if (!admin.apps.length) {
    if (serviceAccountPath) {
        admin.initializeApp({
            credential: admin.credential.cert(require(serviceAccountPath)),
        });
    } else {
        admin.initializeApp({
            credential: admin.credential.applicationDefault(),
        });
    }
}

export const db = admin.firestore();
export default admin;