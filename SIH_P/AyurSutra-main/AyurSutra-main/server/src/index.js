import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { connectDB } from './config/db.js';
import authRoutes from './routes/auth.js';
import usersRoutes from './routes/users.js';
// import patientAppointmentsRoutes from './routes/patientAppointments.js';
import patientFeedbackRoutes from './routes/patientFeedback.js';
import patientEmergenciesRoutes from './routes/patientEmergencies.js';
import doctorProfileRoutes from './routes/doctor/profile.js';
import doctorAppointmentsRoutes from './routes/doctor/appointments.js';
import doctorPatientsRoutes from './routes/doctor/patients.js';
// import doctorCasesRoutes from './routes/doctor/cases.js';
// import doctorAdminSyncRoutes from './routes/doctor/adminSync.js';
import patientAppointmentsRoutes from './routes/patient/appointments.js';
import adminAppointmentsRoutes from './routes/admin/appointments.js';
import adminPatientsRoutes from './routes/admin/patients.js';
import adminDoctorsRoutes from './routes/admin/doctors.js';
import adminFeedbackRoutes from './routes/admin/feedback.js';
import adminStatsRoutes from './routes/admin/stats.js';


const app = express();

// Security & parsing
app.use(helmet());
app.use(express.json());

// CORS: restrict to frontend origin
// const corsOptions = {
//   origin: process.env.CORS_ORIGIN || 'http://localhost:5173'
// };
// app.use(cors(corsOptions));

// app.use(cors({
//   origin: [process.env.CORS_ORIGIN, 'http://127.0.0.1:5500', 'http://localhost:5500', 'http://localhost:5173'],
//   methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
//   allowedHeaders: ['Content-Type', 'Authorization']
// }));

// Allow all origins and common headers/methods
app.use(cors({
  origin: true, // reflect request origin
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
  optionsSuccessStatus: 200
}));



// Health check
app.get('/api/health', (req, res) => res.json({ ok: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
// app.use('/api/patient', patientAppointmentsRoutes);
app.use('/api/patient', patientFeedbackRoutes);
app.use('/api/patient', patientEmergenciesRoutes);
app.use('/api/doctor', doctorProfileRoutes);
app.use('/api/doctor', doctorAppointmentsRoutes);
app.use('/api/doctor', doctorPatientsRoutes);
// app.use('/api/doctor', doctorCasesRoutes);
// app.use('/api/doctor', doctorAdminSyncRoutes);
app.use('/api/patient', patientAppointmentsRoutes);
app.use('/api/admin', adminAppointmentsRoutes);
app.use('/api/admin', adminPatientsRoutes);
app.use('/api/admin', adminDoctorsRoutes);
app.use('/api/admin', adminFeedbackRoutes);
app.use('/api/admin', adminStatsRoutes);


// Start
const PORT = process.env.PORT || 4000;
const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error('Missing MONGODB_URI');
  process.exit(1);
}

connectDB(MONGODB_URI).then(() => {
  app.listen(PORT, () => console.log(`API listening on :${PORT}`));
});
