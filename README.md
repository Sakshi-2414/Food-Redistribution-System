# 🍱 FoodBridge — AI Food Redistribution System

📌 Problem Statement

Food wastage is a significant global issue, while millions of people still suffer from hunger and lack of access to basic nutrition. Restaurants, events, and households often generate surplus food that goes unused due to the absence of an efficient redistribution system.

At the same time, NGOs and volunteers struggle to identify and collect available food in real-time. This gap between food donors and receivers leads to unnecessary waste and missed opportunities to help those in need.

---
💡 Proposed Solution

The Food Redistribution System (Food Bridge) is an AI-powered platform designed to bridge the gap between food donors and NGOs.

The platform enables:

Donors to list surplus food
NGOs to discover and claim available food
Real-time coordination between stakeholders

By digitizing the process, the system ensures faster communication, reduced food wastage, and efficient distribution to the right people at the right time.

---
🤖 AI/ML Integration

This project incorporates AI concepts to enhance decision-making and efficiency:

🔹 Smart Matching System

Uses intelligent logic to match food donors with nearby NGOs based on:

Location proximity
Food quantity
Urgency
🔹 Demand Prediction (Conceptual / Extendable)

Machine Learning models can be integrated to:

Predict food demand in specific areas
Identify high-need zones
Optimize distribution routes
🔹 Data-Driven Insights

The system can analyze historical data to:

Detect patterns in food wastage
Improve resource allocation
Support NGOs in planning operations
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
🚀 Key Features
🥗 Food Donation Management – Donors can easily post surplus food details
🏢 NGO Dashboard – NGOs can view, accept, and manage food requests
📍 Location-Based Matching – Connects nearby donors and NGOs
🔄 Real-Time Updates – Ensures timely communication and coordination
🔐 Authentication System – Secure login for different user roles
📊 Scalable Architecture – Designed for future AI and analytics integration

---
🌍 Impact
Reduces food wastage
Supports hunger relief initiatives
Improves NGO efficiency
Promotes sustainable practices

---
🔮 Future Enhancements
🤖 Advanced ML models for demand forecasting
📱 Mobile application for better accessibility
🗺️ Route optimization using AI
🔔 Notification system for instant alerts
📈 Dashboard analytics with visual insights

----
---

## 👩‍💻 Author

**Sakshi Joshi**
Developed as part of an AI and ML learning journey. 
Passionate about building AI-driven solutions that create real-world social impact.

---

## ⭐ Support

If you found this project useful or inspiring:

* ⭐ Star this repository
* 🍴 Fork it to contribute
* 📢 Share it with others

Together, we can reduce food wastage and make a meaningful difference 🌍

---
