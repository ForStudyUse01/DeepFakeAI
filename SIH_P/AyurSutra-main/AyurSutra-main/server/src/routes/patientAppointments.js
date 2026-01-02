import { Router } from 'express';
import { requireFirebaseUser } from '../middleware/requireFirebaseUser.js';
import { Appointment } from '../models/Appointment.js';
import { User } from '../models/User.js';

const router = Router();

// POST /api/patient/appointments
router.post('/appointments', requireFirebaseUser, async (req, res) => {
  const { uid } = req.firebase;
  const { date, time, center, practitioner, treatments, totalPrice } = req.body || {};

  if (!date || !time || !center || !practitioner || !Array.isArray(treatments) || typeof totalPrice !== 'number') {
    return res.status(400).json({ message: 'Missing or invalid fields' });
  }

  // Optional: validate overlap, sanitize prices server-side, etc.
  // Example basic overlap check (same date/time for same uid):
  const exists = await Appointment.findOne({ userUid: uid, date, time, status: { $ne: 'Cancelled' } });
  if (exists) return res.status(409).json({ message: 'Appointment already exists at that time' });

  const appt = await Appointment.create({
    userUid: uid,
    date,
    time,
    center,
    practitioner,
    treatments: treatments.map(t => ({ id: t.id, name: t.name, price: t.price })),
    totalPrice,
    status: 'Confirmed'
  });

  await User.updateOne({ uid }, { $inc: { appointmentCount: 1 } }, { upsert: true });

  return res.status(201).json({ id: appt._id.toString(), appointment: appt });
});

// GET /api/patient/appointments
router.get('/appointments', requireFirebaseUser, async (req, res) => {
  const { uid } = req.firebase;
  const { status, from, to } = req.query;
  const filter = { userUid: uid };
  if (status) filter.status = status;
  if (from || to) {
    // naive date string range
    filter.date = {};
    if (from) filter.date.$gte = from;
    if (to) filter.date.$lte = to;
  }
  const items = await Appointment.find(filter).sort({ date: -1, createdAt: -1 });
  // Map id to string for frontend convenience
  const mapped = items.map(a => ({ ...a.toObject(), id: a._id.toString() }));
  return res.json({ items: mapped });
});

// POST /api/patient/appointments/:id/cancel
router.post('/appointments/:id/cancel', requireFirebaseUser, async (req, res) => {
  const { uid } = req.firebase;
  const { id } = req.params;
  const appt = await Appointment.findById(id);
  if (!appt) return res.status(404).json({ message: 'Appointment not found' });
  if (appt.userUid !== uid) return res.status(403).json({ message: 'Forbidden' });
  if (appt.status === 'Cancelled') return res.json({ ok: true }); // idempotent

  appt.status = 'Cancelled';
  await appt.save();
  return res.json({ ok: true });
});

export default router;
