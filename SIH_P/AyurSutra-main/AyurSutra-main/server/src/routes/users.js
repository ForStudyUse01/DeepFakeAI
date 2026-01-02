import { Router } from 'express';
import { requireFirebaseUser } from '../middleware/requireFirebaseUser.js';
import { User } from '../models/User.js';

const router = Router();


function normalizeRole(role) {
  if (!role) return null;
  const r = String(role).trim().toLowerCase();
  const mapped = r === 'clinic' ? 'staff' : r;
  const allowed = new Set(['patient','staff','doctor','admin']);
  return allowed.has(mapped) ? mapped : null;
}


/**
 * Example protected route for role-based routing.
 */
router.get('/route', requireFirebaseUser, async (req, res) => {
  const { uid } = req.firebase;
  const user = await User.findOne({ uid });
  if (!user) return res.status(404).json({ message: 'User profile not found' });

  return res.json({ role: user.role, profileCompleted: user.profileCompleted });
});


// GET /api/users/profile (unchanged)
router.get('/profile', requireFirebaseUser, async (req, res) => {
  const { uid, email } = req.firebase;
  let user = await User.findOne({ uid });
  if (!user) user = await User.create({ uid, email, profileCompleted: false, appointmentCount: 0, role: 'patient' });
  return res.json({ user });
});

// PUT /api/users/profile
router.put('/profile', requireFirebaseUser, async (req, res) => {
  const { uid, email } = req.firebase;

  // Only allow listed fields
  const allowed = ['name','dob','dosha','allergy','profileCompleted','role'];
  const body = req.body || {};
  const updates = {};
  for (const k of allowed) if (k in body) updates[k] = body[k];

  // Enforce canonical role if provided
  if ('role' in updates) {
    const normalized = normalizeRole(updates.role);
    if (!normalized) delete updates.role; else updates.role = normalized;
  }

  const user = await User.findOneAndUpdate(
    { uid },
    { $set: { email, ...updates } },
    { new: true, upsert: true }
  );

  return res.json({ user });
});




export default router;