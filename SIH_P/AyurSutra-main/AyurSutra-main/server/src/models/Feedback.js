import mongoose from 'mongoose';

const FeedbackSchema = new mongoose.Schema(
  {
    userUid: { type: String, index: true, required: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    comments: { type: String, default: '' },
    submittedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

export const Feedback = mongoose.model('Feedback', FeedbackSchema);
