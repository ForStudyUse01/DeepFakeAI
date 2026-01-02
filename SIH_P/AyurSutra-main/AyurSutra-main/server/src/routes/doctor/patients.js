// server/src/routes/doctor/patients.js
import { Router } from 'express';
import { requireFirebaseUser } from '../../middleware/requireFirebaseUser.js';
import { User } from '../../models/User.js';

const router = Router();

/**
 * GET /api/doctor/patients?q=
 * Lists patient users (role: patient), with optional name/email/phone search.
 */
router.get('/patients', requireFirebaseUser, async (req, res) => {
  const { q } = req.query;
  const filter = { role: 'patient' };
  if (q) {
    const re = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: re }, { email: re }, { phone: re }];
  }
  const items = await User.find(filter, {
    uid: 1, email: 1, name: 1, phone: 1, dob: 1, allergies: 1, history: 1, notes: 1
  }).sort({ name: 1, email: 1 }).limit(500);
  return res.json({ items });
});

/**
 * GET /api/doctor/patients/:email
 * Patient detail by email from Users.
 */
router.get('/patients/:email', requireFirebaseUser, async (req, res) => {
  const email = decodeURIComponent(req.params.email);
  const patient = await User.findOne({ email, role: 'patient' }, {
    uid: 1, email: 1, name: 1, phone: 1, dob: 1, allergies: 1, history: 1, notes: 1
  });
  if (!patient) return res.status(404).json({ message: 'Not found' });
  return res.json({ patient });
});

/**
 * PUT /api/doctor/patients/:email
 * Update patient profile fields on Users.
 */
router.put('/patients/:email', requireFirebaseUser, async (req, res) => {
  const email = decodeURIComponent(req.params.email);
  const allowed = ['name','phone','dob','notes','history','allergies'];
  const patch = {};
  for (const k of allowed) if (k in req.body) patch[k] = req.body[k];
  const patient = await User.findOneAndUpdate({ email, role: 'patient' }, { $set: patch }, { new: true });
  if (!patient) return res.status(404).json({ message: 'Not found' });
  return res.json({ patient });
});

export default router;
