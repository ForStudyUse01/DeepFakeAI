import { Router } from 'express';
import mongoose from 'mongoose';
import { requireFirebaseUser } from '../../middleware/requireFirebaseUser.js';
import { Emergency } from '../../models/AdminEmergency.js';

const router = Router();

// GET /api/admin/emergencies
router.get('/emergencies', requireFirebaseUser, async (req, res) => {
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
        symptoms: 1,
        status: 1,
        submittedAt: 1,
        patient: {
          uid: '$patient.uid',
          name: '$patient.name',
          email: '$patient.email'
        },
        patientName: '$patient.name'
      }
    },
    { $sort: { submittedAt: -1, createdAt: -1 } }
  ];
  const items = await mongoose.connection.collection('emergencies').aggregate(pipeline).toArray();
  return res.json({ items });
});

// PATCH /api/admin/emergencies/:id  body: { status: 'Resolved' }
router.patch('/emergencies/:id', requireFirebaseUser, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};
  if (!status) return res.status(400).json({ message: 'status required' });
  const doc = await Emergency.findById(id);
  if (!doc) return res.status(404).json({ message: 'Not found' });
  doc.status = status;
  await doc.save();
  return res.json({ ok: true });
});

export default router;
