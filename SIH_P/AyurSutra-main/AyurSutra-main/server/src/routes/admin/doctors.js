import { Router } from 'express';
import { requireFirebaseUser } from '../../middleware/requireFirebaseUser.js';
import { DoctorProfile } from '../../models/DoctorProfile.js';

const router = Router();

// GET /api/admin/doctors
router.get('/doctors', requireFirebaseUser, async (req, res) => {
  const items = await DoctorProfile.find({}, {
    uid: 1, name: 1, email: 1, phone: 1, specialization: 1, hours: 1, photo: 1, active: 1
  }).sort({ name: 1 }).limit(1000);
  return res.json({ items: items.map(d => ({ ...d.toObject(), id: d._id.toString() })) });
});

// PATCH /api/admin/doctors/:id  body: { active }
router.patch('/doctors/:id', requireFirebaseUser, async (req, res) => {
  const { id } = req.params;
  const { active } = req.body || {};
  if (typeof active !== 'boolean') return res.status(400).json({ message: 'active required' });
  const doc = await DoctorProfile.findByIdAndUpdate(id, { $set: { active } }, { new: true });
  if (!doc) return res.status(404).json({ message: 'Not found' });
  return res.json({ ok: true });
});

// DELETE /api/admin/doctors/:id
router.delete('/doctors/:id', requireFirebaseUser, async (req, res) => {
  const { id } = req.params;
  const doc = await DoctorProfile.findByIdAndDelete(id);
  if (!doc) return res.status(404).json({ message: 'Not found' });
  return res.json({ ok: true });
});

export default router;
