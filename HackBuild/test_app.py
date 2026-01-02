#!/usr/bin/env python3
"""
Test script for BookMyDoc application
"""

import sys
import os

# Add project root to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

# Import modules at top level
try:
    from utils.database import DatabaseManager
    from ml.symptom_classifier import SymptomClassifier
    IMPORTS_SUCCESS = True
except Exception as e:
    print(f"❌ Import failed: {e}")
    IMPORTS_SUCCESS = False

def test_imports():
    """Test if all modules can be imported"""
    print("Testing imports...")
    
    if IMPORTS_SUCCESS:
        print("✅ All modules imported successfully")
        return True
    else:
        print("❌ Module imports failed")
        return False

def test_database():
    """Test database functionality"""
    print("\nTesting database...")
    
    if not IMPORTS_SUCCESS:
        print("❌ Skipping database test due to import failure")
        return False
    
    try:
        db = DatabaseManager()
        print("✅ Database initialized successfully")
        
        # Test data loading
        if db.data:
            print(f"✅ Data loaded: {len(db.data.get('users', {}).get('patients', []))} patients")
            print(f"✅ Data loaded: {len(db.data.get('users', {}).get('doctors', []))} doctors")
        else:
            print("❌ No data loaded")
            return False
        
        # Test user authentication
        test_user = db.authenticate_user("rahul@example.com", "12345")
        if test_user:
            print("✅ User authentication working")
        else:
            print("❌ User authentication failed")
            return False
        
        return True
        
    except Exception as e:
        print(f"❌ Database test failed: {e}")
        return False

def test_ml_model():
    """Test ML model functionality"""
    print("\nTesting ML model...")
    
    if not IMPORTS_SUCCESS:
        print("❌ Skipping ML model test due to import failure")
        return False
    
    try:
        classifier = SymptomClassifier()
        print("✅ ML model initialized successfully")
        
        # Test symptoms data loading
        if classifier.load_symptoms_data():
            print("✅ Symptoms data loaded successfully")
        else:
            print("❌ Symptoms data loading failed")
            return False
        
        # Test model training
        if classifier.train_model():
            print("✅ Model trained successfully")
        else:
            print("❌ Model training failed")
            return False
        
        # Test prediction
        test_symptoms = "chest pain and shortness of breath"
        prediction = classifier.predict_specialization(test_symptoms)
        if prediction:
            print(f"✅ Prediction working: {prediction['specialization']} (confidence: {prediction['confidence']:.1%})")
        else:
            print("❌ Prediction failed")
            return False
        
        return True
        
    except Exception as e:
        print(f"❌ ML model test failed: {e}")
        return False

def test_app_structure():
    """Test application structure"""
    print("\nTesting application structure...")
    
    required_files = [
        "app.py",
        "requirements.txt",
        "README.md",
        "data/seed_data.json",
        "utils/database.py",
        "utils/__init__.py",
        "ml/symptom_classifier.py",
        "ml/__init__.py",
        "static/style.css"
    ]
    
    missing_files = []
    for file_path in required_files:
        if not os.path.exists(file_path):
            missing_files.append(file_path)
    
    if missing_files:
        print(f"❌ Missing files: {missing_files}")
        return False
    else:
        print("✅ All required files present")
        return True

def main():
    """Run all tests"""
    print("🏥 BookMyDoc Application Test Suite")
    print("=" * 50)
    
    tests = [
        test_app_structure,
        test_imports,
        test_database,
        test_ml_model
    ]
    
    passed = 0
    total = len(tests)
    
    for test in tests:
        try:
            if test():
                passed += 1
            else:
                print(f"❌ {test.__name__} failed")
        except Exception as e:
            print(f"❌ {test.__name__} crashed: {e}")
    
    print("\n" + "=" * 50)
    print(f"Test Results: {passed}/{total} tests passed")
    
    if passed == total:
        print("🎉 All tests passed! Application is ready to run.")
        print("\nTo run the application:")
        print("streamlit run app.py")
    else:
        print("⚠️  Some tests failed. Please check the errors above.")
    
    return passed == total

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1) 