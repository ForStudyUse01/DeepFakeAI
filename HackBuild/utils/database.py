import json
import os
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional

class DatabaseManager:
    def __init__(self, data_file="data/seed_data.json"):
        self.data_file = data_file
        self.data = self.load_data()
    
    def load_data(self) -> Dict[str, Any]:
        """Load data from JSON file"""
        try:
            if os.path.exists(self.data_file):
                with open(self.data_file, 'r', encoding='utf-8') as f:
                    return json.load(f)
            else:
                # Return default structure if file doesn't exist
                return self.get_default_structure()
        except Exception as e:
            print(f"Error loading data: {e}")
            return self.get_default_structure()
    
    def save_data(self) -> bool:
        """Save data to JSON file"""
        try:
            os.makedirs(os.path.dirname(self.data_file), exist_ok=True)
            with open(self.data_file, 'w', encoding='utf-8') as f:
                json.dump(self.data, f, indent=2, ensure_ascii=False)
            return True
        except Exception as e:
            print(f"Error saving data: {e}")
            return False
    
    def get_default_structure(self) -> Dict[str, Any]:
        """Get default data structure"""
        return {
            "users": {
                "patients": [],
                "doctors": [],
                "staff": [],
                "admin": {
                    "id": "A001",
                    "name": "Admin",
                    "email": "admin@bookmydoc.com",
                    "password": "admin123",
                    "role": "Super Admin"
                }
            },
            "schedules": [],
            "appointments": [],
            "prescriptions": [],
            "bills": [],
            "symptoms_data": {
                "symptoms": [],
                "specializations": {}
            }
        }
    
    def get_user_by_email(self, email: str, user_type: str = None) -> Optional[Dict[str, Any]]:
        """Get user by email"""
        if user_type:
            if user_type in self.data["users"]:
                for user in self.data["users"][user_type]:
                    if user["email"] == email:
                        return user
        else:
            # Search in all user types
            for user_type in ["patients", "doctors", "staff"]:
                for user in self.data["users"][user_type]:
                    if user["email"] == email:
                        return user
        return None
    
    def authenticate_user(self, email: str, password: str) -> Optional[Dict[str, Any]]:
        """Authenticate user with email and password"""
        user = self.get_user_by_email(email)
        if user and user["password"] == password:
            return user
        return None
    
    def add_user(self, user_data: Dict[str, Any], user_type: str) -> bool:
        """Add a new user"""
        try:
            if user_type not in self.data["users"]:
                return False
            
            # Generate unique ID
            existing_ids = [user["id"] for user in self.data["users"][user_type]]
            if user_type == "patients":
                prefix = "P"
            elif user_type == "doctors":
                prefix = "D"
            elif user_type == "staff":
                prefix = "S"
            else:
                prefix = "U"
            
            counter = 1
            while f"{prefix}{counter:03d}" in existing_ids:
                counter += 1
            
            user_data["id"] = f"{prefix}{counter:03d}"
            user_data["created_at"] = datetime.now().isoformat()
            
            self.data["users"][user_type].append(user_data)
            return self.save_data()
        except Exception as e:
            print(f"Error adding user: {e}")
            return False
    
    def update_user(self, user_id: str, user_type: str, updates: Dict[str, Any]) -> bool:
        """Update user information"""
        try:
            if user_type not in self.data["users"]:
                return False
            
            for user in self.data["users"][user_type]:
                if user["id"] == user_id:
                    user.update(updates)
                    return self.save_data()
            return False
        except Exception as e:
            print(f"Error updating user: {e}")
            return False
    
    def get_doctor_schedules(self, doctor_id: str) -> List[Dict[str, Any]]:
        """Get schedules for a specific doctor"""
        return [schedule for schedule in self.data["schedules"] if schedule["doctor_id"] == doctor_id]
    
    def get_available_slots(self, doctor_id: str, date: str) -> List[Dict[str, Any]]:
        """Get available appointment slots for a doctor on a specific date"""
        schedules = self.get_doctor_schedules(doctor_id)
        day_name = datetime.strptime(date, "%Y-%m-%d").strftime("%A")
        
        available_slots = []
        for schedule in schedules:
            if schedule["day"] == day_name:
                # Generate time slots
                start_time = datetime.strptime(schedule["start_time"], "%H:%M")
                end_time = datetime.strptime(schedule["end_time"], "%H:%M")
                
                current_time = start_time
                while current_time < end_time:
                    slot_time = current_time.strftime("%H:%M")
                    slot_end = (current_time + timedelta(minutes=10)).strftime("%H:%M")
                    
                    # Check if slot is already booked
                    is_booked = any(
                        appointment["doctor_id"] == doctor_id and
                        appointment["date"] == date and
                        appointment["time"] == slot_time
                        for appointment in self.data["appointments"]
                    )
                    
                    if not is_booked:
                        available_slots.append({
                            "time": slot_time,
                            "end_time": slot_end,
                            "available": True
                        })
                    
                    current_time += timedelta(minutes=10)
        
        return available_slots
    
    def book_appointment(self, appointment_data: Dict[str, Any]) -> bool:
        """Book a new appointment"""
        try:
            # Generate appointment ID
            existing_ids = [apt["id"] for apt in self.data["appointments"]]
            counter = 1
            while f"APT{counter:03d}" in existing_ids:
                counter += 1
            
            appointment_data["id"] = f"APT{counter:03d}"
            appointment_data["status"] = "booked"
            appointment_data["created_at"] = datetime.now().isoformat()
            appointment_data["queue_position"] = len(self.data["appointments"]) + 1
            
            self.data["appointments"].append(appointment_data)
            return self.save_data()
        except Exception as e:
            print(f"Error booking appointment: {e}")
            return False
    
    def get_appointments_by_user(self, user_id: str, user_type: str) -> List[Dict[str, Any]]:
        """Get appointments for a specific user"""
        if user_type == "patients":
            return [apt for apt in self.data["appointments"] if apt["patient_id"] == user_id]
        elif user_type == "doctors":
            return [apt for apt in self.data["appointments"] if apt["doctor_id"] == user_id]
        elif user_type == "staff":
            # Staff can see appointments for their assigned doctor
            staff_user = self.get_user_by_id(user_id, "staff")
            if staff_user and "doctor_id" in staff_user:
                return [apt for apt in self.data["appointments"] if apt["doctor_id"] == staff_user["doctor_id"]]
        return []
    
    def get_user_by_id(self, user_id: str, user_type: str = None) -> Optional[Dict[str, Any]]:
        """Get user by ID"""
        if user_type:
            if user_type in self.data["users"]:
                for user in self.data["users"][user_type]:
                    if user["id"] == user_id:
                        return user
        else:
            # Search in all user types
            for user_type in ["patients", "doctors", "staff"]:
                for user in self.data["users"][user_type]:
                    if user["id"] == user_id:
                        return user
        return None
    
    def update_appointment_status(self, appointment_id: str, status: str, updates: Dict[str, Any] = None) -> bool:
        """Update appointment status"""
        try:
            for appointment in self.data["appointments"]:
                if appointment["id"] == appointment_id:
                    appointment["status"] = status
                    if updates:
                        appointment.update(updates)
                    return self.save_data()
            return False
        except Exception as e:
            print(f"Error updating appointment: {e}")
            return False
    
    def add_prescription(self, prescription_data: Dict[str, Any]) -> bool:
        """Add a new prescription"""
        try:
            # Generate prescription ID
            existing_ids = [pres["id"] for pres in self.data["prescriptions"]]
            counter = 1
            while f"PRES{counter:03d}" in existing_ids:
                counter += 1
            
            prescription_data["id"] = f"PRES{counter:03d}"
            prescription_data["created_at"] = datetime.now().isoformat()
            
            self.data["prescriptions"].append(prescription_data)
            return self.save_data()
        except Exception as e:
            print(f"Error adding prescription: {e}")
            return False
    
    def add_bill(self, bill_data: Dict[str, Any]) -> bool:
        """Add a new bill"""
        try:
            # Generate bill ID
            existing_ids = [bill["id"] for bill in self.data["bills"]]
            counter = 1
            while f"BILL{counter:03d}" in existing_ids:
                counter += 1
            
            bill_data["id"] = f"BILL{counter:03d}"
            bill_data["created_at"] = datetime.now().isoformat()
            
            self.data["bills"].append(bill_data)
            return self.save_data()
        except Exception as e:
            print(f"Error adding bill: {e}")
            return False
    
    def get_queue_position(self, appointment_id: str) -> int:
        """Get queue position for an appointment"""
        for appointment in self.data["appointments"]:
            if appointment["id"] == appointment_id:
                return appointment.get("queue_position", 0)
        return 0
    
    def calculate_waiting_time(self, appointment_id: str) -> int:
        """Calculate estimated waiting time in minutes"""
        queue_position = self.get_queue_position(appointment_id)
        # Assume 10 minutes per patient
        return queue_position * 10
    
    def get_analytics_data(self) -> Dict[str, Any]:
        """Get analytics data for dashboards"""
        try:
            total_patients = len(self.data["users"]["patients"])
            total_doctors = len(self.data["users"]["doctors"])
            total_appointments = len(self.data["appointments"])
            total_revenue = sum(bill.get("amount", 0) for bill in self.data["bills"])
            
            # Monthly appointments
            current_month = datetime.now().month
            monthly_appointments = [
                apt for apt in self.data["appointments"]
                if datetime.fromisoformat(apt["created_at"]).month == current_month
            ]
            
            return {
                "total_patients": total_patients,
                "total_doctors": total_doctors,
                "total_appointments": total_appointments,
                "total_revenue": total_revenue,
                "monthly_appointments": len(monthly_appointments),
                "appointments_by_status": self._count_appointments_by_status(),
                "revenue_by_month": self._get_revenue_by_month()
            }
        except Exception as e:
            print(f"Error getting analytics: {e}")
            return {}
    
    def _count_appointments_by_status(self) -> Dict[str, int]:
        """Count appointments by status"""
        status_counts = {}
        for appointment in self.data["appointments"]:
            status = appointment.get("status", "unknown")
            status_counts[status] = status_counts.get(status, 0) + 1
        return status_counts
    
    def _get_revenue_by_month(self) -> Dict[str, float]:
        """Get revenue by month"""
        revenue_by_month = {}
        for bill in self.data["bills"]:
            month = datetime.fromisoformat(bill["created_at"]).strftime("%Y-%m")
            revenue_by_month[month] = revenue_by_month.get(month, 0) + bill.get("amount", 0)
        return revenue_by_month 