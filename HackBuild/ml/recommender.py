import os
import pickle
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression

# A tiny built-in model trained on simple symptom→specialization samples.
# For a real app, train from a dataset and persist model artifacts.

_samples = [
    ("chest pain breath fatigue", "Cardiologist"),
    ("skin rash itching acne", "Dermatologist"),
    ("shortness of breath heartbeat irregular", "Cardiologist"),
    ("eczema dryness redness", "Dermatologist"),
    ("heart pain pressure arm pain", "Cardiologist"),
    ("hives allergy skin bumps", "Dermatologist"),
]

_texts = [t for t, _ in _samples]
_labels = [y for _, y in _samples]

_vec = TfidfVectorizer()
X = _vec.fit_transform(_texts)
_clf = LogisticRegression(max_iter=300)
_clf.fit(X, _labels)


def recommend_specialists(symptom_text: str):
    if not symptom_text.strip():
        return []
    Xq = _vec.transform([symptom_text])
    y = _clf.predict_proba(Xq)[0]
    classes = _clf.classes_
    # return top-2 specializations with scores
    pairs = sorted([(classes[i], float(y[i])) for i in range(len(classes))], key=lambda x: x[1], reverse=True)
    return [{"specialization": s, "score": round(p, 3)} for s, p in pairs[:2]] 