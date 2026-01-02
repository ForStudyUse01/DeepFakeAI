import json
import os
import uuid
from datetime import datetime
import pytz

from config import Config

class DB:
    def __init__(self, path):
        self.path = path
        if not os.path.exists(path):
            with open(path, 'w', encoding='utf-8') as f:
                json.dump({
                    "users": [],
                    "schedules": [],
                    "appointments": [],
                    "bills": [],
                    "rewards": []
                }, f, indent=2)

    # ---------- Core helpers ----------
    def _load(self):
        with open(self.path, 'r', encoding='utf-8') as f:
            return json.load(f)

    def _save(self, data):
        with open(self.path, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2)

    # ---------- Users ----------
    def get_user_by_email(self, email):
        db = self._load()
        return next((u for u in db['users'] if u['email'].lower()==email.lower()), None)

    def get_user_by_id(self, uid):
        db = self._load()
        return next((u for u in db['users'] if u['id']==uid), None)

    def create_user(self, role, name, email, pw_hash, assigned_to=None):
        db = self._load()
        new_u = {
            "id": str(uuid.uuid4()),
            "role": role,  # patient | doctor | staff | admin
            "name": name,
            "email": email,
            "password": pw_hash,
        }
        if role == 'staff':
            new_u['assigned_to'] = assigned_to
        db['users'].append(new_u)
        self._save(db)
        return new_u

    def get_doctors_with_schedules(self):
        db = self._load()
        docs = [u for u in db['users'] if u['role']=='doctor']
        for d in docs:
            d['schedule'] = [s for s in db['schedules'] if s['doctor_id']==d['id']]
        return docs

    # ---------- Schedules ----------
    def add_schedule(self, doctor_id, day, start, end):
        db = self._load()
        db['schedules'].append({
            "id": str(uuid.uuid4()),
            "doctor_id": doctor_id,
            "day": day,            # Mon..Sun
            "start": start,        # "10:00"
            "end": end             # "14:00"
        })
        self._save(db)

    # ---------- Appointments ----------
    def create_appointment(self, patient_id, doctor_id, start_ts, duration_min, symptoms):
        db = self._load()
        new_a = {
            "id": str(uuid.uuid4()),
            "patient_id": patient_id,
            "doctor_id": doctor_id,
            "start_ts": start_ts,
            "duration_min": duration_min,
            "symptoms": symptoms,
            "status": "booked",   # booked -> arrived -> in_checkup -> checked -> billed
            "prescription": None
        }
        db['appointments'].append(new_a)
        self._save(db)
        return new_a

    def get_appointments_by_patient(self, patient_id):
        db = self._load()
        return [a for a in db['appointments'] if a['patient_id']==patient_id]

    def get_appointments_by_doctor(self, doctor_id):
        db = self._load()
        return [a for a in db['appointments'] if a['doctor_id']==doctor_id]

    def get_appointment_by_id(self, appt_id):
        db = self._load()
        return next((a for a in db['appointments'] if a['id']==appt_id), None)

    def list_appointments(self):
        return self._load()['appointments']

    def update_appointment_status(self, appt_id, status):
        db = self._load()
        for a in db['appointments']:
            if a['id']==appt_id:
                a['status'] = status
        self._save(db)

    def attach_prescription(self, appt_id, text):
        db = self._load()
        for a in db['appointments']:
            if a['id']==appt_id:
                a['prescription'] = text
        self._save(db)

    # ---------- Billing & Rewards ----------
    def attach_bill(self, appt_id, amount):
        db = self._load()
        appt = next((a for a in db['appointments'] if a['id']==appt_id), None)
        if not appt:
            raise ValueError('Appointment not found')
        bill = {
            "id": str(uuid.uuid4()),
            "appt_id": appt_id,
            "patient_id": appt['patient_id'],
            "doctor_id": appt['doctor_id'],
            "amount": amount,
            "currency": "INR",
            "ts": datetime.now(pytz.timezone(Config.TIMEZONE)).isoformat()
        }
        db['bills'].append(bill)
        self._save(db)
        return bill

    def list_bills(self):
        return self._load()['bills']

    def add_rewards(self, user_id, points):
        db = self._load()
        existing = next((r for r in db['rewards'] if r['user_id']==user_id), None)
        if existing:
            existing['points'] += points
        else:
            db['rewards'].append({"user_id": user_id, "points": points})
        self._save(db)

    def get_rewards_by_user(self, user_id):
        db = self._load()
        r = next((r for r in db['rewards'] if r['user_id']==user_id), {"user_id": user_id, "points": 0})
        return r

    def get_queue_for_doctor(self, doctor_id):
        db = self._load()
        # live status + approx wait = count of not-yet-checked * avg duration
        q = [a for a in db['appointments'] if a['doctor_id']==doctor_id and a['status'] in ["booked","arrived","in_checkup"]]
        avg = 12
        eta_min = len([a for a in q if a['status']!="in_checkup"]) * avg
        return {"doctor_id": doctor_id, "items": q, "approx_wait_min": eta_min}

    # ---------- Seed ----------
    @staticmethod
    def seed_if_empty(path, bcrypt):
        if not os.path.exists(path) or os.path.getsize(path)==0:
            DB(path)  # create structure
        with open(path, 'r', encoding='utf-8') as f:
            data = json.load(f)
        if len(data['users'])>0:
            return

        def mk(p):
            return bcrypt.generate_password_hash(p).decode('utf-8')

        # Patients (added more as requested)
        patients = [
            {"name":"Rahul Sharma","email":"rahul@example.com","password":mk("12345")},
            {"name":"Ananya Gupta","email":"ananya@example.com","password":mk("12345")},
            {"name":"Vikram Singh","email":"vikram@example.com","password":mk("12345")},
            {"name":"Sneha Kapoor","email":"sneha@example.com","password":mk("12345")},
            {"name":"Aarav Patel","email":"aarav@example.com","password":mk("12345")},
            {"name":"Ishita Verma","email":"ishita@example.com","password":mk("12345")}
        ]

        # Doctors
        doctors = [
            {"name":"Dr. Mehta","email":"mehta@example.com","password":mk("12345"),"specialization":"Cardiologist"},
            {"name":"Dr. Iyer","email":"iyer@example.com","password":mk("12345"),"specialization":"Dermatologist"}
        ]

        # Admin (for manually adding doctors later if needed)
        admin = {"name":"Clinic Admin","email":"admin@bookmydoc.local","password":mk("admin123"),"role":"admin"}

        # Build users with roles
        users = []
        import uuid
        # add patients
        for p in patients:
            users.append({"id":str(uuid.uuid4()),"role":"patient",**p})
        # add doctors
        doc_ids = []
        for d in doctors:
            uid = str(uuid.uuid4())
            users.append({"id":uid,"role":"doctor",**d})
            doc_ids.append({"id":uid, "name":d['name']})
        # staff assigned to doctors
        staff = [
            {"name":"Suresh Kumar","email":"suresh@example.com","password":mk("12345"),"role":"staff","assigned_to":doc_ids[0]['id']},
            {"name":"Pooja Nair","email":"pooja@example.com","password":mk("12345"),"role":"staff","assigned_to":doc_ids[1]['id']}
        ]
        for s in staff:
            users.append({"id":str(uuid.uuid4()), **s})
        users.append({"id":str(uuid.uuid4()), **admin})

        data['users'] = users

        # Schedules
        schedules = []
        def add_block(doc_name, days, start, end):
            did = next(i['id'] for i in doc_ids if i['name']==doc_name)
            for day in days:
                schedules.append({
                    "id": str(uuid.uuid4()),
                    "doctor_id": did,
                    "day": day,
                    "start": start,
                    "end": end
                })
        add_block("Dr. Mehta", ["Mon","Tue","Wed","Thu","Fri"], "10:00", "14:00")
        add_block("Dr. Iyer", ["Tue","Wed","Thu","Fri","Sat"], "16:00", "20:00")

        data['schedules'] = schedules
        data['appointments'] = []
        data['bills'] = []
        data['rewards'] = []

        with open(path, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2) 