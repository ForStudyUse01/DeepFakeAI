import { Router } from 'express';
import { requireFirebaseUser } from '../../middleware/requireFirebaseUser.js';
import { User } from '../../models/User.js';

const router = Router();

// GET /api/admin/patients
router.get('/patients', requireFirebaseUser, async (req, res) => {
  const items = await User.find({ role: 'patient' }, {
    uid: 1, email: 1, name: 1, phone: 1, dob: 1, notes: 1, allergies: 1, history: 1, active: 1
  }).sort({ name: 1, email: 1 }).limit(1000);
  return res.json({ items: items.map(d => ({ ...d.toObject(), id: d._id.toString() })) });
});

// PATCH /api/admin/patients/:id  body: { active }
router.patch('/patients/:id', requireFirebaseUser, async (req, res) => {
  const { id } = req.params;
  const { active } = req.body || {};
  if (typeof active !== 'boolean') return res.status(400).json({ message: 'active required' });
  const doc = await User.findByIdAndUpdate(id, { $set: { active } }, { new: true });
  if (!doc) return res.status(404).json({ message: 'Not found' });
  return res.json({ ok: true });
});

// DELETE /api/admin/patients/:id
router.delete('/patients/:id', requireFirebaseUser, async (req, res) => {
  const { id } = req.params;
  const doc = await User.findByIdAndDelete(id);
  if (!doc) return res.status(404).json({ message: 'Not found' });
  return res.json({ ok: true });
});

export default router;
