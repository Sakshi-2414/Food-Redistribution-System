"""
train_matching_model.py
-----------------------
Trains a RandomForestClassifier that predicts whether a donor donation
is a Good Match or Poor Match for a given NGO.

Features used:
  - location_match       : 1 if donor & NGO are in same city
  - food_category_match  : 1 if NGO needs this food category
  - expiry_hours         : remaining safe hours
  - quantity_difference  : |donor_qty - ngo_needed|

Saves: ../models/matching_model.pkl

Run: python src/train_matching_model.py
"""

import os
import pickle
import numpy as np
import pandas as pd

from sklearn.ensemble        import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics         import (accuracy_score, precision_score,
                                     recall_score, f1_score,
                                     classification_report)

BASE_DIR           = os.path.join(os.path.dirname(__file__), "..")
MATCH_MODEL_PATH   = os.path.join(BASE_DIR, "models", "matching_model.pkl")
os.makedirs(os.path.join(BASE_DIR, "models"), exist_ok=True)


def generate_matching_data(n: int = 400) -> pd.DataFrame:
    np.random.seed(42)

    location_match       = np.random.choice([0, 1], n, p=[0.50, 0.50])
    food_category_match  = np.random.choice([0, 1], n, p=[0.30, 0.70])
    expiry_hours         = np.random.uniform(0, 72, n).round(1)
    quantity_difference  = np.random.uniform(0, 40, n).round(1)

    # Label rule
    label = (
        (location_match      == 1) &
        (food_category_match == 1) &
        (expiry_hours         > 3) &
        (quantity_difference  < 15)
    ).astype(int)

    # 5 % noise
    flip = np.random.choice(n, size=int(n * 0.05), replace=False)
    label[flip] = 1 - label[flip]

    return pd.DataFrame({
        "location_match":      location_match,
        "food_category_match": food_category_match,
        "expiry_hours":        expiry_hours,
        "quantity_difference": quantity_difference,
        "label":               label,
    })


def train():
    df = generate_matching_data(400)

    FEATURES = ["location_match", "food_category_match",
                "expiry_hours", "quantity_difference"]
    X = df[FEATURES].values
    y = df["label"].values

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42, stratify=y
    )

    model = RandomForestClassifier(
        n_estimators  = 200,
        max_depth     = 8,
        class_weight  = "balanced",
        random_state  = 42,
        n_jobs        = -1,
    )
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    print(f"  Accuracy  : {accuracy_score(y_test, y_pred):.4f}")
    print(f"  Precision : {precision_score(y_test, y_pred, zero_division=0):.4f}")
    print(f"  Recall    : {recall_score(y_test, y_pred, zero_division=0):.4f}")
    print(f"  F1        : {f1_score(y_test, y_pred, zero_division=0):.4f}")

    with open(MATCH_MODEL_PATH, "wb") as f:
        pickle.dump(model, f)
    print(f"\n✅ matching_model.pkl → {MATCH_MODEL_PATH}")


if __name__ == "__main__":
    print("=" * 50)
    print("  MATCHING MODEL — TRAINING")
    print("=" * 50)
    train()
    print("\n[✔] Done.\n")
