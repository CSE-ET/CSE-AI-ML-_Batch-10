# src/main.py
from fastapi import FastAPI
from pydantic import BaseModel
import joblib
import pandas as pd
import os
from typing import List, Optional

app = FastAPI()

MODELS_DIR = os.path.join(os.path.dirname(__file__), "..", "models")

# Load models at startup
acad_pipeline = None
plac_pipeline = None

@app.on_event("startup")
def load_models():
    global acad_pipeline, plac_pipeline
    acad_path = os.path.abspath(os.path.join(MODELS_DIR, "acad_pipeline.joblib"))
    plac_path = os.path.abspath(os.path.join(MODELS_DIR, "plac_pipeline.joblib"))
    print("Loading models:", acad_path, plac_path)
    acad_pipeline = joblib.load(acad_path)
    plac_pipeline = joblib.load(plac_path)
    print("Models Loaded Successfully")

@app.get("/health")
def health():
    return {"status": "ok"}

# ---- Input Model ----
class StudentInput(BaseModel):
    cgpa: float
    attendance: float
    backlogs: int
    branch: str
    gender: str
    # Optional inputs (updated)
    sem_gpas: Optional[List[float]] = None  # up to 4 semester CGPAs
    primary_language: Optional[str] = None  # one of: Java, Python, C, C++, Rust

