import { Router } from 'express';
import { requireFirebaseUser } from '../../middleware/requireFirebaseUser.js';
import mongoose from 'mongoose';

const router = Router();

// GET /api/doctor/appointments
router.get('/appointments', requireFirebaseUser, async (req, res) => {
  try {
    const { status, from, to } = req.query;

    const match = {};
    if (status) match.status = status;
    // Do not parse or transform date/time; compare string boundaries only if provided
    if (from || to) {
      match.date = {};
      if (from) match.date.$gte = String(from);
      if (to) match.date.$lte = String(to);
    }

    const pipeline = [
      { $match: match },

      // Join to Users on uid; if there is no match, patient stays null but the appt still returns
      {
        $lookup: {
          from: 'users',
          localField: 'userUid',
          foreignField: 'uid',
          as: 'patient'
        }
      },
      { $addFields: { patient: { $first: '$patient' } } },

      // Project a stable shape for the frontend
      {
        $project: {
          id: { $toString: '$_id' },
          userUid: 1,
          doctorUid: 1,
          date: 1,
          time: 1,
          center: 1,
          practitioner: 1,
          treatments: 1,
          totalPrice: 1,
          status: 1,
          createdAt: 1,
          updatedAt: 1,

          patientEmail: { $ifNull: ['$patient.email', '$patientEmail'] },
          patientName: { $ifNull: ['$patient.name', '$patientName'] },

          patientDetails: {
            uid: '$patient.uid',
            email: '$patient.email',
            name: '$patient.name',
            phone: '$patient.phone',
            dob: '$patient.dob',
            allergies: '$patient.allergies',
            history: '$patient.history',
            notes: '$patient.notes'
          }
        }
      },

      { $sort: { date: -1, createdAt: -1 } }
    ];

    const items = await mongoose.connection.collection('appointments').aggregate(pipeline).toArray();
    // Temporary debug to confirm server sees data
    console.log('doctor/appointments count:', items.length);
    return res.json({ items });
  } catch (e) {
    console.error('doctor/appointments error:', e);
    return res.status(500).json({ message: 'Server error' });
  }
});

export default router;
