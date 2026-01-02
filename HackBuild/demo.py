#!/usr/bin/env python3
"""
Demo script for BookMyDoc application
This script demonstrates the core functionality without running the full Streamlit app
"""

import sys
import os
from datetime import datetime

# Add project root to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from utils.database import DatabaseManager
from ml.symptom_classifier import SymptomClassifier

def demo_database_features():
    """Demonstrate database features"""
    print("🔍 Database Features Demo")
    print("=" * 50)
    
    db = DatabaseManager()
    
    # Show available users
    print(f"\n📊 Available Users:")
    print(f"  - Patients: {len(db.data['users']['patients'])}")
    print(f"  - Doctors: {len(db.data['users']['doctors'])}")
    print(f"  - Staff: {len(db.data['users']['staff'])}")
    
    # Show sample patient
    if db.data['users']['patients']:
        patient = db.data['users']['patients'][0]
        print(f"\n👤 Sample Patient: {patient['name']}")
        print(f"  - Email: {patient['email']}")
        print(f"  - Reward Points: {patient['reward_points']}")
    
    # Show sample doctor
    if db.data['users']['doctors']:
        doctor = db.data['users']['doctors'][0]
        print(f"\n👨‍⚕️ Sample Doctor: {doctor['name']}")
        print(f"  - Specialization: {doctor['specialization']}")
        print(f"  - Experience: {doctor['experience']} years")
        print(f"  - Consultation Fee: ₹{doctor['consultation_fee']}")
    
    # Test authentication
    print(f"\n🔐 Authentication Test:")
    test_user = db.authenticate_user("rahul@example.com", "12345")
    if test_user:
        print(f"  ✅ Login successful for {test_user['name']}")
    else:
        print("  ❌ Login failed")
    
    return db

def demo_ml_features():
    """Demonstrate ML features"""
    print("\n🤖 AI/ML Features Demo")
    print("=" * 50)
    
    classifier = SymptomClassifier()
    
    if classifier.load_symptoms_data():
        print("✅ Symptoms data loaded")
        print(f"  - Available symptoms: {len(classifier.symptoms_data['symptoms'])}")
        print(f"  - Specializations: {list(classifier.symptoms_data['specializations'].keys())}")
        
        if classifier.train_model():
            print("✅ Model trained successfully")
            
            # Test predictions
            test_cases = [
                "chest pain and shortness of breath",
                "skin rash and itching",
                "headache and dizziness"
            ]
            
            print(f"\n🔮 Symptom Analysis:")
            for symptoms in test_cases:
                prediction = classifier.predict_specialization(symptoms)
                if prediction:
                    print(f"  - '{symptoms}' → {prediction['specialization']} (confidence: {prediction['confidence']:.1%})")
                else:
                    print(f"  - '{symptoms}' → No prediction")
        else:
            print("❌ Model training failed")
    else:
        print("❌ Symptoms data loading failed")

def demo_appointment_booking(db):
    """Demonstrate appointment booking"""
    print("\n📅 Appointment Booking Demo")
    print("=" * 50)
    
    # Get available doctors
    doctors = db.data["users"]["doctors"]
    if not doctors:
        print("❌ No doctors available")
        return
    
    doctor = doctors[0]  # Use first doctor
    print(f"👨‍⚕️ Doctor: {doctor['name']} ({doctor['specialization']})")
    
    # Get available slots for today
    today = datetime.now().strftime("%Y-%m-%d")
    available_slots = db.get_available_slots(doctor['id'], today)
    
    if available_slots:
        print(f"✅ Available slots for {today}: {len(available_slots)}")
        print(f"  - First slot: {available_slots[0]['time']} - {available_slots[0]['end_time']}")
        
        # Simulate booking an appointment
        if db.data['users']['patients']:
            patient = db.data['users']['patients'][0]
            
            appointment_data = {
                "patient_id": patient['id'],
                "doctor_id": doctor['id'],
                "date": today,
                "time": available_slots[0]['time'],
                "symptoms": "Demo appointment for testing",
                "status": "booked"
            }
            
            if db.book_appointment(appointment_data):
                print(f"✅ Appointment booked successfully!")
                print(f"  - Patient: {patient['name']}")
                print(f"  - Time: {available_slots[0]['time']}")
                
                # Show queue position
                appointments = db.get_appointments_by_user(patient['id'], 'patients')
                if appointments:
                    latest = appointments[-1]
                    queue_pos = db.get_queue_position(latest['id'])
                    waiting_time = db.calculate_waiting_time(latest['id'])
                    print(f"  - Queue Position: {queue_pos}")
                    print(f"  - Estimated Wait: {waiting_time} minutes")
            else:
                print("❌ Appointment booking failed")
    else:
        print(f"❌ No available slots for {today}")

def demo_rewards_system(db):
    """Demonstrate rewards system"""
    print("\n💎 Rewards System Demo")
    print("=" * 50)
    
    if db.data['users']['patients']:
        patient = db.data['users']['patients'][0]
        print(f"👤 Patient: {patient['name']}")
        print(f"💰 Current Reward Points: {patient['reward_points']}")
        
        # Simulate earning points
        consultation_fee = 1500
        new_points = patient['reward_points'] + consultation_fee
        
        print(f"\n💡 Example: After a ₹{consultation_fee} consultation")
        print(f"  - Points earned: {consultation_fee}")
        print(f"  - New total: {new_points}")
        print(f"  - Discount available: ₹{new_points * 0.1:.0f} (10% of points)")
        
        # Show how points can be used
        print(f"\n🎯 Reward Benefits:")
        print(f"  - 1 point = ₹1 spent on consultations")
        print(f"  - Use points for discounts on future visits")
        print(f"  - Points never expire")

def main():
    """Run the demo"""
    print("🏥 BookMyDoc Application Demo")
    print("=" * 60)
    print("This demo showcases the core features of the BookMyDoc application")
    print("=" * 60)
    
    try:
        # Run all demos
        db = demo_database_features()
        demo_ml_features()
        demo_appointment_booking(db)
        demo_rewards_system(db)
        
        print("\n" + "=" * 60)
        print("🎉 Demo completed successfully!")
        print("\n🚀 To run the full application:")
        print("   streamlit run app.py")
        print("\n📚 For more information, check the README.md file")
        
    except Exception as e:
        print(f"\n❌ Demo failed with error: {e}")
        return False
    
    return True

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1) 