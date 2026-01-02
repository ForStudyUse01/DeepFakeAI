import { Router } from 'express';
import { requireFirebaseUser } from '../../middleware/requireFirebaseUser.js';
import { Appointment } from '../../models/Appointment.js';
import { User } from '../../models/User.js';
import { DoctorProfile } from '../../models/DoctorProfile.js';
import { Emergency } from '../../models/Emergency.js';
import { Feedback } from '../../models/Feedback.js';

const router = Router();

// GET /api/admin/stats
router.get('/stats', requireFirebaseUser, async (req, res) => {
  const [appointments, patients, doctors, emergencies, feedback] = await Promise.all([
    Appointment.countDocuments({}),
    User.countDocuments({ role: 'patient' }),
    DoctorProfile.countDocuments({}),
    Emergency.countDocuments({}),
    Feedback.countDocuments({})
  ]);
  return res.json({ appointments, patients, doctors, emergencies, feedback });
});

export default router;
