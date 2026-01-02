import { Router } from 'express';
import { requireFirebaseUser } from '../middleware/requireFirebaseUser.js';
import { Emergency } from '../models/Emergency.js';

const router = Router();

// POST /api/patient/emergencies
router.post('/emergencies', requireFirebaseUser, async (req, res) => {
  const { uid } = req.firebase;
  const { symptoms } = req.body || {};
  if (!symptoms || typeof symptoms !== 'string') {
    return res.status(400).json({ message: 'Symptoms are required' });
  }
  const em = await Emergency.create({ userUid: uid, symptoms, status: 'New' });
  return res.status(201).json({ id: em._id.toString() });
});

export default router;
