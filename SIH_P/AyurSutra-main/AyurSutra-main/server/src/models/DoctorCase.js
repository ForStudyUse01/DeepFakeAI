import mongoose from 'mongoose';

const DoctorCaseSchema = new mongoose.Schema(
  {
    doctorUid: { type: String, index: true, required: true },
    patientEmail: { type: String, index: true, required: true },
    subjective: String,
    objective: String,
    assessment: String,
    plan: String,
    attachments: { type: [String], default: [] }
  },
  { timestamps: true }
);

export const DoctorCase = mongoose.model('DoctorCase', DoctorCaseSchema);
