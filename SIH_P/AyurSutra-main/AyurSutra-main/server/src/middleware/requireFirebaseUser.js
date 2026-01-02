import { verifyIdToken } from '../config/firebaseAdmin.js';

export async function requireFirebaseUser(req, res, next) {
  try {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    if (!token) return res.status(401).json({ message: 'Missing token' });

    const decoded = await verifyIdToken(token); // uid, email, etc.
    req.firebase = decoded;
    next();
  } catch (e) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}
