// server/src/routes/patient/appointments.js
import { Router } from 'express';
import { requireFirebaseUser } from '../../middleware/requireFirebaseUser.js';
import { Appointment } from '../../models/Appointment.js';
import { User } from '../../models/User.js';

const router = Router();

router.post('/appointments', requireFirebaseUser, async (req, res) => {
  const { uid, email } = req.firebase;
  const { date, time, center, practitioner, treatments, totalPrice, doctorUid } = req.body || {};

  if (!date || !time || !Array.isArray(treatments) || typeof totalPrice !== 'number' || !practitioner) {
    return res.status(400).json({ message: 'Missing or invalid fields' });
  }

  const conflict = await Appointment.findOne({ userUid: uid, date, time, status: { $ne: 'Cancelled' } });
  if (conflict) return res.status(409).json({ message: 'Appointment already exists for that time' });

  const appt = await Appointment.create({
    userUid: uid,
    doctorUid: doctorUid || undefined,
    patientEmail: email,
    date,
    time,
    center: center || '',
    practitioner,
    treatments: treatments.map(t => ({ id: t.id, name: t.name, price: t.price })),
    totalPrice,
    status: 'Confirmed'
  });

  await User.updateOne({ uid }, { $inc: { appointmentCount: 1 } }, { upsert: true });

  return res.status(201).json({ id: appt._id.toString(), appointment: appt });
});

router.get('/appointments', requireFirebaseUser, async (req, res) => {
  const { uid } = req.firebase;
  const items = await Appointment.find({ userUid: uid }).sort({ date: -1, createdAt: -1 });
  return res.json({ items: items.map(a => ({ ...a.toObject(), id: a._id.toString() })) });
});

export default router;
