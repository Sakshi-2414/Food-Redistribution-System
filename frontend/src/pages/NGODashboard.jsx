/**
 * NGODashboard.jsx  (v2 – MongoDB, real data, donor detail modal)
 * ---------------------------------------------------------------
 * • Contact Number field, no urgency
 * • All donations from real MongoDB — zero mock data
 * • Click donor card → full detail modal
 * • Filter tabs: All / Available / Claimed
 * • Match score badge from backend
 */
import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import { getDonations, claimDonation, saveNgoRequirements, getMyRequirements } from '../services/api'
import FormInput from '../components/FormInput'
import { ToastContainer, useToast } from '../components/Toast'

/* ── Time ago ─────────────────────────────────────────────────────── */
function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1)  return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

/* ── Expiry colour ────────────────────────────────────────────────── */
function expiryColor(h) {
  if (!h || h <= 0) return 'text-red-600'
  if (h < 6)  return 'text-red-500'
  if (h < 24) return 'text-amber-600'
  return 'text-sage-600'
}

/* ════════════════════════════════════════════════════════════════════
   DONOR DETAIL MODAL
════════════════════════════════════════════════════════════════════ */
function DonorModal({ donation, onClose, onClaim }) {
  const [claiming, setClaiming] = useState(false)

  async function handleClaim() {
    setClaiming(true)
    await onClaim(donation.id)
    setClaiming(false)
  }

  const isClaimed = donation.status === 'claimed'

  return (
    /* Backdrop */
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
         onClick={onClose}>
      <div className="absolute inset-0 bg-stone-900/50 backdrop-blur-sm"/>

      {/* Card */}
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-lg
                      animate-slide-up max-h-[90vh] overflow-y-auto"
           onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-stone-100">
          <div>
            <h2 className="font-display text-xl font-semibold text-stone-900">Donor Details</h2>
            <p className="text-xs text-stone-400 mt-0.5">Donation #{donation.id?.slice(-6)}</p>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200
                       flex items-center justify-center transition-colors">
            <svg className="w-4 h-4 text-stone-600" fill="none" viewBox="0 0 24 24"
                 stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <div className="px-6 py-5 flex flex-col gap-5">

          {/* Donor info */}
          <div className="bg-stone-50 rounded-2xl p-4 flex flex-col gap-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400 mb-1">
              Donor Information
            </h3>
            <InfoRow icon="👤" label="Name"    value={donation.donor_name}    />
            <InfoRow icon="📞" label="Contact" value={donation.donor_contact || '—'} />
            <InfoRow icon="📍" label="Location"value={donation.donor_location || '—'} />
            <InfoRow icon="🕐" label="Posted"  value={timeAgo(donation.created_at)} />
          </div>

          {/* Food details */}
          <div className="bg-sage-50 rounded-2xl p-4 flex flex-col gap-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400 mb-1">
              Food Details
            </h3>
            <InfoRow icon="🍽️" label="Category" value={donation.food_category}   />
            <InfoRow icon="🥘" label="Food Type" value={donation.food_type}       />
            <InfoRow icon="📦" label="Storage"   value={donation.storage_type}    />
            <InfoRow icon="⚖️" label="Quantity"  value={`${donation.quantity_kg} kg`} />
            <InfoRow icon="🕑" label="Prep Time" value={`${donation.hours_since_prep}h ago`} />
            <InfoRow icon="🌡️" label="Temp"      value={`${donation.temperature_c}°C`} />
          </div>

          {/* Expiry + Safety */}
          <div className={`rounded-2xl p-4 flex flex-col gap-2
            ${donation.safety_status === 'safe' ? 'bg-amber-50' : 'bg-red-50'}`}>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400 mb-1">
              ML Prediction
            </h3>
            <div className="flex items-center justify-between">
              <span className="text-sm text-stone-600">Predicted Expiry</span>
              <span className={`text-lg font-display font-semibold ${expiryColor(donation.expiry_hours)}`}>
                {donation.expiry_hours != null ? `${donation.expiry_hours}h left` : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-stone-600">Safety</span>
              <span className={`text-sm font-semibold
                ${donation.safety_status === 'safe' ? 'text-sage-700' : 'text-red-700'}`}>
                {donation.safety_status === 'safe' ? '✅ Safe' : '❌ Unsafe'}
              </span>
            </div>
            {donation.safety_message && (
              <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                {donation.safety_message}
              </p>
            )}
          </div>

          {/* Action */}
          {isClaimed ? (
            <div className="flex items-center justify-center gap-2 py-3
                            bg-stone-100 rounded-2xl text-stone-500 text-sm font-medium">
              <svg className="w-4 h-4 text-sage-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
              </svg>
              This donation has been claimed
            </div>
          ) : (
            <button onClick={handleClaim} disabled={claiming}
              className="btn-primary w-full py-3.5">
              {claiming
                ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Claiming…</>
                : '✓ Claim This Donation'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function InfoRow({ icon, label, value }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="flex items-center gap-2 text-sm text-stone-500">
        <span>{icon}</span>{label}
      </span>
      <span className="text-sm font-medium text-stone-800 text-right max-w-[60%] truncate">
        {value}
      </span>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════════
   DONATION FEED CARD  (compact — click to open modal)
════════════════════════════════════════════════════════════════════ */
function DonationCard({ donation, onClick }) {
  const isClaimed = donation.status === 'claimed'
  const score     = donation.match_score

  return (
    <div onClick={onClick}
      className={`card card-hover cursor-pointer border transition-all
        ${isClaimed ? 'opacity-60' : 'hover:border-sage-300'}`}>

      {/* Score badge */}
      {score != null && !isClaimed && (
        <div className="flex justify-end mb-2">
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full
            ${score >= 15 ? 'bg-sage-100 text-sage-700'
            : score >= 8  ? 'bg-amber-100 text-amber-700'
                          : 'bg-stone-100 text-stone-500'}`}>
            Score {score}
          </span>
        </div>
      )}

      {/* Top row */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <p className="font-semibold text-stone-800">{donation.donor_name}</p>
          <p className="text-xs text-stone-400 mt-0.5 flex items-center gap-1">
            📍 {donation.donor_location || 'Unknown'} · {timeAgo(donation.created_at)}
          </p>
        </div>
        <span className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full
          ${isClaimed ? 'bg-stone-100 text-stone-400' : 'bg-sage-100 text-sage-700'}`}>
          {isClaimed ? 'Claimed' : 'Available'}
        </span>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2 text-center mb-3">
        <div className="bg-stone-50 rounded-xl p-2">
          <p className="font-semibold text-xs text-stone-700 truncate">{donation.food_category}</p>
          <p className="text-[10px] text-stone-400">Category</p>
        </div>
        <div className="bg-stone-50 rounded-xl p-2">
          <p className="font-semibold text-xs text-stone-700">{donation.quantity_kg} kg</p>
          <p className="text-[10px] text-stone-400">Quantity</p>
        </div>
        <div className="bg-stone-50 rounded-xl p-2">
          <p className={`font-semibold text-xs ${expiryColor(donation.expiry_hours)}`}>
            {donation.expiry_hours != null ? `${donation.expiry_hours}h` : '—'}
          </p>
          <p className="text-[10px] text-stone-400">Expiry</p>
        </div>
      </div>

      {/* CTA hint */}
      {!isClaimed && (
        <p className="text-xs text-sage-600 font-medium text-center">
          Tap to view details &amp; claim →
        </p>
      )}
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
════════════════════════════════════════════════════════════════════ */
function validateReq(f) {
  const e = {}
  if (!f.food_category)                         e.food_category   = 'Select a food category.'
  if (!f.quantity_needed || f.quantity_needed <= 0) e.quantity_needed = 'Enter a valid quantity.'
  if (!f.ngo_location.trim())                   e.ngo_location    = 'Location is required.'
  return e
}

export default function NGODashboard() {
  const { user }                       = useAuth()
  const { toasts, toast, removeToast } = useToast()

  /* Requirements form */
  const [req, setReq]         = useState({ food_category:'', quantity_needed:'', ngo_location: user?.location??'', ngo_contact: user?.contact??'' })
  const [reqErrors, setReqErrors] = useState({})
  const [reqLoading, setReqLoading] = useState(false)
  const [reqSaved,  setReqSaved]  = useState(false)

  /* Donation feed */
  const [donations,  setDonations]  = useState([])
  const [feedLoad,   setFeedLoad]   = useState(true)
  const [filter,     setFilter]     = useState('all')
  const [selected,   setSelected]   = useState(null)   // open modal

  /* Load requirements on mount */
  useEffect(() => {
    getMyRequirements().then(data => {
      if (data.requirement) {
        const r = data.requirement
        setReq({ food_category: r.food_category||'', quantity_needed: r.quantity_needed||'', ngo_location: r.ngo_location||user?.location||'', ngo_contact: r.ngo_contact||user?.contact||'' })
        setReqSaved(true)
      }
    }).catch(() => {})
  }, [])

  /* Load donations */
  const loadDonations = useCallback(async () => {
    setFeedLoad(true)
    try {
      const data = await getDonations()
      setDonations(data.donations ?? [])
    } catch { setDonations([]) }
    finally   { setFeedLoad(false) }
  }, [])

  useEffect(() => { loadDonations() }, [loadDonations])

  function handleReqChange(e) {
    const { name, value } = e.target
    setReq(p => ({ ...p, [name]: value }))
    if (reqErrors[name]) setReqErrors(p => ({ ...p, [name]: '' }))
  }

  async function handleReqSubmit(e) {
    e.preventDefault()
    const errs = validateReq(req)
    if (Object.keys(errs).length) { setReqErrors(errs); return }

    setReqLoading(true)
    try {
      await saveNgoRequirements({
        food_category:   req.food_category,
        quantity_needed: parseFloat(req.quantity_needed),
        ngo_location:    req.ngo_location,
        ngo_contact:     req.ngo_contact,
      })
      setReqSaved(true)
      toast.success('Requirements saved! Donors notified.')
    } catch (err) {
      toast.error(err.message ?? 'Failed to save requirements.')
    } finally { setReqLoading(false) }
  }

  async function handleClaim(id) {
    try {
      await claimDonation(id)
      setDonations(prev => prev.map(d => d.id === id ? { ...d, status: 'claimed' } : d))
      setSelected(prev => prev?.id === id ? { ...prev, status: 'claimed' } : prev)
      toast.success('Donation claimed! Donor has been notified.')
    } catch (err) {
      toast.error(err.message ?? 'Claim failed.')
    }
  }

  const filtered = donations.filter(d =>
    filter === 'all'       ? true :
    filter === 'available' ? d.status === 'available' :
    filter === 'claimed'   ? d.status === 'claimed' : true
  )

  const availCount  = donations.filter(d => d.status === 'available').length
  const claimedCount= donations.filter(d => d.status === 'claimed').length

  return (
    <>
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* Donor detail modal */}
      {selected && (
        <DonorModal
          donation={selected}
          onClose={() => setSelected(null)}
          onClaim={handleClaim}
        />
      )}

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 page-enter">

        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-wrap items-center gap-3 mb-2">
            <h1 className="font-display text-3xl font-semibold text-stone-900">NGO Dashboard</h1>
            <span className="badge-safe">NGO</span>
          </div>
          <p className="text-stone-500">
            Welcome, <strong>{user?.name}</strong>. Manage requirements and claim incoming donations.
          </p>
        </div>

        {/* Stats strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          {[
            { label:'Available',     value: availCount,                  icon:'📦', color:'text-sage-600'  },
            { label:'Claimed',       value: claimedCount,                icon:'✅', color:'text-stone-500' },
            { label:'Urgent (< 6h)', value: donations.filter(d=>d.expiry_hours<6&&d.status==='available').length, icon:'⚠️', color:'text-red-500' },
            { label:'Total Listed',  value: donations.length,            icon:'📋', color:'text-amber-600' },
          ].map(s => (
            <div key={s.label} className="card p-4">
              <div className="flex items-center gap-2.5">
                <span className="text-xl">{s.icon}</span>
                <div>
                  <p className={`font-display text-xl font-semibold ${s.color}`}>{s.value}</p>
                  <p className="text-xs text-stone-400">{s.label}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-5 gap-6">

          {/* ── Requirements form (2 cols) ─────────────────────── */}
          <div className="lg:col-span-2">
            <div className="card sticky top-24">
              <div className="flex items-center gap-2 mb-1">
                <h2 className="section-title">Your Requirements</h2>
                {reqSaved && <div className="w-2 h-2 rounded-full bg-sage-500 animate-pulse-soft"/>}
              </div>
              <p className="text-sm text-stone-500 mb-5">Tell us what you need — donors will be notified.</p>

              <form onSubmit={handleReqSubmit} noValidate className="flex flex-col gap-4">

                <div className="grid sm:grid-cols-2 lg:grid-cols-1 gap-4">
                  <FormInput label="Contact Number" name="ngo_contact" type="text"
                    value={req.ngo_contact} onChange={handleReqChange}
                    placeholder="9876543210" inputProps={{ maxLength:15 }} />
                  <FormInput label="Your Location / City" name="ngo_location" type="text"
                    value={req.ngo_location} onChange={handleReqChange}
                    placeholder="e.g. Mumbai" error={reqErrors.ngo_location} required />
                </div>

                <FormInput label="Food Category Needed" name="food_category" type="select"
                  value={req.food_category} onChange={handleReqChange}
                  placeholder="Select category…" error={reqErrors.food_category} required
                  options={[
                    { value:'Cooked Meal',    label:'🍲 Cooked Meal'    },
                    { value:'Raw Vegetables', label:'🥬 Raw Vegetables'  },
                    { value:'Raw Fruits',     label:'🍎 Raw Fruits'      },
                    { value:'Packaged Food',  label:'📦 Packaged Food'   },
                    { value:'Dairy Products', label:'🥛 Dairy Products'  },
                    { value:'Bakery Items',   label:'🍞 Bakery Items'    },
                    { value:'Any',            label:'🍽️  Any type'       },
                  ]} />

                <FormInput label="Quantity Needed (kg)" name="quantity_needed" type="number"
                  value={req.quantity_needed} onChange={handleReqChange}
                  placeholder="e.g. 20" error={reqErrors.quantity_needed} required
                  inputProps={{ min:1, step:1 }} />

                <button type="submit" disabled={reqLoading} className="btn-primary w-full py-3">
                  {reqLoading
                    ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Saving…</>
                    : reqSaved ? '✓ Update Requirements' : 'Save Requirements'}
                </button>
              </form>

              {reqSaved && (
                <div className="mt-4 p-4 bg-sage-50 border border-sage-200 rounded-2xl animate-fade-in">
                  <p className="text-xs font-semibold text-sage-700 mb-2 uppercase tracking-wider">Active Requirements</p>
                  <div className="flex flex-col gap-1 text-sm text-stone-600">
                    <span>🍽️ {req.food_category}</span>
                    <span>⚖️ {req.quantity_needed} kg needed</span>
                    <span>📍 {req.ngo_location}</span>
                    {req.ngo_contact && <span>📞 {req.ngo_contact}</span>}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ── Donation feed (3 cols) ─────────────────────────── */}
          <div className="lg:col-span-3">

            {/* Filter + refresh */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="section-title">Incoming Donations</h2>
              <div className="flex items-center gap-2">
                <div className="flex gap-1 bg-stone-100 rounded-xl p-1">
                  {['all','available','claimed'].map(f => (
                    <button key={f} onClick={() => setFilter(f)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all
                        ${filter === f ? 'bg-white text-stone-800 shadow-sm' : 'text-stone-500 hover:text-stone-700'}`}>
                      {f}
                      {f === 'available' && availCount > 0 && (
                        <span className="ml-1 bg-sage-100 text-sage-700 text-[10px] px-1.5 py-0.5 rounded-full">
                          {availCount}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
                <button onClick={loadDonations} disabled={feedLoad} className="btn-ghost p-2">
                  <svg className={`w-4 h-4 ${feedLoad ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                  </svg>
                </button>
              </div>
            </div>

            {/* Feed */}
            {feedLoad ? (
              <div className="grid sm:grid-cols-2 gap-4">
                {[1,2,3,4].map(i => (
                  <div key={i} className="card h-44 animate-pulse-soft bg-stone-50"/>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="card flex flex-col items-center justify-center py-16 text-center gap-3 border-dashed">
                <span className="text-4xl">📭</span>
                <div>
                  <p className="font-semibold text-stone-600">No donations here</p>
                  <p className="text-sm text-stone-400 mt-0.5">
                    {filter === 'claimed' ? "You haven't claimed any donations yet." : "Check back soon — new donations appear in real time."}
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {filtered.map(d => (
                  <DonationCard key={d.id} donation={d} onClick={() => setSelected(d)} />
                ))}
              </div>
            )}

            <p className="text-xs text-stone-400 text-center mt-6">
              Click any card to view full donor details and claim the donation.
            </p>
          </div>
        </div>
      </div>
    </>
  )
}
