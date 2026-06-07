"""
app.py  —  FoodBridge v2  Flask REST API  (MongoDB edition)
------------------------------------------------------------
POST  /auth/signup
POST  /auth/login
POST  /donations              donor submits food
GET   /donations              NGO feed (real data from MongoDB)
GET   /donations/my           donor's own donations
GET   /donations/<id>         single donation detail
PATCH /donations/<id>/claim   NGO claims a donation
POST  /ngo/requirements       save/update NGO requirements
GET   /ngo/requirements/my    get my requirements
GET   /notifications          all my notifications
GET   /notifications/unread-count
PATCH /notifications/<id>/read
POST  /notifications/mark-all-read
"""

import sys, os
sys.path.insert(0, os.path.dirname(__file__))

from flask      import Flask, request, jsonify
from flask_cors import CORS
import database as db
from src.predict import check_safety, predict_expiry, match_ngos

app = Flask(__name__)
CORS(app, origins=["http://localhost:3000", "http://127.0.0.1:3000"])

db.init_db()


# ─── Helpers ──────────────────────────────────────────────────────────────────
def bad(msg, code=400):   return jsonify({"error": msg}), code
def ok(data, code=200):   return jsonify(data), code

def get_current_user():
    """
    Reads Authorization: Bearer <user_id>_<role>
    Returns user dict or None.
    """
    auth = request.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        return None
    token = auth.split(" ", 1)[1]          # e.g. "64abc..._donor"
    try:
        user_id = token.rsplit("_", 1)[0]  # everything before last underscore
        return db.get_user_by_id(user_id)
    except Exception:
        return None

def require_auth():
    user = get_current_user()
    if not user:
        return None, (jsonify({"error": "Unauthorised"}), 401)
    return user, None


# ═══════════════════════════════════════════════════════════════════════════════
#  AUTH
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/auth/signup", methods=["POST"])
def signup():
    d = request.get_json(silent=True) or {}
    for f in ["name", "email", "password", "role"]:
        if not d.get(f):
            return bad(f"Missing field: {f}")
    if d["role"] not in ("donor", "ngo"):
        return bad("Role must be 'donor' or 'ngo'")
    if db.email_exists(d["email"]):
        return bad("An account with this email already exists.")

    uid = db.create_user(
        name=d["name"].strip(), email=d["email"].strip(),
        password=d["password"], role=d["role"],
        contact=d.get("contact",""), location=d.get("location",""),
    )
    token = f"{uid}_{d['role']}"
    return ok({"id": uid, "name": d["name"], "email": d["email"],
               "role": d["role"], "contact": d.get("contact",""),
               "location": d.get("location",""), "token": token}, 201)


@app.route("/auth/login", methods=["POST"])
def login():
    d = request.get_json(silent=True) or {}
    if not d.get("email") or not d.get("password"):
        return bad("Email and password are required.")
    user = db.get_user_by_email(d["email"].strip())
    if not user or user["password"] != d["password"]:
        return bad("Invalid email or password.")
    token = f"{user['id']}_{user['role']}"
    return ok({"id": user["id"], "name": user["name"], "email": user["email"],
               "role": user["role"], "contact": user.get("contact",""),
               "location": user.get("location",""), "token": token})


# ═══════════════════════════════════════════════════════════════════════════════
#  DONATIONS
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/donations", methods=["POST"])
def create_donation():
    user, err = require_auth()
    if err: return err
    if user["role"] != "donor":
        return bad("Only donors can submit donations.", 403)

    d = request.get_json(silent=True) or {}
    for f in ["food_category", "food_type", "storage_type",
              "quantity_kg", "hours_since_prep"]:
        if f not in d or d[f] == "" or d[f] is None:
            return bad(f"Missing field: {f}")

    try:
        quantity_kg      = float(d["quantity_kg"])
        hours_since_prep = float(d["hours_since_prep"])
        temperature_c    = float(d.get("temperature_c", 25))
       
        humidity_percent = 60.0
    except (TypeError, ValueError):
        return bad("Numeric fields must be valid numbers.")

    food_category  = d["food_category"]
    food_type      = d["food_type"]
    storage_type   = d["storage_type"]
    donor_location = d.get("donor_location") or user.get("location") or "Unknown"
    donor_contact  = d.get("donor_contact")  or user.get("contact")  or ""

    # 1. Safety check
    safety = check_safety(food_category, storage_type, hours_since_prep)

    # 2. Expiry prediction
    expiry_hours = None
    if safety["is_safe"]:
        try:
            expiry_hours = predict_expiry(
                donor_location, food_category, food_type, storage_type,
                quantity_kg, temperature_c, humidity_percent, hours_since_prep,
            )
        except FileNotFoundError as e:
            return bad(str(e))

    # 3. Save to MongoDB
    don_id = db.create_donation(
        donor_id=user["id"], donor_name=user["name"],
        donor_contact=donor_contact, donor_location=donor_location,
        food_category=food_category, food_type=food_type,
        storage_type=storage_type, quantity_kg=quantity_kg,
        temperature_c=temperature_c,
        hours_since_prep=hours_since_prep, expiry_hours=expiry_hours,
        safety_status="safe" if safety["is_safe"] else "unsafe",
        safety_message=safety["message"],
    )

    # 4. Notify all NGOs
    if safety["is_safe"]:
        db.create_notification(
            message=f"New donation from {user['name']} in {donor_location}: "
                    f"{quantity_kg}kg of {food_category} ({food_type}).",
            notif_type="new_donation",
            sender_name=user["name"],
            recipient_role="ngo",
        )

    donation = db.get_donation_by_id(don_id)
    return ok({"donation": donation, "safety": safety,
               "expiry_hours": expiry_hours}, 201)


