// server/src/routes/admin/users.js
import { Router } from 'express';
import { requireFirebaseUser } from '../../middleware/requireFirebaseUser.js';
import { User } from '../../models/User.js';

const router = Router();

// PUT /api/admin/users/:id/role  body: { role: "staff" | "doctor" | "admin" | "patient" | "clinic" }
router.put('/users/:id/role', requireFirebaseUser, async (req, res) => {
  // Optional: check req.firebase custom claims or Mongo role to ensure only admin can change roles
  // if (req.firebase.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });

  const { id } = req.params;
  let { role } = req.body || {};
  if (!role) return res.status(400).json({ message: 'role required' });

  // Normalize "clinic" -> "staff" by policy
  const allowed = new Set(['patient', 'staff', 'doctor', 'admin']);
  if (role === 'clinic') role = 'staff';
  if (!allowed.has(role)) return res.status(400).json({ message: 'invalid role' });

  const result = await User.updateOne({ _id: id }, { $set: { role } }); // precise field update [web:171][web:173]
  if (!result.matchedCount && !result.n) return res.status(404).json({ message: 'user not found' });
  return res.json({ ok: true, role });
});

export default router;
