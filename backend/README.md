# 🍱 FoodBridge v2 — Full-Stack AI Food Redistribution System

## Stack
- **Frontend**: React 18 + Vite + Tailwind CSS + React Router v6
- **Backend**: Flask + flask-cors
- **Database**: MongoDB (pymongo)
- **ML Models**: Your RandomForestRegressor (expiry) + Score-based matching algorithm

---

## 📁 Structure
```
FoodBridge-v2/
├── backend/
│   ├── app.py              ← Flask REST API (13 endpoints)
│   ├── database.py         ← MongoDB helpers
│   ├── requirements.txt
│   ├── data/
│   │   ├── food_expiry_dataset.csv
│   │   └── ngo_matching_dataset.csv
│   ├── models/
│   │   ├── model.pkl           ← Your expiry RandomForestRegressor
│   │   ├── encoders.pkl
│   │   ├── feature_columns.pkl
│   │   └── matching_model.pkl
│   └── src/
│       ├── predict.py              ← Safety + expiry + YOUR matching algo
│       ├── train_expiry_model.py
│       └── train_matching_model.py
│
└── frontend/
    ├── src/
    │   ├── components/      ← Navbar, NotificationBell, FormInput, Toast, ProtectedRoute
    │   ├── pages/           ← Landing, Login, Signup, DonorDashboard, NGODashboard
    │   ├── services/api.js  ← All Axios calls (key: foodbridge_v2_user)
    │   ├── context/AuthContext.jsx
    │   ├── App.jsx
    │   └── main.jsx
    ├── package.json
    ├── tailwind.config.js
    └── vite.config.js
```

---

## ⚡ Quick Start

### Prerequisites
- Python 3.8+
- Node.js 18+
- **MongoDB** running locally on port 27017
  - Install: https://www.mongodb.com/try/download/community
  - Start: `mongod` (Windows) or `brew services start mongodb-community` (Mac)

### Terminal 1 — Backend
```bash
cd FoodBridge-v2/backend

# Install Python deps
pip install -r requirements.txt

# Train models (skip if models/*.pkl already present)
python src/train_expiry_model.py
python src/train_matching_model.py

# Start Flask API
python app.py
# → Running on http://127.0.0.1:5000
```

### Terminal 2 — Frontend
```bash
cd FoodBridge-v2/frontend
npm install
npm run dev
# → Running on http://localhost:3000
```

Open **http://localhost:3000**

---

## 🔑 Usage
1. Sign Up → choose Donor or NGO, enter contact + location
2. **Donor**: fill food form (no humidity field) → Submit → see expiry prediction
3. **NGO**: save requirements → browse real donations → click card → view full donor details → claim

---

## 🐛 Bugs Fixed in this Version
| Bug | Fix |
|-----|-----|
| "Unauthorised" toast on every action | Fixed `localStorage` key mismatch (`foodbridge_user` → `foodbridge_v2_user`) |
| SQLite replaced with MongoDB | Full pymongo rewrite in `database.py` |
| Humidity field removed from donor form | Removed from UI, defaults to 60 in model |
| NGO seeing dummy data | Zero mock data — all reads from MongoDB |
| No donor detail view | Full modal with name, contact, location, food details, expiry, claim button |

---

## 🌐 API Endpoints
| Method | Path | Description |
|--------|------|-------------|
| POST | /auth/signup | Register |
| POST | /auth/login | Login |
| POST | /donations | Submit donation (runs ML) |
| GET  | /donations | NGO feed (real data) |
| GET  | /donations/my | Donor's own submissions |
| GET  | /donations/:id | Single detail |
| PATCH| /donations/:id/claim | Claim donation |
| POST | /ngo/requirements | Save requirements |
| GET  | /ngo/requirements/my | Get my requirements |
| GET  | /notifications | All notifications |
| GET  | /notifications/unread-count | Unread badge (polled 10s) |
| PATCH| /notifications/:id/read | Mark read |
| POST | /notifications/mark-all-read | Mark all read |

---

## ⚙️ Environment Variables (optional)
```bash
MONGO_URI=mongodb://localhost:27017   # default
MONGO_DB=foodbridge                   # default
```
