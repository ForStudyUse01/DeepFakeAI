// server/src/models/Appointment.js
import mongoose from 'mongoose';

const TreatmentSchema = new mongoose.Schema(
  { id: Number, name: String, price: Number },
  { _id: false }
);

const AppointmentSchema = new mongoose.Schema(
  {
    userUid: { type: String, index: true, required: true }, // patient Firebase uid
    doctorUid: { type: String, index: true },               // optional: assigned doctor uid
    patientEmail: { type: String },
    patientName: { type: String },

    date: { type: String, required: true },                 // 'YYYY-MM-DD'
    time: { type: String, required: true },                 // 'HH:MM'
    center: { type: String },
    practitioner: { type: String, required: true },         // doctor display name
    treatments: { type: [TreatmentSchema], default: [] },
    totalPrice: { type: Number, required: true },
    status: { type: String, enum: ['Confirmed','Cancelled','In Session','Completed'], default: 'Confirmed', index: true }
  },
  { timestamps: true }
);

AppointmentSchema.index({ userUid: 1, date: -1 });
AppointmentSchema.index({ doctorUid: 1, date: -1 });

export const Appointment = mongoose.model('Appointment', AppointmentSchema);
