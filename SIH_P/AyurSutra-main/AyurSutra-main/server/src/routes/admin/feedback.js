import { Router } from 'express';
import { requireFirebaseUser } from '../../middleware/requireFirebaseUser.js';
import { Feedback } from '../../models/Feedback.js';

const router = Router();

// GET /api/admin/feedback
router.get('/feedback', requireFirebaseUser, async (req, res) => {
  const items = await Feedback.find({}).sort({ submittedAt: -1, createdAt: -1 });
  return res.json({ items: items.map(x => ({ ...x.toObject(), id: x._id.toString() })) });
});

// DELETE /api/admin/feedback/:id
router.delete('/feedback/:id', requireFirebaseUser, async (req, res) => {
  const { id } = req.params;
  const doc = await Feedback.findByIdAndDelete(id);
  if (!doc) return res.status(404).json({ message: 'Not found' });
  return res.json({ ok: true });
});

export default router;
