# 🍱 FoodBridge v2 — AI Food Redistribution System

Full-stack application: React 18 frontend + Flask backend + SQLite database + your ML models.

---

## 📁 Project Structure
```
FoodBridge-v2/
├── backend/
│   ├── app.py                   ← Flask REST API (13 endpoints)
│   ├── database.py              ← SQLite helpers (users, donations, notifications)
│   ├── requirements.txt
│   ├── data/
│   │   ├── food_expiry_dataset.csv
│   │   └── ngo_matching_dataset.csv
│   ├── models/
│   │   ├── model.pkl            ← Expiry: RandomForestRegressor (your model)
│   │   ├── encoders.pkl         ← LabelEncoders for categorical columns
│   │   ├── feature_columns.pkl  ← Feature order for inference
│   │   └── matching_model.pkl   ← Expiry for ML fallback
│   └── src/
│       ├── predict.py           ← Safety check + expiry + YOUR NGO matching algo
│       ├── train_expiry_model.py
│       └── train_matching_model.py
│
└── frontend/
    ├── src/
    │   ├── components/          ← Navbar, NotificationBell, FormInput, Toast, ProtectedRoute
    │   ├── pages/               ← Landing, Login, Signup, DonorDashboard, NGODashboard
    │   ├── services/api.js      ← All Axios calls to real backend
    │   ├── context/AuthContext.jsx
    │   ├── App.jsx
    │   └── main.jsx
    ├── package.json
    ├── tailwind.config.js
    └── vite.config.js
```

---

## ⚡ Quick Start

### Terminal 1 — Backend
```bash
cd FoodBridge-v2/backend

pip install -r requirements.txt

# (Re)train models  — skip if models/*.pkl already exist
python src/train_expiry_model.py
python src/train_matching_model.py

# Start API server
python app.py
# → http://127.0.0.1:5000
```

### Terminal 2 — Frontend
```bash
cd FoodBridge-v2/frontend
npm install
npm run dev
# → http://localhost:3000
```

---

## 🔑 How to Use

| Step | Action |
|------|--------|
| 1 | Open http://localhost:3000 |
| 2 | Click **Sign Up** → enter name, email, password, select **Donor** or **NGO**, enter contact + location |
| 3 | Redirected to your role dashboard |
| 4 | **Donor**: fill food form → Submit → see expiry prediction + matched NGOs notified |
| 5 | **NGO**: save requirements → browse real donations → click a card → claim it |

---

## 🤖 Your ML Models Integrated

### Model 1 — Expiry Prediction
- **File**: `src/train_expiry_model.py`
- **Your exact code preserved** — `RandomForestRegressor`, `LabelEncoder`, MAE/R² eval
- Columns: `Donor_Location`, `Food_Category`, `Food_Type`, `Storage_Type`, `Quantity_kg`, `Temperature_C`, `Humidity_Percent`, `Hours_Since_Prep`

### Model 2 — NGO Matching
- **File**: `src/predict.py → match_ngos()`
- **Your exact algorithm**: availability check, food match, expiry buffer, location, quantity difference → score
- Loads `ngo_matching_dataset.csv` directly (no extra pkl needed)
- Returns top 5 matches sorted by score

---

## 🌐 API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | /auth/signup | Register new user |
| POST | /auth/login | Login |
| POST | /donations | Donor submits food (runs safety + expiry ML) |
| GET  | /donations | All donations for NGO feed (with match scores) |
| GET  | /donations/my | Donor's own submissions |
| GET  | /donations/:id | Single donation detail |
| PATCH| /donations/:id/claim | NGO claims a donation |
| POST | /ngo/requirements | NGO saves requirements |
| GET  | /ngo/requirements/my | Get my requirements |
| GET  | /notifications | All my notifications |
| GET  | /notifications/unread-count | Badge count (polled every 10s) |
| PATCH| /notifications/:id/read | Mark one read |
| POST | /notifications/mark-all-read | Mark all read |

---

## ✅ All Requirements Completed

- [x] Your expiry model code integrated verbatim
- [x] Your NGO matching algorithm integrated verbatim  
- [x] Donor dashboard: Contact + Location added, Urgency removed
- [x] NGO dashboard: Contact added, Urgency removed, donor detail card/modal
- [x] Notification system (polling every 10s, badge count, mark read)
- [x] Bug fix: zero mock/dummy data — all from SQLite database
- [x] Real-time data flow: Frontend → Flask API → SQLite → API → Dashboard
- [x] Role-based routing + protected routes
- [x] Clean modern card-based UI
