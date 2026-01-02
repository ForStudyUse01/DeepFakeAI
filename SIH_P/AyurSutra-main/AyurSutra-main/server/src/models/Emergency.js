import mongoose from 'mongoose';

const EmergencySchema = new mongoose.Schema(
  {
    userUid: { type: String, index: true, required: true },
    symptoms: { type: String, required: true },
    status: { type: String, enum: ['New', 'InProgress', 'Resolved'], default: 'New', index: true }
  },
  { timestamps: true }
);

export const Emergency = mongoose.model('Emergency', EmergencySchema);
