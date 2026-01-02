import mongoose from 'mongoose';

const AdminSnapshotSchema = new mongoose.Schema(
  {
    doctorUid: { type: String, index: true, required: true },
    payload: {}, // mixed snapshot object with profile/patients/appts/etc
  },
  { timestamps: true }
);

export const AdminSnapshot = mongoose.model('AdminSnapshot', AdminSnapshotSchema);
