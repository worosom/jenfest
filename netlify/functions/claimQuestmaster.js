import admin from 'firebase-admin';

// Seats the first Questmaster. Firestore rules only let existing Questmasters appoint new ones,
// so the very first seat is granted here, with admin credentials, to the bootstrap account only.

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
  });
}

const BOOTSTRAP_EMAIL = process.env.QUESTMASTER_BOOTSTRAP_EMAIL || 'alexander.morosow@gmail.com';

const reply = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return reply(405, { error: 'Method not allowed' });
  }

  const authHeader = event.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return reply(401, { error: 'Missing authentication token' });
  }

  let decoded;
  try {
    decoded = await admin.auth().verifyIdToken(authHeader.slice('Bearer '.length));
  } catch {
    return reply(401, { error: 'Invalid token' });
  }

  if ((decoded.email || '').toLowerCase() !== BOOTSTRAP_EMAIL.toLowerCase()) {
    return reply(403, { error: 'Only the founding Questmaster may claim the first seat. Ask a Questmaster to appoint you.' });
  }

  try {
    await admin.firestore().collection('roles').doc(decoded.uid).set(
      {
        questmaster: true,
        appointedBy: 'founding',
        appointedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
    return reply(200, { success: true });
  } catch (error) {
    console.error('Error seating Questmaster:', error);
    return reply(500, { error: 'Failed to seat Questmaster' });
  }
};
