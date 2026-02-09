# train_model.py
import os
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report
import joblib

DATA_PATH = "data/student_data.csv"
MODELS_DIR = "models"
os.makedirs(MODELS_DIR, exist_ok=True)

# 1) Load dataset
df = pd.read_csv(DATA_PATH)
print("Loaded:", df.shape)

# --- NOTE ---
# Adjust these column names to match your CSV.
# You must have a target column for academic category and placement.
# Example expected columns:
# 'cgpa', 'attendance', 'backlogs', 'branch', 'gender', 'academic_target', 'placement_target'
# Optional new columns: 'sem1','sem2','sem3','sem4','primary_language'
# If your column names differ, change them here.
base_num_features = ["cgpa", "attendance", "backlogs"]
base_cat_features = ["branch", "gender"]
optional_sem_cols = [c for c in ["sem1","sem2","sem3","sem4"] if c in df.columns]
has_primary_language = "primary_language" in df.columns

# If semester columns exist, compute average as additional numeric feature
if optional_sem_cols:
    df["sem_avg"] = df[optional_sem_cols].mean(axis=1)
    sem_features = optional_sem_cols + ["sem_avg"]
else:
    sem_features = []

num_features = base_num_features + sem_features
cat_features = base_cat_features + (["primary_language"] if has_primary_language else [])

TARGET_ACAD = "academic_target"
TARGET_PLAC = "placement_target"

# Basic check
missing_targets = [c for c in [TARGET_ACAD, TARGET_PLAC] if c not in df.columns]
if missing_targets:
    raise SystemExit(f"Missing required target columns in CSV: {missing_targets}")

# 2) Preprocessing pipeline
numeric_transformer = Pipeline([
    ("imputer", SimpleImputer(strategy="median")),
    ("scaler", StandardScaler())
])

categorical_transformer = Pipeline([
    ("imputer", SimpleImputer(strategy="most_frequent")),
    ("onehot", OneHotEncoder(handle_unknown="ignore"))
])

preprocessor = ColumnTransformer([
    ("num", numeric_transformer, num_features),
    ("cat", categorical_transformer, cat_features)
])

# 3) Prepare data for academic and placement models
X = df[num_features + cat_features]
y_acad = df[TARGET_ACAD]
y_plac = df[TARGET_PLAC]

# If placement target is string, convert to binary
if y_plac.dtype == object or str(y_plac.dtype).startswith("category"):
    y_plac = y_plac.apply(lambda v: 1 if str(v).lower() in ["1", "placed", "yes", "true", "high"] else 0)

# 4) Train-test split
X_train, X_test, y_acad_train, y_acad_test = train_test_split(X, y_acad, test_size=0.2, random_state=42, stratify=y_acad)
_, _, y_plac_train, y_plac_test = train_test_split(X, y_plac, test_size=0.2, random_state=42, stratify=y_plac)

# 5) Full pipelines: preprocessor + model
acad_pipeline = Pipeline([
    ("preproc", preprocessor),
    ("clf", RandomForestClassifier(n_estimators=300, random_state=42))
])

plac_pipeline = Pipeline([
    ("preproc", preprocessor),
    ("clf", LogisticRegression(max_iter=2000))
])

# 6) Fit
print("Training academic model with features:", num_features + cat_features)
acad_pipeline.fit(X_train, y_acad_train)
print("Training placement model with features:", num_features + cat_features)
plac_pipeline.fit(X_train, y_plac_train)

# 7) Evaluate
print("\nAcademic model report:")
y_acad_pred = acad_pipeline.predict(X_test)
print(classification_report(y_acad_test, y_acad_pred))

print("\nPlacement model report:")
y_plac_pred = plac_pipeline.predict(X_test)
print(classification_report(y_plac_test, y_plac_pred))

# 8) Save artifacts
joblib.dump(acad_pipeline, os.path.join(MODELS_DIR, "acad_pipeline.joblib"))
joblib.dump(plac_pipeline, os.path.join(MODELS_DIR, "plac_pipeline.joblib"))
print("Saved models to", MODELS_DIR)
