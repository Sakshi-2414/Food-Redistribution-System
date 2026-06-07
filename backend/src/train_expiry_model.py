"""
train_expiry_model.py
---------------------
Generates a realistic food expiry dataset and trains the model
using the EXACT same code pattern provided by the user.

Saves:
  ../models/model.pkl      – trained RandomForestRegressor
  ../models/encoders.pkl   – LabelEncoders for categorical columns
  ../data/food_expiry_dataset.csv

Run: python src/train_expiry_model.py
"""

import os
import pickle
import numpy as np
import pandas as pd

from sklearn.model_selection import train_test_split
from sklearn.ensemble        import RandomForestRegressor
from sklearn.preprocessing   import LabelEncoder
from sklearn.metrics         import mean_absolute_error, r2_score

# ── Output paths ──────────────────────────────────────────────────────────────
BASE_DIR     = os.path.join(os.path.dirname(__file__), "..")
DATA_PATH    = os.path.join(BASE_DIR, "data",   "food_expiry_dataset.csv")
MODEL_PATH   = os.path.join(BASE_DIR, "models", "model.pkl")
ENCODER_PATH = os.path.join(BASE_DIR, "models", "encoders.pkl")
COLS_PATH    = os.path.join(BASE_DIR, "models", "feature_columns.pkl")

os.makedirs(os.path.join(BASE_DIR, "data"),   exist_ok=True)
os.makedirs(os.path.join(BASE_DIR, "models"), exist_ok=True)


# =============================================================================
# STEP 1 — GENERATE REALISTIC DATASET
# =============================================================================
def generate_dataset(n: int = 500) -> pd.DataFrame:
    np.random.seed(42)

    # ── Value pools ───────────────────────────────────────────────────────
    donor_names = [
        "Priya Sharma", "Ramesh Patel", "Anita Desai", "Vikram Mehta",
        "Sunita Kapoor", "Arjun Singh", "Meera Nair", "Rohit Joshi",
        "Kavya Reddy", "Suresh Kumar", "Pooja Iyer", "Amit Verma",
        "Deepa Nair", "Manoj Tiwari", "Rekha Shah"
    ]
    contact_numbers = [f"9{np.random.randint(100000000,999999999)}"
                       for _ in range(n)]
    locations = [
        "Ahmedabad", "Mumbai", "Delhi", "Bangalore", "Pune",
        "Surat", "Jaipur", "Kolkata", "Chennai", "Hyderabad"
    ]
    food_categories = [
        "Cooked Meal", "Raw Vegetables", "Raw Fruits",
        "Packaged Food", "Dairy Products", "Bakery Items"
    ]
    food_types = {
        "Cooked Meal":    ["Rice and Curry", "Dal and Roti", "Biryani",
                           "Khichdi", "Poha", "Upma"],
        "Raw Vegetables": ["Mixed Vegetables", "Leafy Greens",
                           "Root Vegetables", "Tomatoes and Onions"],
        "Raw Fruits":     ["Bananas", "Apples", "Mangoes",
                           "Mixed Fruits", "Citrus Fruits"],
        "Packaged Food":  ["Biscuits", "Namkeen", "Noodles",
                           "Canned Goods", "Dry Fruits"],
        "Dairy Products": ["Milk", "Curd / Yogurt", "Paneer", "Buttermilk"],
        "Bakery Items":   ["Bread", "Cakes", "Pastries", "Cookies"],
    }
    storage_types = ["Open Air", "Refrigerated", "Frozen"]

    # ── Sample features ────────────────────────────────────────────────────
    sampled_categories = np.random.choice(food_categories, n,
        p=[0.30, 0.20, 0.15, 0.15, 0.10, 0.10])

    sampled_food_types = [
        np.random.choice(food_types[cat]) for cat in sampled_categories
    ]
    sampled_locations  = np.random.choice(locations, n)
    sampled_storage    = np.random.choice(storage_types, n,
        p=[0.30, 0.50, 0.20])
    sampled_donors     = np.random.choice(donor_names, n)
    sampled_contacts   = contact_numbers
    quantity_kg        = np.random.uniform(1, 50, n).round(1)
    temperature_c      = np.random.uniform(2, 42, n).round(1)
    humidity_percent   = np.random.uniform(30, 95, n).round(1)
    hours_since_prep   = np.random.uniform(0, 24, n).round(1)

    # ── Expiry formula ─────────────────────────────────────────────────────
    base = np.array([
        {"Cooked Meal": 6, "Raw Vegetables": 12, "Raw Fruits": 18,
         "Packaged Food": 72, "Dairy Products": 8, "Bakery Items": 24}[c]
        for c in sampled_categories
    ], dtype=float)

    storage_bonus = np.where(sampled_storage == "Frozen", 80,
                    np.where(sampled_storage == "Refrigerated", 28, 0))

    expiry_hours = (
        base
        + storage_bonus
        - (temperature_c - 20) * 0.30
        - (humidity_percent - 60) * 0.10
        - hours_since_prep * 0.80
        + np.random.normal(0, 1.8, n)
    ).clip(min=0).round(1)

    df = pd.DataFrame({
        "Donor_Name":               sampled_donors,
        "Contact_Number":           sampled_contacts,
        "Donor_Location":           sampled_locations,
        "Food_Category":            sampled_categories,
        "Food_Type":                sampled_food_types,
        "Storage_Type":             sampled_storage,
        "Quantity_kg":              quantity_kg,
        "Temperature_C":            temperature_c,
        "Humidity_Percent":         humidity_percent,
        "Hours_Since_Prep":         hours_since_prep,
        "Expiry_Time_Remaining_hrs": expiry_hours,
    })

    df.to_csv(DATA_PATH, index=False)
    print(f"[Dataset] Saved {len(df)} rows → {DATA_PATH}")
    return df


