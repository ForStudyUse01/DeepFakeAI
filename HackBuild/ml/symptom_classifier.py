import pickle
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline
import json
import os

class SymptomClassifier:
    def __init__(self):
        self.model = None
        self.vectorizer = None
        self.specializations = []
        self.symptoms_data = None
        
    def load_symptoms_data(self, data_path="data/seed_data.json"):
        """Load symptoms and specializations data"""
        try:
            with open(data_path, 'r') as f:
                data = json.load(f)
            self.symptoms_data = data['symptoms_data']
            self.specializations = list(self.symptoms_data['specializations'].keys())
            return True
        except Exception as e:
            print(f"Error loading symptoms data: {e}")
            return False
    
    def prepare_training_data(self):
        """Prepare training data for the model"""
        if not self.symptoms_data:
            return None, None
            
        X = []  # symptoms
        y = []  # specializations
        
        for specialization, symptoms in self.symptoms_data['specializations'].items():
            for symptom in symptoms:
                X.append(symptom)
                y.append(specialization)
        
        return X, y
    
    def train_model(self):
        """Train the symptom classification model"""
        X, y = self.prepare_training_data()
        
        if not X or not y:
            print("No training data available")
            return False
        
        # Create pipeline with TF-IDF vectorizer and Naive Bayes classifier
        self.model = Pipeline([
            ('tfidf', TfidfVectorizer(ngram_range=(1, 2), max_features=100)),
            ('clf', MultinomialNB())
        ])
        
        # Train the model
        self.model.fit(X, y)
        return True
    
    def predict_specialization(self, symptoms_text):
        """Predict doctor specialization based on symptoms"""
        if not self.model:
            print("Model not trained. Please train the model first.")
            return None
        
        try:
            # Clean and preprocess symptoms text
            symptoms_clean = symptoms_text.lower().strip()
            
            # Make prediction
            prediction = self.model.predict([symptoms_clean])[0]
            confidence = np.max(self.model.predict_proba([symptoms_clean]))
            
            return {
                'specialization': prediction,
                'confidence': confidence,
                'symptoms': symptoms_clean
            }
        except Exception as e:
            print(f"Error in prediction: {e}")
            return None
    
    def get_recommended_doctors(self, symptoms_text, doctors_data):
        """Get recommended doctors based on symptoms"""
        prediction = self.predict_specialization(symptoms_text)
        
        if not prediction:
            return []
        
        recommended_doctors = []
        
        for doctor in doctors_data:
            if doctor['specialization'] == prediction['specialization']:
                doctor_info = {
                    'id': doctor['id'],
                    'name': doctor['name'],
                    'specialization': doctor['specialization'],
                    'experience': doctor['experience'],
                    'qualification': doctor['qualification'],
                    'consultation_fee': doctor['consultation_fee'],
                    'confidence_score': prediction['confidence']
                }
                recommended_doctors.append(doctor_info)
        
        # Sort by confidence score and experience
        recommended_doctors.sort(key=lambda x: (x['confidence_score'], x['experience']), reverse=True)
        
        return recommended_doctors
    
    def save_model(self, model_path="ml/symptom_model.pkl"):
        """Save the trained model"""
        if not self.model:
            print("No model to save")
            return False
        
        try:
            os.makedirs(os.path.dirname(model_path), exist_ok=True)
            with open(model_path, 'wb') as f:
                pickle.dump(self.model, f)
            print(f"Model saved to {model_path}")
            return True
        except Exception as e:
            print(f"Error saving model: {e}")
            return False
    
    def load_model(self, model_path="ml/symptom_model.pkl"):
        """Load a pre-trained model"""
        try:
            with open(model_path, 'rb') as f:
                self.model = pickle.load(f)
            print(f"Model loaded from {model_path}")
            return True
        except Exception as e:
            print(f"Error loading model: {e}")
            return False

# Initialize and train the model when module is imported
def initialize_model():
    """Initialize and train the symptom classifier model"""
    classifier = SymptomClassifier()
    
    if classifier.load_symptoms_data():
        if classifier.train_model():
            classifier.save_model()
            print("Symptom classifier model trained and saved successfully!")
            return classifier
        else:
            print("Failed to train the model")
            return None
    else:
        print("Failed to load symptoms data")
        return None

if __name__ == "__main__":
    # Train the model when run directly
    classifier = initialize_model() 