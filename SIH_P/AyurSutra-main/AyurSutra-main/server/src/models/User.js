import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema(
  {
    uid: { type: String, required: true }, // remove index/unique here
    email: { type: String, lowercase: true, trim: true },
    role: { type: String, enum: ['patient','staff','doctor','admin'], default: 'patient' },
    name: String,
    phone: String,
    dob: String,
    allergies: { type: [String], default: [] },
    history: { type: [String], default: [] },
    notes: String,
    dosha: String,
    profileCompleted: { type: Boolean, default: false },
    appointmentCount: { type: Number, default: 0 }
  },
  { timestamps: true }
);

// Keep explicit, centralized index definitions
UserSchema.index({ uid: 1 }, { unique: true });
UserSchema.index({ email: 1 });
UserSchema.index({ role: 1, email: 1 });

export const User = mongoose.model('User', UserSchema);
