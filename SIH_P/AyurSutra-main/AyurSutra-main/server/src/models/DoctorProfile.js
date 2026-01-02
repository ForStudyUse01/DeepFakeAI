// server/src/models/DoctorProfile.js
import mongoose from 'mongoose';

const DoctorProfileSchema = new mongoose.Schema(
  {
    uid: { type: String, unique: true, index: true, required: true },
    name: String,
    email: String,
    phone: String,
    specialization: String,
    hours: String,
    age: Number,
    gender: String,
    bio: String,
    photo: String
  },
  { timestamps: true }
);

export const DoctorProfile = mongoose.model('DoctorProfile', DoctorProfileSchema);