@app.route("/donations", methods=["GET"])
def get_donations():
    user, err = require_auth()
    if err: return err

    status    = request.args.get("status", None)
    donations = db.get_all_donations(status=status)

    # If NGO, run matching score for each donation
    if user["role"] == "ngo":
        req = db.get_ngo_requirement(user["id"])
        for don in donations:
            if req and don.get("expiry_hours") is not None:
                try:
                    results = match_ngos({
                        "location":      don.get("donor_location", ""),
                        "food_category": "Veg",   # simplified for feed
                        "quantity":      don["quantity_kg"],
                        "expiry_time":   don["expiry_hours"],
                    })
                    don["match_score"] = results[0]["Score"] if results else None
                except Exception:
                    don["match_score"] = None

    return ok({"donations": donations, "total": len(donations)})


@app.route("/donations/my", methods=["GET"])
def get_my_donations():
    user, err = require_auth()
    if err: return err
    donations = db.get_donor_donations(user["id"])
    return ok({"donations": donations, "total": len(donations)})


@app.route("/donations/<don_id>", methods=["GET"])
def get_donation(don_id):
    user, err = require_auth()
    if err: return err
    don = db.get_donation_by_id(don_id)
    if not don: return bad("Donation not found.", 404)
    return ok({"donation": don})


@app.route("/donations/<don_id>/claim", methods=["PATCH"])
def claim_donation(don_id):
    user, err = require_auth()
    if err: return err
    if user["role"] != "ngo":
        return bad("Only NGOs can claim donations.", 403)

    don = db.get_donation_by_id(don_id)
    if not don:             return bad("Donation not found.", 404)
    if don["status"] == "claimed": return bad("Already claimed.")

    db.claim_donation(don_id, user["id"])

    db.create_notification(
        message=f"Your donation of {don['quantity_kg']}kg {don['food_category']} "
                f"was claimed by {user['name']}!",
        notif_type="donation_claimed",
        sender_name=user["name"],
        recipient_id=don["donor_id"],
    )
    return ok({"message": "Donation claimed.", "donation_id": don_id,
               "claimed_by": user["name"]})


# ═══════════════════════════════════════════════════════════════════════════════
#  NGO REQUIREMENTS
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/ngo/requirements", methods=["POST"])
def save_requirements():
    user, err = require_auth()
    if err: return err
    if user["role"] != "ngo":
        return bad("Only NGOs can post requirements.", 403)

    d = request.get_json(silent=True) or {}
    for f in ["food_category", "quantity_needed"]:
        if not d.get(f): return bad(f"Missing field: {f}")

    ngo_location = d.get("ngo_location") or user.get("location") or "Unknown"
    ngo_contact  = d.get("ngo_contact")  or user.get("contact")  or ""

    db.save_ngo_requirement(
        ngo_id=user["id"], ngo_name=user["name"],
        ngo_contact=ngo_contact, ngo_location=ngo_location,
        food_category=d["food_category"],
        quantity_needed=float(d["quantity_needed"]),
    )

    db.create_notification(
        message=f"{user['name']} in {ngo_location} needs "
                f"{d['quantity_needed']}kg of {d['food_category']}.",
        notif_type="new_requirement",
        sender_name=user["name"],
        recipient_role="donor",
    )
    return ok({"message": "Requirements saved."})


@app.route("/ngo/requirements/my", methods=["GET"])
def get_my_requirements():
    user, err = require_auth()
    if err: return err
    req = db.get_ngo_requirement(user["id"])
    return ok({"requirement": req})


# ═══════════════════════════════════════════════════════════════════════════════
#  NOTIFICATIONS
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/notifications", methods=["GET"])
def get_notifications():
    user, err = require_auth()
    if err: return err
    notifs = db.get_user_notifications(user["id"], user["role"])
    return ok({"notifications": notifs, "total": len(notifs)})


@app.route("/notifications/unread-count", methods=["GET"])
def unread_count():
    user, err = require_auth()
    if err: return err
    return ok({"unread": db.get_unread_count(user["id"], user["role"])})


@app.route("/notifications/<notif_id>/read", methods=["PATCH"])
def mark_read(notif_id):
    user, err = require_auth()
    if err: return err
    db.mark_notification_read(notif_id)
    return ok({"message": "Marked as read."})


@app.route("/notifications/mark-all-read", methods=["POST"])
def mark_all_read():
    user, err = require_auth()
    if err: return err
    db.mark_all_read(user["id"], user["role"])
    return ok({"message": "All marked as read."})


# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/", methods=["GET"])
def health():
    return ok({"service": "FoodBridge API v2 (MongoDB)", "status": "running"})


if __name__ == "__main__":
    print("\n" + "="*52)
    print("  FoodBridge API v2 (MongoDB) → http://127.0.0.1:5000")
    print("="*52 + "\n")
    app.run(debug=True, host="0.0.0.0", port=5000)