# =============================================================================
# STEPS 2-9 — USER'S EXACT TRAINING CODE (unchanged, just parametrised paths)
# =============================================================================
def train():
    # ── 2. LOAD DATASET ───────────────────────────────────────────────────
    if not os.path.exists(DATA_PATH):
        print("[Dataset] Not found — generating…")
        generate_dataset()

    df = pd.read_csv(DATA_PATH)
    print(f"[Dataset] Loaded {len(df)} rows")

    # ── 3. DROP USELESS COLUMNS ───────────────────────────────────────────
    df = df.drop(columns=["Donor_Name", "Contact_Number"], errors="ignore")

    # ── 4. HANDLE CATEGORICAL DATA ────────────────────────────────────────
    categorical_cols = ["Donor_Location", "Food_Category",
                        "Food_Type", "Storage_Type"]
    label_encoders = {}

    for col in categorical_cols:
        le = LabelEncoder()
        df[col] = le.fit_transform(df[col])
        label_encoders[col] = le

    # ── 5. DEFINE FEATURES & TARGET ───────────────────────────────────────
    X = df.drop(columns=["Expiry_Time_Remaining_hrs"])
    y = df["Expiry_Time_Remaining_hrs"]

    # Save exact feature column order (needed for inference)
    feature_columns = X.columns.tolist()

    # ── 6. TRAIN TEST SPLIT ───────────────────────────────────────────────
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    # ── 7. TRAIN MODEL ────────────────────────────────────────────────────
    model = RandomForestRegressor(n_estimators=100, random_state=42)
    model.fit(X_train, y_train)

    # ── 8. EVALUATION ─────────────────────────────────────────────────────
    y_pred = model.predict(X_test)
    mae = mean_absolute_error(y_test, y_pred)
    r2  = r2_score(y_test, y_pred)

    print(f"\n  MAE      : {mae:.3f} hours")
    print(f"  R² Score : {r2:.4f}")

    # ── 9. SAVE MODEL & ENCODERS ──────────────────────────────────────────
    with open(MODEL_PATH,   "wb") as f: pickle.dump(model,          f)
    with open(ENCODER_PATH, "wb") as f: pickle.dump(label_encoders, f)
    with open(COLS_PATH,    "wb") as f: pickle.dump(feature_columns, f)

    print(f"\n✅ model.pkl    → {MODEL_PATH}")
    print(f"✅ encoders.pkl → {ENCODER_PATH}")
    print(f"✅ feature_columns.pkl saved")
    print(f"\nFeature order: {feature_columns}")


if __name__ == "__main__":
    print("=" * 50)
    print("  EXPIRY MODEL — TRAINING")
    print("=" * 50)
    train()
    print("\n[✔] Done.\n")
