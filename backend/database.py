"""
database.py  —  MongoDB backend
---------------------------------
Collections: users, donations, ngo_requirements, notifications
Run MongoDB locally:  mongod --dbpath /data/db   (default port 27017)
"""

from pymongo import MongoClient, DESCENDING, ASCENDING
from pymongo.errors import DuplicateKeyError
from bson import ObjectId
from datetime import datetime, timezone
import os

# ── Connection ────────────────────────────────────────────────────────────────
MONGO_URI = os.environ.get("MONGO_URI", "mongodb://localhost:27017")
DB_NAME   = os.environ.get("MONGO_DB",  "foodbridge")

_client = None
_db     = None

def get_db():
    global _client, _db
    if _db is None:
        _client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)
        _db = _client[DB_NAME]
    return _db

def init_db():
    """Create indexes on first run."""
    db = get_db()
    db.users.create_index("email", unique=True)
    db.donations.create_index([("donor_id", ASCENDING)])
    db.donations.create_index([("status", ASCENDING)])
    db.donations.create_index([("created_at", DESCENDING)])
    db.notifications.create_index([("created_at", DESCENDING)])
    print("[DB] MongoDB indexes ready.")

# ── Helpers ───────────────────────────────────────────────────────────────────
def _now():
    return datetime.now(timezone.utc).isoformat()

def _serialize(doc):
    """Convert MongoDB doc to plain dict (ObjectId → str)."""
    if doc is None:
        return None
    d = dict(doc)
    if "_id" in d:
        d["id"] = str(d.pop("_id"))
    # Recursively handle nested ObjectIds
    for k, v in d.items():
        if isinstance(v, ObjectId):
            d[k] = str(v)
    return d

def _serialize_list(docs):
    return [_serialize(d) for d in docs]

# ═════════════════════════════════════════════════════════════════════════════
#  USERS
# ═════════════════════════════════════════════════════════════════════════════
def create_user(name, email, password, role, contact=None, location=None):
    db = get_db()
    doc = {
        "name":       name,
        "email":      email.lower(),
        "password":   password,
        "role":       role,
        "contact":    contact or "",
        "location":   location or "",
        "created_at": _now(),
    }
    result = db.users.insert_one(doc)
    return str(result.inserted_id)

def get_user_by_email(email):
    db  = get_db()
    doc = db.users.find_one({"email": email.lower()})
    return _serialize(doc)

def get_user_by_id(user_id):
    db  = get_db()
    try:
        doc = db.users.find_one({"_id": ObjectId(user_id)})
    except Exception:
        return None
    return _serialize(doc)

def email_exists(email):
    return get_db().users.find_one({"email": email.lower()}) is not None

# ═════════════════════════════════════════════════════════════════════════════
#  DONATIONS
# ═════════════════════════════════════════════════════════════════════════════
def create_donation(donor_id, donor_name, donor_contact, donor_location,
                    food_category, food_type, storage_type,
                    quantity_kg, temperature_c,
                    hours_since_prep, expiry_hours,
                    safety_status, safety_message):
    db = get_db()
    doc = {
        "donor_id":        donor_id,        # string (ObjectId as str)
        "donor_name":      donor_name,
        "donor_contact":   donor_contact or "",
        "donor_location":  donor_location or "",
        "food_category":   food_category,
        "food_type":       food_type,
        "storage_type":    storage_type,
        "quantity_kg":     quantity_kg,
        "temperature_c":   temperature_c,
        "hours_since_prep":hours_since_prep,
        "expiry_hours":    expiry_hours,
        "safety_status":   safety_status,
        "safety_message":  safety_message,
        "status":          "available",
        "claimed_by":      None,
        "created_at":      _now(),
    }
    result = db.donations.insert_one(doc)
    return str(result.inserted_id)

def get_all_donations(status=None):
    db = get_db()
    flt = {}
    if status:
        flt["status"] = status
    docs = db.donations.find(flt).sort("created_at", DESCENDING)
    return _serialize_list(docs)

def get_donor_donations(donor_id):
    db   = get_db()
    docs = db.donations.find({"donor_id": donor_id}).sort("created_at", DESCENDING)
    return _serialize_list(docs)

def get_donation_by_id(donation_id):
    db = get_db()
    try:
        doc = db.donations.find_one({"_id": ObjectId(donation_id)})
    except Exception:
        return None
    return _serialize(doc)

def claim_donation(donation_id, ngo_id):
    db = get_db()
    db.donations.update_one(
        {"_id": ObjectId(donation_id)},
        {"$set": {"status": "claimed", "claimed_by": ngo_id}}
    )
    return True

# ═════════════════════════════════════════════════════════════════════════════
#  NGO REQUIREMENTS  (one doc per NGO — upsert)
# ═════════════════════════════════════════════════════════════════════════════
def save_ngo_requirement(ngo_id, ngo_name, ngo_contact,
                         ngo_location, food_category, quantity_needed):
    db = get_db()
    db.ngo_requirements.update_one(
        {"ngo_id": ngo_id},
        {"$set": {
            "ngo_id":          ngo_id,
            "ngo_name":        ngo_name,
            "ngo_contact":     ngo_contact or "",
            "ngo_location":    ngo_location or "",
            "food_category":   food_category,
            "quantity_needed": float(quantity_needed),
            "updated_at":      _now(),
        }},
        upsert=True
    )

def get_ngo_requirement(ngo_id):
    db  = get_db()
    doc = db.ngo_requirements.find_one({"ngo_id": ngo_id})
    return _serialize(doc)

# ═════════════════════════════════════════════════════════════════════════════
#  NOTIFICATIONS
# ═════════════════════════════════════════════════════════════════════════════
def create_notification(message, notif_type,
                        sender_name=None,
                        recipient_id=None,
                        recipient_role=None):
    db = get_db()
    db.notifications.insert_one({
        "recipient_id":   recipient_id,
        "recipient_role": recipient_role,
        "sender_name":    sender_name or "",
        "message":        message,
        "type":           notif_type,
        "is_read":        False,
        "created_at":     _now(),
    })

def get_user_notifications(user_id, user_role, limit=30):
    db = get_db()
    docs = db.notifications.find({
        "$or": [
            {"recipient_id":   user_id},
            {"recipient_role": user_role},
        ]
    }).sort("created_at", DESCENDING).limit(limit)
    return _serialize_list(docs)

def get_unread_count(user_id, user_role):
    db = get_db()
    return db.notifications.count_documents({
        "$or": [
            {"recipient_id":   user_id},
            {"recipient_role": user_role},
        ],
        "is_read": False,
    })

def mark_notification_read(notification_id):
    db = get_db()
    try:
        db.notifications.update_one(
            {"_id": ObjectId(notification_id)},
            {"$set": {"is_read": True}}
        )
    except Exception:
        pass

def mark_all_read(user_id, user_role):
    db = get_db()
    db.notifications.update_many(
        {"$or": [
            {"recipient_id":   user_id},
            {"recipient_role": user_role},
        ]},
        {"$set": {"is_read": True}}
    )
