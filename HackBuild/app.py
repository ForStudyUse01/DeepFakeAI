from flask import Flask, render_template, request, redirect, url_for, flash, jsonify, session, send_file
from flask_login import LoginManager, login_user, login_required, logout_user, current_user, UserMixin
from flask_bcrypt import Bcrypt
from datetime import datetime, timedelta
from dateutil import tz
import pytz
import os
import io
import json

from config import Config
from storage.json_db import DB
from ml.recommender import recommend_specialists
from viz.reports import generate_reports_pngs

app = Flask(__name__)
app.config.from_object(Config)

bcrypt = Bcrypt(app)
login_manager = LoginManager(app)
login_manager.login_view = 'login'

# ---------- Simple User model wrapper for flask-login ----------
class User(UserMixin):
    def __init__(self, uid, role, email, name):
        self.id = uid
        self.role = role
        self.email = email
        self.name = name

@login_manager.user_loader
def load_user(user_id):
    db = DB(app.config['DB_PATH'])
    u = db.get_user_by_id(user_id)
    if not u:
        return None
    return User(u['id'], u['role'], u['email'], u['name'])

# ---------- Utilities ----------
IST = pytz.timezone(app.config['TIMEZONE'])

def now_ist():
    return datetime.now(IST)

# ---------- Seed on first run ----------
with app.app_context():
    DB.seed_if_empty(app.config['DB_PATH'], bcrypt)

# ---------- Routes ----------
@app.route('/')
def landing():
    return render_template('landing.html')

@app.route('/about')
def about():
    return render_template('about.html')

@app.route('/nearby')
def nearby():
    return render_template('nearby.html')

