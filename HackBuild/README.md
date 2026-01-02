# 📘 BookMyDoc – AI Powered Doctor Appointment System

BookMyDoc is a **Streamlit-based web app** that helps patients, doctors, and clinic staff manage appointments, queues, schedules, communication, and prescriptions with **reward points** and **AI-based doctor recommendations**.

---

## 🚀 Features

### 🔐 Authentication

* Login/Register for **Patients, Doctors, Staff**
* Role-based access
* Secure session handling

### 🏠 Landing Page

* User registration with validations (error popups)
* About Us page
* Nearby Clinics page (**Google Maps API integration**)

### 📅 Appointments

* Patients view doctor schedules
* Book slots with minimal details
* Auto-allocation of consultation time (10 mins default)
* Queue management with **live waiting time**

### 👨‍⚕️ Doctor Workflow

1. Doctors are **added by admin**
2. Doctor can add **staff members**
3. Staff confirms **patient arrival**
4. Doctor performs checkup
5. Staff confirms checkup done
6. Doctor uploads **prescription**
7. Staff uploads **bill**

### 💎 Rewards System

* Patients earn reward points = bill amount
* Reward points give discounts on next visit
* Uses **₹ INR** and **IST timestamps**

### 🤖 AI/ML Integration

* Patients enter **symptoms**
* ML model (**scikit-learn**) recommends **specialized doctors nearby**

### 📊 Data Visualization

* Charts for analytics (patients visits, revenue, workload) using **Matplotlib**

---

## 📂 Project Structure

```
bookmydoc/
 ├── app.py                # Streamlit main app  
 ├── data/                 # JSON data storage  
 │   └── seed_data.json    # Preloaded demo data  
 ├── ml/                   # Symptom → Doctor ML model  
 ├── static/               # CSS, JS, Images  
 ├── templates/            # (Optional) Extra HTML for embedding  
 ├── requirements.txt      # Python dependencies  
 └── README.md             # Documentation  
```

---

## 🧑‍💻 Tech Stack

* **Frontend** → Streamlit + HTML/CSS/JS
* **Backend** → Python (Streamlit)
* **Database** → JSON files (instead of MySQL)
* **ML/AI** → scikit-learn
* **Visualization** → Matplotlib
* **Maps** → Google Maps API

---

## 🛠️ Installation

```bash
# Clone repo
git clone https://github.com/your-username/bookmydoc.git
cd bookmydoc

# Create venv
python -m venv venv
source venv/bin/activate   # (Linux/Mac)
venv\Scripts\activate      # (Windows)

# Install dependencies
pip install -r requirements.txt
```

---

## ▶️ Run the App

```bash
streamlit run app.py
```

Then open → `http://localhost:8501`

---

## 🌱 Seed Data (Auto-Loaded)

### 👤 Patients

* Rahul Sharma – `rahul@example.com` / `12345`
* Ananya Gupta – `ananya@example.com` / `12345`
* Rohan Verma – `rohan@example.com` / `12345`
* Sneha Kapoor – `sneha@example.com` / `12345`
* Aarav Joshi – `aarav@example.com` / `12345`

### 👨‍⚕️ Doctors

* Dr. Mehta (Cardiologist) – `mehta@example.com` / `12345`
* Dr. Iyer (Dermatologist) – `iyer@example.com` / `12345`

### 👩‍💼 Staff

* Suresh Kumar – `suresh@example.com` / `12345` (Doctor: Mehta)
* Pooja Nair – `pooja@example.com` / `12345` (Doctor: Iyer)

### 📅 Doctor Schedules

* Dr. Mehta → Mon-Fri (10:00 AM – 2:00 PM)
* Dr. Iyer → Tue-Sat (4:00 PM – 8:00 PM)

---

## 📊 Example Dashboards

* **Patients Dashboard** → Book appointments, track queue, view rewards
* **Doctor Dashboard** → Manage schedules, prescriptions
* **Staff Dashboard** → Confirm arrivals, upload bills
* **Admin Dashboard** → Add doctors, view analytics

---

## 📌 Future Improvements

* SMS/Email reminders
* Online payment integration
* Multi-language support
* More advanced ML symptom checker

---

⚡ Built with ❤️ using **Streamlit, Python, and AI** 