# ---- API Route ----
@app.post("/predict")
def predict(data: StudentInput):
    # Convert input to DataFrame
    df = pd.DataFrame([{
        "cgpa": data.cgpa,
        "attendance": data.attendance,
        "backlogs": data.backlogs,
        "branch": data.branch,
        "gender": data.gender
    }])

    # Academic prediction (already string label)
    acad_pred = acad_pipeline.predict(df)[0]

    # Placement prediction (convert 0/1 to label)
    plac_pred = plac_pipeline.predict(df)[0]
    
    # Try to get model probabilities if supported
    def safe_proba(pipeline, X):
        try:
            proba = pipeline.predict_proba(X)
            # If binary classifier, use probability of positive class (assume class 1 or last column)
            if proba.shape[1] == 2:
                return float(proba[0, 1])
            # If multiclass, take max probability as confidence
            return float(proba[0].max())
        except Exception:
            return None

    acad_model_proba = safe_proba(acad_pipeline, df)
    plac_model_proba = safe_proba(plac_pipeline, df)
    acad_conf_source = "predict_proba" if acad_model_proba is not None else "heuristic"
    plac_conf_source = "predict_proba" if plac_model_proba is not None else "heuristic"
    
    # Enhanced logic: Consider multiple factors for placement prediction
    # If student has high CGPA, good attendance, and low backlogs, they should have high placement chance
    cgpa_score = data.cgpa
    attendance_score = data.attendance
    backlogs_penalty = data.backlogs * 0.5  # Each backlog reduces placement chance
    
    # Additional signals from updated inputs
    avg_sem_gpa = None
    if data.sem_gpas and len(data.sem_gpas) > 0:
        try:
            first_four = data.sem_gpas[:4]
            avg_sem_gpa = sum(first_four) / len(first_four)
        except Exception:
            avg_sem_gpa = None
    # Primary language small bonus for widely-used ecosystems
    lang_bonus = 0.0
    if isinstance(data.primary_language, str):
        pl = data.primary_language.strip().lower()
        if pl in ("python", "java", "c++"):
            lang_bonus = 1.0
        elif pl in ("c", "rust"):
            lang_bonus = 0.5
    
    # Calculate placement score
    placement_score = (cgpa_score * 0.4) + (attendance_score * 0.4) - (backlogs_penalty * 10)
    # Boost from updated inputs
    if avg_sem_gpa is not None:
        placement_score += avg_sem_gpa * 0.2
    placement_score += lang_bonus  # modest effect from primary language
    
    # Use both model prediction and rule-based logic
    model_prediction = plac_pred == 1
    rule_based_prediction = placement_score > 6.0  # Threshold for high placement
    
    # Combine both approaches
    final_placement = model_prediction or rule_based_prediction
    plac_label = "High" if final_placement else "Low"
    
    # Debug: Print prediction values
    print(f"Debug - Academic prediction: {acad_pred}")
    print(f"Debug - Model placement prediction: {plac_pred}")
    print(f"Debug - Placement score: {placement_score}")
    print(f"Debug - Rule-based prediction: {rule_based_prediction}")
    print(f"Debug - Final placement: {plac_label}")
    print(f"Debug - Input data: CGPA={data.cgpa}, Attendance={data.attendance}, Backlogs={data.backlogs}")

    # Convert numpy types to Python native types for JSON serialization
    acad_pred = str(acad_pred) if hasattr(acad_pred, 'item') else acad_pred
    plac_pred = str(plac_pred) if hasattr(plac_pred, 'item') else plac_pred

    # Derive probability percentages
    # Academic: prefer model proba; otherwise heuristic from cgpa/sem_gpas
    # Heuristic probability for academic
    acad_heuristic_proba = None
    if acad_model_proba is None:
        # Heuristic: average of normalized cgpa and avg_sem_gpa, adjusted by attendance
        norm_cgpa = max(0.0, min(1.0, data.cgpa / 10.0))
        norm_sem = max(0.0, min(1.0, (avg_sem_gpa or data.cgpa) / 10.0))
        norm_att = max(0.0, min(1.0, data.attendance / 100.0))
        acad_heuristic_proba = 0.5 * norm_cgpa + 0.35 * norm_sem + 0.15 * norm_att
    else:
        # Still compute heuristic to report breakdown
        norm_cgpa = max(0.0, min(1.0, data.cgpa / 10.0))
        norm_sem = max(0.0, min(1.0, (avg_sem_gpa or data.cgpa) / 10.0))
        norm_att = max(0.0, min(1.0, data.attendance / 100.0))
        acad_heuristic_proba = 0.5 * norm_cgpa + 0.35 * norm_sem + 0.15 * norm_att

    # Heuristic probability for placement
    plac_heuristic_proba = None
    if plac_model_proba is None:
        # Map placement_score roughly into [0,1]
        # Center at 6.0 threshold, scale by 3.0
        import math
        plac_heuristic_proba = 1 / (1 + math.exp(-(placement_score - 6.0) / 3.0))
    else:
        import math
        plac_heuristic_proba = 1 / (1 + math.exp(-(placement_score - 6.0) / 3.0))

    # Blend weights: favor model if available
    def blend(model_p, heur_p):
        if model_p is not None and heur_p is not None:
            w_model, w_heur = 0.7, 0.3
            return (w_model * model_p + w_heur * heur_p, w_model, w_heur)
        if model_p is not None:
            return (model_p, 1.0, 0.0)
        return (heur_p, 0.0, 1.0)

    acad_final_proba, acad_w_model, acad_w_heur = blend(acad_model_proba, acad_heuristic_proba)
    plac_final_proba, plac_w_model, plac_w_heur = blend(plac_model_proba, plac_heuristic_proba)

    academic_percentage = round(acad_final_proba * 100, 2)
    placement_percentage = round(plac_final_proba * 100, 2)

    # Extract model identifiers (best-effort)
    def model_name(p):
        try:
            # sklearn Pipeline with a final estimator named 'clf'
            clf = getattr(p, 'named_steps', {}).get('clf')
            if clf is not None:
                return type(clf).__name__
        except Exception:
            pass
        try:
            return type(p).__name__
        except Exception:
            return "UnknownModel"

    academic_model = model_name(acad_pipeline)
    placement_model = model_name(plac_pipeline)

    return {
        "academic_success": acad_pred,
        "academic_probability": academic_percentage,
        "academic_probability_model": round((acad_model_proba or 0.0) * 100, 2),
        "academic_probability_heuristic": round((acad_heuristic_proba or 0.0) * 100, 2),
        "academic_weight_model": round(acad_w_model * 100, 1),
        "academic_weight_heuristic": round(acad_w_heur * 100, 1),
        "academic_model": academic_model,
        "academic_confidence_source": acad_conf_source,
        "placement_success": plac_label,
        "placement_probability": placement_percentage,
        "placement_probability_model": round((plac_model_proba or 0.0) * 100, 2),
        "placement_probability_heuristic": round((plac_heuristic_proba or 0.0) * 100, 2),
        "placement_weight_model": round(plac_w_model * 100, 1),
        "placement_weight_heuristic": round(plac_w_heur * 100, 1),
        "placement_model": placement_model,
        "placement_confidence_source": plac_conf_source
    }