@app.route('/register', methods=['GET', 'POST'])
def register():
    if request.method == 'POST':
        data = request.form
        role = data.get('role')
        name = data.get('name')
        email = data.get('email')
        password = data.get('password')
        if not all([role, name, email, password]):
            flash('All fields are required.', 'error')
            return redirect(url_for('register'))
        db = DB(app.config['DB_PATH'])
        if db.get_user_by_email(email):
            flash('Email already registered.', 'error')
            return redirect(url_for('register'))
        pw_hash = bcrypt.generate_password_hash(password).decode('utf-8')
        user = db.create_user(role, name, email, pw_hash)
        flash('Registration successful. Please login.', 'success')
        return redirect(url_for('login'))
    return render_template('register.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        email = request.form.get('email')
        password = request.form.get('password')
        db = DB(app.config['DB_PATH'])
        u = db.get_user_by_email(email)
        if not u:
            flash('Invalid credentials.', 'error')
            return redirect(url_for('login'))
        if not bcrypt.check_password_hash(u['password'], password):
            flash('Invalid credentials.', 'error')
            return redirect(url_for('login'))
        user = User(u['id'], u['role'], u['email'], u['name'])
        login_user(user)
        flash('Logged in successfully.', 'success')
        return redirect(url_for('dashboard'))
    return render_template('login.html')

@app.route('/logout')
@login_required
def logout():
    logout_user()
    flash('Logged out.', 'success')
    return redirect(url_for('landing'))

@app.route('/dashboard')
@login_required
def dashboard():
    db = DB(app.config['DB_PATH'])
    if current_user.role == 'patient':
        appts = db.get_appointments_by_patient(current_user.id)
        rewards = db.get_rewards_by_user(current_user.id)
        return render_template('dash_patient.html', appts=appts, rewards=rewards)
    elif current_user.role == 'doctor':
        appts = db.get_appointments_by_doctor(current_user.id)
        return render_template('dash_doctor.html', appts=appts)
    elif current_user.role == 'staff':
        # staff assigned doctor id
        staff = db.get_user_by_id(current_user.id)
        assigned_doc = staff.get('assigned_to')
        appts = db.get_appointments_by_doctor(assigned_doc)
        return render_template('dash_staff.html', appts=appts, doctor=db.get_user_by_id(assigned_doc))
    else:
        return render_template('landing.html')

# ---------- Schedules & Appointments ----------
@app.route('/schedules')
@login_required
def schedules():
    db = DB(app.config['DB_PATH'])
    doctors = db.get_doctors_with_schedules()
    return render_template('schedules.html', doctors=doctors)

@app.route('/appointments/book', methods=['POST'])
@login_required
def book_appointment():
    db = DB(app.config['DB_PATH'])
    doctor_id = request.form.get('doctor_id')
    date = request.form.get('date')  # YYYY-MM-DD
    time = request.form.get('time')  # HH:MM
    symptoms = request.form.get('symptoms', '')

    try:
        dt_local = IST.localize(datetime.strptime(f"{date} {time}", "%Y-%m-%d %H:%M"))
    except Exception:
        flash('Invalid date/time.', 'error')
        return redirect(url_for('schedules'))

    # Auto allocation: default 10 mins; 20 mins if keywords indicate serious
    dur = 10
    serious_keywords = ['chest pain', 'severe', 'breath', 'faint', 'bleeding', 'high fever']
    for kw in serious_keywords:
        if kw in symptoms.lower():
            dur = 20
            break

    appt = db.create_appointment(patient_id=current_user.id, doctor_id=doctor_id, 
                                 start_ts=dt_local.isoformat(), duration_min=dur, symptoms=symptoms)
    flash('Appointment booked and added to queue.', 'success')
    return redirect(url_for('dashboard'))

@app.route('/queue/<doctor_id>')
@login_required
def queue_status(doctor_id):
    db = DB(app.config['DB_PATH'])
    q = db.get_queue_for_doctor(doctor_id)
    return render_template('queue.html', queue=q)

# ---------- Staff & Doctor Workflow ----------
@app.route('/workflow/arrival/<appt_id>', methods=['POST'])
@login_required
def confirm_arrival(appt_id):
    db = DB(app.config['DB_PATH'])
    db.update_appointment_status(appt_id, 'arrived')
    flash('Arrival confirmed.', 'success')
    return redirect(url_for('dashboard'))

@app.route('/workflow/checkup-start/<appt_id>', methods=['POST'])
@login_required
def start_checkup(appt_id):
    db = DB(app.config['DB_PATH'])
    db.update_appointment_status(appt_id, 'in_checkup')
    flash('Checkup started.', 'success')
    return redirect(url_for('dashboard'))

@app.route('/workflow/checkup-done/<appt_id>', methods=['POST'])
@login_required
def finish_checkup(appt_id):
    db = DB(app.config['DB_PATH'])
    db.update_appointment_status(appt_id, 'checked')
    flash('Checkup completed.', 'success')
    return redirect(url_for('dashboard'))

@app.route('/workflow/prescription/<appt_id>', methods=['POST'])
@login_required
def upload_prescription(appt_id):
    db = DB(app.config['DB_PATH'])
    text = request.form.get('prescription_text')
    db.attach_prescription(appt_id, text)
    flash('Prescription uploaded.', 'success')
    return redirect(url_for('dashboard'))

@app.route('/workflow/billing/<appt_id>', methods=['POST'])
@login_required
def add_bill(appt_id):
    db = DB(app.config['DB_PATH'])
    amount = float(request.form.get('amount', 0))
    bill = db.attach_bill(appt_id, amount)
    # Rewards: points = bill amount (INR to points 1:1)
    db.add_rewards(bill['patient_id'], int(round(amount)))
    flash('Bill saved and reward points added.', 'success')
    return redirect(url_for('dashboard'))

# ---------- ML: Symptom → Specialist suggestion ----------
@app.route('/ml/recommend', methods=['POST'])
@login_required
def ml_recommend():
    symptoms = request.form.get('symptoms', '')
    specs = recommend_specialists(symptoms)
    return jsonify({"recommendations": specs})

# ---------- Reports ----------
@app.route('/reports')
@login_required
def reports():
    db = DB(app.config['DB_PATH'])
    appts = db.list_appointments()
    bills = db.list_bills()
    png_paths = generate_reports_pngs(appts, bills)
    return render_template('reports.html', charts=[url_for('static', filename=f"reports/{os.path.basename(p)}") for p in png_paths])

# ---------- Static helper: serve a sample prescription as file ----------
@app.route('/prescription/download/<appt_id>')
@login_required
def download_rx(appt_id):
    db = DB(app.config['DB_PATH'])
    appt = db.get_appointment_by_id(appt_id)
    if not appt or not appt.get('prescription'):
        flash('No prescription available.', 'error')
        return redirect(url_for('dashboard'))
    content = appt['prescription']
    return send_file(io.BytesIO(content.encode('utf-8')), as_attachment=True, download_name=f"prescription_{appt_id}.txt")

if __name__ == '__main__':
    app.run(debug=True) 