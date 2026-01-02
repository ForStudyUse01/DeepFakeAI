import { Router } from 'express';
import { requireFirebaseUser } from '../../middleware/requireFirebaseUser.js';
import { DoctorProfile } from '../../models/DoctorProfile.js';

const router = Router();

// GET /api/doctor/profile
router.get('/profile', requireFirebaseUser, async (req, res) => {
  const { uid, email } = req.firebase;
  let profile = await DoctorProfile.findOne({ uid });
  if (!profile) {
    profile = await DoctorProfile.create({ uid, email });
  }
  return res.json({ profile });
});

// PUT /api/doctor/profile
router.put('/profile', requireFirebaseUser, async (req, res) => {
  const { uid } = req.firebase;
  // allowlist fields to prevent arbitrary writes
  const allowed = ['name','email','phone','specialization','hours','age','gender','bio','photo'];
  const updates = {};
  for (const k of allowed) if (k in req.body) updates[k] = req.body[k];

  const profile = await DoctorProfile.findOneAndUpdate(
    { uid },
    { $set: updates },
    { new: true, upsert: true }
  );
  return res.json({ profile });
});

// POST /api/doctor/profile/photo/upload-url
router.post('/profile/photo/upload-url', requireFirebaseUser, async (req, res) => {
  // Generate a presigned URL with your chosen object storage (e.g., AWS S3, GCS)
  // For example purposes, return dummy structure; implement real signing in production.
  const { filename, contentType } = req.body || {};
  if (!filename) return res.status(400).json({ message: 'filename required' });

  // Implementation placeholder: integrate with s3/gcs sdk to sign
  const uploadUrl = `https://example-object-store/upload/${encodeURIComponent(filename)}`;
  const publicUrl = `https://cdn.example.com/doctor/${encodeURIComponent(filename)}`;
  const headers = {}; // e.g., { 'x-amz-acl': 'public-read' }

  return res.json({ uploadUrl, publicUrl, headers });
});

export default router;
