import { Router } from 'express';
import mongoose from 'mongoose';
import { requireFirebaseUser } from '../../middleware/requireFirebaseUser.js';
import { Appointment } from '../../models/Appointment.js';

const router = Router();

// GET /api/admin/appointments
router.get('/appointments', requireFirebaseUser, async (req, res) => {
  try {
    const pipeline = [
      { $match: {} },
      {
        $lookup: {
          from: 'users',
          localField: 'userUid',
          foreignField: 'uid',
          as: 'patient'
        }
      },
      { $addFields: { patient: { $first: '$patient' } } },
      {
        $project: {
          id: { $toString: '$_id' },
          userUid: 1,
          doctorUid: 1,
          patientEmail: { $ifNull: ['$patient.email', '$patientEmail'] },
          patientName: { $ifNull: ['$patient.name', '$patientName'] },
          date: 1,
          time: 1,
          center: 1,
          practitioner: 1,
          treatments: 1,
          totalPrice: 1,
          status: 1,
          createdAt: 1,
          updatedAt: 1,
          patientDetails: {
            uid: '$patient.uid',
            email: '$patient.email',
            name: '$patient.name',
            phone: '$patient.phone',
            dob: '$patient.dob'
          }
        }
      },
      { $sort: { date: -1, createdAt: -1 } }
    ];
    const items = await mongoose.connection.collection('appointments').aggregate(pipeline).toArray();
    return res.json({ items });
  } catch (e) {
    return res.status(500).json({ message: 'Server error' });
  }
});

// PATCH /api/admin/appointments/:id  body: { status }
router.patch('/appointments/:id', requireFirebaseUser, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};
    if (!status) return res.status(400).json({ message: 'status required' });

    const appt = await Appointment.findById(id);
    if (!appt) return res.status(404).json({ message: 'Not found' });
    appt.status = status;
    await appt.save();
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ message: 'Server error' });
  }
});

export default router;
