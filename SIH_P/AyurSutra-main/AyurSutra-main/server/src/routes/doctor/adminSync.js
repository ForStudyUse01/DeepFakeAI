import { Router } from 'express';
import { requireFirebaseUser } from '../../middleware/requireFirebaseUser.js';
import { AdminSnapshot } from '../../models/AdminSnapshot.js';

const router = Router();

// POST /api/doctor/admin-sync
router.post('/admin-sync', requireFirebaseUser, async (req, res) => {
const { uid } = req.firebase;
const payload = req.body || {};
await AdminSnapshot.create({ doctorUid: uid, payload });
return res.status(201).json({ ok: true });
});

export default router;