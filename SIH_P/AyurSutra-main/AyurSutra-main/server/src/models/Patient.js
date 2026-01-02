import mongoose from 'mongoose';

const PatientSchema = new mongoose.Schema(
  {
    email: { type: String, unique: true, index: true, required: true },
    name: String,
    phone: String,
    dob: String,
    allergies: { type: [String], default: [] },
    history: { type: [String], default: [] },
    notes: String,
    // Optional: ownership/clinic scoping fields (e.g., clinicId)
  },
  { timestamps: true }
);

export const Patient = mongoose.model('Patient', PatientSchema);
