import { Router } from 'express';
import { requireFirebaseUser } from '../middleware/requireFirebaseUser.js';
import { Feedback } from '../models/Feedback.js';

const router = Router();

// POST /api/patient/feedback
router.post('/feedback', requireFirebaseUser, async (req, res) => {
  const { uid } = req.firebase;
  const { rating, comments } = req.body || {};
  if (typeof rating !== 'number' || rating < 1 || rating > 5) {
    return res.status(400).json({ message: 'Invalid rating' });
  }
  const fb = await Feedback.create({ userUid: uid, rating, comments: comments || '' });
  return res.status(201).json({ id: fb._id.toString() });
});

export default router;
