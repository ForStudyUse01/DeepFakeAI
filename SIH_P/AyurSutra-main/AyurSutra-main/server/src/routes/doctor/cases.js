import { Router } from 'express';
import { requireFirebaseUser } from '../../middleware/requireFirebaseUser.js';
import { DoctorCase } from '../../models/DoctorCase.js';

const router = Router();

// GET /api/doctor/cases
router.get('/cases', requireFirebaseUser, async (req, res) => {
const { uid } = req.firebase;
const { patientEmail } = req.query;
const filter = { doctorUid: uid };
if (patientEmail) filter.patientEmail = patientEmail;
const items = await DoctorCase.find(filter).sort({ createdAt: -1 });
const mapped = items.map(x => ({ ...x.toObject(), id: x._id.toString() }));
return res.json({ items: mapped });
});

// GET /api/doctor/cases/:id
router.get('/cases/:id', requireFirebaseUser, async (req, res) => {
const { uid } = req.firebase;
const { id } = req.params;
const c = await DoctorCase.findById(id);
if (!c || c.doctorUid !== uid) return res.status(404).json({ message: 'Not found' });
return res.json({ caseItem: { ...c.toObject(), id: c._id.toString() } });
});

// POST /api/doctor/cases
router.post('/cases', requireFirebaseUser, async (req, res) => {
const { uid } = req.firebase;
const { patientEmail, subjective, objective, assessment, plan, attachments } = req.body || {};
if (!patientEmail) return res.status(400).json({ message: 'patientEmail required' });
const c = await DoctorCase.create({ doctorUid: uid, patientEmail, subjective, objective, assessment, plan, attachments: attachments || [] });
return res.status(201).json({ id: c._id.toString() });
});

// PUT /api/doctor/cases/:id
router.put('/cases/:id', requireFirebaseUser, async (req, res) => {
const { uid } = req.firebase;
const { id } = req.params;
const c = await DoctorCase.findById(id);
if (!c || c.doctorUid !== uid) return res.status(404).json({ message: 'Not found' });
const allowed = ['patientEmail','subjective','objective','assessment','plan','attachments'];
for (const k of allowed) if (k in req.body) c[k] = req.body[k];
await c.save();
return res.json({ ok: true });
});

export default router;