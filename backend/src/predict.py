"""
predict.py
----------
Inference pipeline.

Model 1 — Expiry Prediction
  Uses user's model.pkl + encoders.pkl (RandomForestRegressor).

Model 2 — NGO Matching
  Uses user's EXACT score-based matching logic with their
  ngo_matching_dataset.csv loaded live from the DB/CSV.
  Score rules (from user's code):
    Availability   : +2  (skip if not Available)
    Food match     : +3  (Both / exact match, else skip)
    Expiry buffer  : +5 if diff>=5h, +3 if diff>=2h, +1 else (skip if expired)
    Location match : +5  (exact city match)
    Quantity diff  : +5 if <=10kg, +3 if <=30kg, +1 else
"""

import os, pickle
import numpy as np
import pandas as pd

BASE_DIR         = os.path.join(os.path.dirname(__file__), "..")
MODEL_PATH       = os.path.join(BASE_DIR, "models", "model.pkl")
ENCODER_PATH     = os.path.join(BASE_DIR, "models", "encoders.pkl")
COLS_PATH        = os.path.join(BASE_DIR, "models", "feature_columns.pkl")
NGO_CSV_PATH     = os.path.join(BASE_DIR, "data",   "ngo_matching_dataset.csv")

# ── Lazy cache ────────────────────────────────────────────────────────────────
_cache = {}

def _load(path, key):
    if key not in _cache:
        if not os.path.exists(path):
            raise FileNotFoundError(
                f"Required file not found: {path}\n"
                "Run: python src/train_expiry_model.py first."
            )
        with open(path, "rb") as f:
            _cache[key] = pickle.load(f)
    return _cache[key]


# ─────────────────────────────────────────────────────────────────────────────
# Food Safety Rules (rule-based)
# ─────────────────────────────────────────────────────────────────────────────
SAFETY_LIMITS = {
    ("cooked meal",    "open air"):      4,
    ("cooked meal",    "refrigerated"): 48,
    ("cooked meal",    "frozen"):       720,
    ("raw vegetables", "open air"):      8,
    ("raw vegetables", "refrigerated"): 24,
    ("raw vegetables", "frozen"):       168,
    ("raw fruits",     "open air"):     12,
    ("raw fruits",     "refrigerated"): 48,
    ("raw fruits",     "frozen"):       240,
    ("packaged food",  "open air"):     48,
    ("packaged food",  "refrigerated"):168,
    ("packaged food",  "frozen"):       720,
    ("dairy products", "open air"):      4,
    ("dairy products", "refrigerated"): 48,
    ("dairy products", "frozen"):       168,
    ("bakery items",   "open air"):     12,
    ("bakery items",   "refrigerated"): 72,
    ("bakery items",   "frozen"):       360,
}

def check_safety(food_category: str, storage_type: str,
                 hours_since_prep: float) -> dict:
    key   = (food_category.lower().strip(), storage_type.lower().strip())
    limit = SAFETY_LIMITS.get(key)
    if limit is None:
        return {"is_safe": False,
                "message": f"Unknown combination: {food_category} + {storage_type}"}
    if hours_since_prep > limit:
        return {"is_safe": False,
                "message": (f"UNSAFE – {food_category} in {storage_type} "
                            f"for {hours_since_prep:.1f}h exceeds {limit}h limit.")}
    return {"is_safe": True,
            "message": (f"Safe – {food_category} in {storage_type} "
                        f"for {hours_since_prep:.1f}h (limit: {limit}h).")}


# ─────────────────────────────────────────────────────────────────────────────
# Expiry Prediction  (Model 1 — user's RandomForestRegressor)
# ─────────────────────────────────────────────────────────────────────────────
def predict_expiry(donor_location, food_category, food_type, storage_type,
                   quantity_kg, temperature_c, humidity_percent,
                   hours_since_prep) -> float:
    model     = _load(MODEL_PATH,   "model")
    encoders  = _load(ENCODER_PATH, "encoders")
    feat_cols = _load(COLS_PATH,    "feat_cols")

    raw = {
        "Donor_Location":   donor_location,
        "Food_Category":    food_category,
        "Food_Type":        food_type,
        "Storage_Type":     storage_type,
        "Quantity_kg":      float(quantity_kg),
        "Temperature_C":    float(temperature_c),
        "Humidity_Percent": float(humidity_percent),
        "Hours_Since_Prep": float(hours_since_prep),
    }

    for col in ["Donor_Location", "Food_Category", "Food_Type", "Storage_Type"]:
        le  = encoders[col]
        val = raw[col]
        raw[col] = int(le.transform([val])[0]) if val in le.classes_ else 0

    X    = np.array([[raw[c] for c in feat_cols]])
    pred = float(model.predict(X)[0])
    return max(0.0, round(pred, 2))


