'use strict';

const express = require('express');
const path    = require('path');
const app     = express();
const PORT    = process.env.PORT || 3000;

/* ─────────────────────────────────────────────
   Middleware
───────────────────────────────────────────── */
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

/* ─────────────────────────────────────────────
   In-Memory Doctor Data
───────────────────────────────────────────── */
const doctors = [
  {
    id: 'D001',
    name: 'Dr. Sarah Mitchell',
    specialization: 'Cardiologist',
    qualification: 'MD, FACC — Harvard Medical School',
    experience: '15 years',
    rating: 4.9,
    reviews: 234,
    fee: 150,
    availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Friday'],
    slots: ['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM', '04:00 PM'],
    bio: 'Leading cardiologist specialising in preventive cardiology, heart failure management, and complex coronary interventions. Committed to evidence-based, patient-centred care.',
    initials: 'SM',
    color: '#e74c3c',
  },
  {
    id: 'D002',
    name: 'Dr. James Chen',
    specialization: 'Dermatologist',
    qualification: 'MD, FAAD — Johns Hopkins University',
    experience: '10 years',
    rating: 4.7,
    reviews: 189,
    fee: 120,
    availableDays: ['Monday', 'Wednesday', 'Thursday', 'Saturday'],
    slots: ['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM'],
    bio: 'Expert in medical and cosmetic dermatology, treating acne, eczema, psoriasis, and performing advanced laser and skin-cancer-screening procedures.',
    initials: 'JC',
    color: '#8e44ad',
  },
  {
    id: 'D003',
    name: 'Dr. Emily Rodriguez',
    specialization: 'Pediatrician',
    qualification: 'MD, FAAP — Stanford Medicine',
    experience: '12 years',
    rating: 4.9,
    reviews: 312,
    fee: 100,
    availableDays: ['Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    slots: ['09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM', '03:00 PM'],
    bio: 'Passionate about child health from infancy through adolescence, with expertise in developmental milestones, vaccination schedules, and chronic paediatric conditions.',
    initials: 'ER',
    color: '#27ae60',
  },
  {
    id: 'D004',
    name: 'Dr. Michael Patel',
    specialization: 'Neurologist',
    qualification: 'MD, PhD — Mayo Clinic College of Medicine',
    experience: '18 years',
    rating: 4.8,
    reviews: 156,
    fee: 180,
    availableDays: ['Monday', 'Tuesday', 'Thursday', 'Friday'],
    slots: ['10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM', '04:00 PM'],
    bio: 'Renowned neurologist with deep expertise in epilepsy, stroke rehabilitation, Parkinson\'s disease, and migraine management using the latest neuroscience protocols.',
    initials: 'MP',
    color: '#2980b9',
  },
  {
    id: 'D005',
    name: 'Dr. Lisa Thompson',
    specialization: 'Orthopedist',
    qualification: 'MD, FAAOS — Duke University School of Medicine',
    experience: '14 years',
    rating: 4.6,
    reviews: 198,
    fee: 160,
    availableDays: ['Monday', 'Wednesday', 'Friday'],
    slots: ['08:00 AM', '09:00 AM', '10:00 AM', '02:00 PM', '03:00 PM'],
    bio: 'Specialises in joint replacement, sports-medicine injuries, and spinal surgery using minimally invasive robotic-assisted techniques for faster patient recovery.',
    initials: 'LT',
    color: '#e67e22',
  },
  {
    id: 'D006',
    name: 'Dr. David Kim',
    specialization: 'General Physician',
    qualification: 'MBBS, MD — Johns Hopkins University',
    experience: '8 years',
    rating: 4.5,
    reviews: 421,
    fee: 80,
    availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    slots: ['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM'],
    bio: 'Primary care physician delivering comprehensive healthcare for all ages, managing acute illnesses, chronic disease, annual wellness exams, and preventive screenings.',
    initials: 'DK',
    color: '#0066cc',
  },
  {
    id: 'D007',
    name: 'Dr. Priya Sharma',
    specialization: 'Gynecologist',
    qualification: 'MD, FACOG — Columbia University Irving Medical Center',
    experience: '16 years',
    rating: 4.9,
    reviews: 287,
    fee: 140,
    availableDays: ['Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    slots: ['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM', '04:00 PM'],
    bio: 'Specialist in women\'s health, high-risk obstetrics, minimally invasive gynaecologic surgery, and reproductive endocrinology with a focus on compassionate patient care.',
    initials: 'PS',
    color: '#c0392b',
  },
  {
    id: 'D008',
    name: 'Dr. Robert Williams',
    specialization: 'Psychiatrist',
    qualification: 'MD, DFAPA — UCSF School of Medicine',
    experience: '20 years',
    rating: 4.8,
    reviews: 143,
    fee: 200,
    availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'],
    slots: ['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM'],
    bio: 'Board-certified psychiatrist specialising in anxiety disorders, depression, bipolar disorder, PTSD, and addiction psychiatry with integrative therapeutic approaches.',
    initials: 'RW',
    color: '#00a896',
  },
];

/* ─────────────────────────────────────────────
   Dynamic Seed Dates (relative to today)
───────────────────────────────────────────── */
const fmtDate  = (d) => d.toISOString().split('T')[0];
const addDays  = (d, n) => { const nd = new Date(d); nd.setDate(nd.getDate() + n); return nd; };
const now      = new Date();
const D0 = fmtDate(now);
const D1 = fmtDate(addDays(now, 1));
const D2 = fmtDate(addDays(now, 2));
const D3 = fmtDate(addDays(now, 3));
const D4 = fmtDate(addDays(now, 5));
const D5 = fmtDate(addDays(now, 6));
const D6 = fmtDate(addDays(now, 8));

/* ─────────────────────────────────────────────
   In-Memory Appointments (seeded)
───────────────────────────────────────────── */
let appointments = [
  { id: 'A1000', doctorId: 'D001', doctorName: 'Dr. Sarah Mitchell', specialization: 'Cardiologist',    patientName: 'John Doe',         patientAge: '45', patientPhone: '+1 555-123-4567', date: D0, slot: '09:00 AM', reason: 'Follow-up Visit',        status: 'approved',   fee: 150, notes: 'Annual cardiac check and ECG review.',    createdAt: new Date().toISOString(), updatedAt: null },
  { id: 'A1001', doctorId: 'D006', doctorName: 'Dr. David Kim',       specialization: 'General Physician', patientName: 'John Doe',         patientAge: '45', patientPhone: '+1 555-123-4567', date: D1, slot: '10:00 AM', reason: 'General Checkup',         status: 'pending',    fee: 80,  notes: '',                                       createdAt: new Date().toISOString(), updatedAt: null },
  { id: 'A1002', doctorId: 'D002', doctorName: 'Dr. James Chen',      specialization: 'Dermatologist',   patientName: 'Alice Johnson',    patientAge: '32', patientPhone: '+1 555-234-5678', date: D0, slot: '11:00 AM', reason: 'New Symptoms',            status: 'pending',    fee: 120, notes: 'Persistent rash on forearms for 2 weeks.', createdAt: new Date().toISOString(), updatedAt: null },
  { id: 'A1003', doctorId: 'D003', doctorName: 'Dr. Emily Rodriguez', specialization: 'Pediatrician',    patientName: 'Robert Smith (Guardian: Mark Smith)', patientAge: '8', patientPhone: '+1 555-345-6789', date: D0, slot: '02:00 PM', reason: 'General Checkup', status: 'approved', fee: 100, notes: 'Annual wellness visit.', createdAt: new Date().toISOString(), updatedAt: null },
  { id: 'A1004', doctorId: 'D001', doctorName: 'Dr. Sarah Mitchell', specialization: 'Cardiologist',    patientName: 'Maria Garcia',     patientAge: '58', patientPhone: '+1 555-456-7890', date: D1, slot: '10:00 AM', reason: 'Test Results Review',     status: 'pending',    fee: 150, notes: 'Review of last month\'s stress-test results.', createdAt: new Date().toISOString(), updatedAt: null },
  { id: 'A1005', doctorId: 'D004', doctorName: 'Dr. Michael Patel',  specialization: 'Neurologist',     patientName: 'David Lee',        patientAge: '52', patientPhone: '+1 555-567-8901', date: D2, slot: '11:00 AM', reason: 'Follow-up Visit',        status: 'approved',   fee: 180, notes: 'Migraine management follow-up.',          createdAt: new Date().toISOString(), updatedAt: null },
  { id: 'A1006', doctorId: 'D005', doctorName: 'Dr. Lisa Thompson',  specialization: 'Orthopedist',     patientName: 'Jennifer Wilson',  patientAge: '41', patientPhone: '+1 555-678-9012', date: D2, slot: '02:00 PM', reason: 'New Symptoms',            status: 'pending',    fee: 160, notes: 'Knee pain after running.',               createdAt: new Date().toISOString(), updatedAt: null },
  { id: 'A1007', doctorId: 'D007', doctorName: 'Dr. Priya Sharma',   specialization: 'Gynecologist',    patientName: 'Sarah Brown',      patientAge: '29', patientPhone: '+1 555-789-0123', date: D3, slot: '09:00 AM', reason: 'General Checkup',         status: 'approved',   fee: 140, notes: 'Annual wellness exam.',                  createdAt: new Date().toISOString(), updatedAt: null },
  { id: 'A1008', doctorId: 'D008', doctorName: 'Dr. Robert Williams',specialization: 'Psychiatrist',    patientName: 'Michael Brown',    patientAge: '38', patientPhone: '+1 555-890-1234', date: D3, slot: '03:00 PM', reason: 'Follow-up Visit',        status: 'cancelled',  fee: 200, notes: '',                                       createdAt: new Date().toISOString(), updatedAt: null },
  { id: 'A1009', doctorId: 'D006', doctorName: 'Dr. David Kim',       specialization: 'General Physician', patientName: 'Emma Davis',    patientAge: '27', patientPhone: '+1 555-901-2345', date: D4, slot: '08:00 AM', reason: 'Prescription Renewal',    status: 'pending',    fee: 80,  notes: '',                                       createdAt: new Date().toISOString(), updatedAt: null },
  { id: 'A1010', doctorId: 'D002', doctorName: 'Dr. James Chen',      specialization: 'Dermatologist',   patientName: 'Tom Martinez',     patientAge: '44', patientPhone: '+1 555-012-3456', date: D4, slot: '11:00 AM', reason: 'General Checkup',         status: 'approved',   fee: 120, notes: 'Annual skin cancer screening.',          createdAt: new Date().toISOString(), updatedAt: null },
  { id: 'A1011', doctorId: 'D003', doctorName: 'Dr. Emily Rodriguez', specialization: 'Pediatrician',    patientName: 'Lisa Taylor (Parent: Amy Taylor)', patientAge: '5', patientPhone: '+1 555-111-2222', date: D5, slot: '10:00 AM', reason: 'General Checkup', status: 'pending', fee: 100, notes: 'Vaccination schedule update.', createdAt: new Date().toISOString(), updatedAt: null },
  { id: 'A1012', doctorId: 'D001', doctorName: 'Dr. Sarah Mitchell', specialization: 'Cardiologist',    patientName: 'George Anderson',  patientAge: '63', patientPhone: '+1 555-333-4444', date: D6, slot: '04:00 PM', reason: 'Emergency Consultation',  status: 'approved',   fee: 150, notes: 'Recurring chest pain episodes.',         createdAt: new Date().toISOString(), updatedAt: null },
];

let nextId = 1013;

/* ─────────────────────────────────────────────
   Utility
───────────────────────────────────────────── */
const sendErr = (res, code, msg) => res.status(code).json({ error: msg });

/* ─────────────────────────────────────────────
   API: Doctors
───────────────────────────────────────────── */
app.get('/api/doctors', (req, res) => {
  const { specialization } = req.query;
  let result = doctors;
  if (specialization && specialization !== 'all') {
    result = doctors.filter(d =>
      d.specialization.toLowerCase() === specialization.toLowerCase()
    );
  }
  res.json(result);
});

app.get('/api/doctors/:id', (req, res) => {
  const doctor = doctors.find(d => d.id === req.params.id);
  if (!doctor) return sendErr(res, 404, 'Doctor not found');
  res.json(doctor);
});

/* ─────────────────────────────────────────────
   API: Appointments
───────────────────────────────────────────── */
app.get('/api/appointments', (req, res) => {
  const { doctorId, patientName, status } = req.query;
  let result = [...appointments];
  if (doctorId)     result = result.filter(a => a.doctorId === doctorId);
  if (patientName)  result = result.filter(a =>
    a.patientName.toLowerCase().includes(patientName.toLowerCase())
  );
  if (status && status !== 'all') result = result.filter(a => a.status === status);
  result.sort((a, b) => {
    if (a.date !== b.date) return a.date > b.date ? 1 : -1;
    return a.slot.localeCompare(b.slot);
  });
  res.json(result);
});

app.post('/api/appointments', (req, res) => {
  const { doctorId, patientName, patientAge, patientPhone, date, slot, reason, notes } = req.body;

  if (!doctorId || !patientName || !date || !slot) {
    return sendErr(res, 400, 'Required: doctorId, patientName, date, slot');
  }

  const doctor = doctors.find(d => d.id === doctorId);
  if (!doctor) return sendErr(res, 404, 'Doctor not found');

  const conflict = appointments.find(
    a => a.doctorId === doctorId && a.date === date && a.slot === slot && a.status !== 'cancelled'
  );
  if (conflict) return sendErr(res, 409, 'This slot is already booked. Please choose another.');

  const appt = {
    id: `A${nextId++}`,
    doctorId,
    doctorName:     doctor.name,
    specialization: doctor.specialization,
    patientName:    patientName.trim(),
    patientAge:     patientAge  || 'N/A',
    patientPhone:   patientPhone || 'N/A',
    date,
    slot,
    reason:     reason || 'General Checkup',
    notes:      notes  || '',
    status:     'pending',
    fee:        doctor.fee,
    createdAt:  new Date().toISOString(),
    updatedAt:  null,
  };

  appointments.push(appt);
  res.status(201).json(appt);
});

app.put('/api/appointments/:id', (req, res) => {
  const idx = appointments.findIndex(a => a.id === req.params.id);
  if (idx === -1) return sendErr(res, 404, 'Appointment not found');

  const validStatuses = ['pending', 'approved', 'cancelled', 'completed'];
  if (req.body.status && !validStatuses.includes(req.body.status)) {
    return sendErr(res, 400, `Status must be one of: ${validStatuses.join(', ')}`);
  }

  appointments[idx] = { ...appointments[idx], ...req.body, updatedAt: new Date().toISOString() };
  res.json(appointments[idx]);
});

app.delete('/api/appointments/:id', (req, res) => {
  const idx = appointments.findIndex(a => a.id === req.params.id);
  if (idx === -1) return sendErr(res, 404, 'Appointment not found');
  const [removed] = appointments.splice(idx, 1);
  res.json({ message: 'Appointment deleted', appointment: removed });
});

/* ─────────────────────────────────────────────
   Catch-all SPA route
───────────────────────────────────────────── */
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

/* ─────────────────────────────────────────────
   Start
───────────────────────────────────────────── */
app.listen(PORT, () => {
  console.log('');
  console.log('  ╔══════════════════════════════════════╗');
  console.log('  ║   🏥  MediCare+ Booking System       ║');
  console.log(`  ║   ✅  http://localhost:${PORT}           ║`);
  console.log(`  ║   👨‍⚕️  Doctors: ${doctors.length}  |  📅  Appointments: ${appointments.length} ║`);
  console.log('  ╚══════════════════════════════════════╝');
  console.log('');
});
