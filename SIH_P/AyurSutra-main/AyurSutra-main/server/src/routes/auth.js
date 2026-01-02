import { Router } from 'express';
import { requireFirebaseUser } from '../middleware/requireFirebaseUser.js';
import { User } from '../models/User.js';

const router = Router();

/**
 * POST /api/auth/signup
 * Body: { role }
 * Requires Firebase ID token in Authorization header (user must already be signed up via Firebase on the client).
 * Creates or updates MongoDB user record mapped to Firebase uid.
 */

function normalizeRole(role) {
  if (!role) return 'patient';
  const r = String(role).trim().toLowerCase();
  // Map legacy "clinic" to staff
  const mapped = r === 'clinic' ? 'staff' : r;
  const allowed = new Set(['patient','staff','doctor','admin']);
  return allowed.has(mapped) ? mapped : 'patient';
}

router.post('/signup', requireFirebaseUser, async (req, res) => {
  try {
    const { uid, email } = req.firebase;
    const role = normalizeRole(req.body?.role);
    // profileCompleted policy: clinic used to mean non-patient; treat staff/doctor as profileCompleted true?
    const profileCompleted = role !== 'patient';

    const user = await User.findOneAndUpdate(
      { uid },
      { $set: { uid, email, role, profileCompleted } },
      { new: true, upsert: true }
    );

    return res.status(201).json({
      user: {
        id: user._id,
        uid: user.uid,
        email: user.email,
        role: user.role,
        profileCompleted: user.profileCompleted
      }
    });
  } catch (e) {
    return res.status(500).json({ message: 'An error occurred. Please try again.' });
  }
});

/**
 * GET /api/auth/me
 * Returns the MongoDB profile for current Firebase user.
 */
router.get('/me', requireFirebaseUser, async (req, res) => {
  try {
    const { uid } = req.firebase;
    const user = await User.findOne({ uid });
    if (!user) return res.status(404).json({ message: 'User profile not found' });
    return res.json({ user });
  } catch {
    return res.status(500).json({ message: 'An error occurred. Please try again.' });
  }
});

export default router;