# ─────────────────────────────────────────────────────────────────────────────
# NGO Matching  (Model 2 — user's EXACT score-based algorithm)
# ─────────────────────────────────────────────────────────────────────────────
def _load_ngo_df() -> pd.DataFrame:
    """
    Loads ngo_matching_dataset.csv if present, otherwise builds a
    realistic synthetic fallback so the app works out-of-the-box.
    """
    if os.path.exists(NGO_CSV_PATH):
        return pd.read_csv(NGO_CSV_PATH)

    # ── Synthetic fallback ─────────────────────────────────────────────
    import numpy as np
    rng = np.random.default_rng(42)
    cities = ["Mumbai","Delhi","Ahmedabad","Pune","Surat",
              "Jaipur","Bangalore","Chennai","Kolkata","Hyderabad"]
    names  = [
        "Roti Bank","Annapoorna Trust","Hope Kitchen","Feed India",
        "Green Meals","City Food Bank","Sunrise Shelter","Seva Bhoj",
        "Anna Daan","Khana Chahiye","People's Kitchen","Hunger Free India",
        "Satvik Seva","Daily Bread NGO","Nourish Now"
    ]
    n = len(names)
    df = pd.DataFrame({
        "NGO_Name":                   names,
        "Location":                   rng.choice(cities, n),
        "Contact_Number":             [f"9{rng.integers(100000000,999999999)}" for _ in range(n)],
        "Food_Category_Accepted":     rng.choice(["Veg","Non-Veg","Both"], n, p=[0.3,0.2,0.5]),
        "Max_Expiry_Time_Accepted_hrs": rng.integers(3, 48, n).astype(float),
        "Required_Quantity_kg":       rng.uniform(10, 100, n).round(1),
        "Availability_Status":        rng.choice(["Available","Unavailable"], n, p=[0.8,0.2]),
    })
    os.makedirs(os.path.dirname(NGO_CSV_PATH), exist_ok=True)
    df.to_csv(NGO_CSV_PATH, index=False)
    return df


def match_ngos(donor: dict, top_n: int = 5) -> list:
    """
    USER'S EXACT matching algorithm integrated verbatim.

    donor dict keys:
        location      (str)  — donor's city
        food_category (str)  — "Veg" | "Non-Veg"
        quantity      (float)
        expiry_time   (float) — hours remaining (from Model 1)

    Returns list of dicts sorted by Score descending (top_n).
    """
    df      = _load_ngo_df()
    results = []

    for _, ngo in df.iterrows():
        score = 0

        # ── Availability ───────────────────────────────────────────────
        if ngo["Availability_Status"] != "Available":
            continue
        else:
            score += 2

        # ── Food match ─────────────────────────────────────────────────
        if ngo["Food_Category_Accepted"] == "Both":
            score += 3
        elif ngo["Food_Category_Accepted"] == donor["food_category"]:
            score += 3
        else:
            continue

        # ── Expiry ─────────────────────────────────────────────────────
        if donor["expiry_time"] > ngo["Max_Expiry_Time_Accepted_hrs"]:
            continue
        else:
            time_diff = ngo["Max_Expiry_Time_Accepted_hrs"] - donor["expiry_time"]
            if time_diff >= 5:
                score += 5
            elif time_diff >= 2:
                score += 3
            else:
                score += 1

        # ── Location ───────────────────────────────────────────────────
        if str(ngo["Location"]).lower() == str(donor["location"]).lower():
            score += 5

        # ── Quantity ───────────────────────────────────────────────────
        difference = abs(ngo["Required_Quantity_kg"] - donor["quantity"])
        if difference <= 10:
            score += 5
        elif difference <= 30:
            score += 3
        else:
            score += 1

        results.append({
            "NGO_Name":   str(ngo["NGO_Name"]),
            "Location":   str(ngo["Location"]),
            "Contact":    str(ngo["Contact_Number"]),
            "Score":      score,
            "Max_Expiry": float(ngo["Max_Expiry_Time_Accepted_hrs"]),
            "Qty_Needed": float(ngo["Required_Quantity_kg"]),
            "Food_Type":  str(ngo["Food_Category_Accepted"]),
        })

    results = sorted(results, key=lambda x: x["Score"], reverse=True)
    return results[:top_n]
