/**
 * DonorDashboard.jsx  (v2 – MongoDB, no humidity field)
 * -------------------------------------------------------
 * • Contact Number + Location  ✓
 * • Humidity field removed      ✓
 * • No urgency field            ✓
 * • All data real (MongoDB)     ✓
 * • Submission history live     ✓
 */
import { useState, useEffect, useCallback } from 'react'
import { useAuth }                          from '../context/AuthContext'
import { createDonation, getMyDonations }  from '../services/api'
import FormInput                            from '../components/FormInput'
import { ToastContainer, useToast }        from '../components/Toast'

/* ── Validation ─────────────────────────────────────────────────────── */
function validate(f) {
  const e = {}
  if (!f.food_category)                         e.food_category   = 'Select a food category.'
  if (!f.food_type.trim())                       e.food_type       = 'Enter the food type.'
  if (!f.storage_type)                           e.storage_type    = 'Select storage condition.'
  if (!f.quantity_kg || parseFloat(f.quantity_kg) <= 0) e.quantity_kg = 'Enter a valid quantity.'
  if (f.hours_since_prep === '' || parseFloat(f.hours_since_prep) < 0)
                                                 e.hours_since_prep= 'Enter valid hours (≥ 0).'
  if (!f.donor_location.trim())                  e.donor_location  = 'Location is required.'
  return e
}

/* ── Expiry colour ──────────────────────────────────────────────────── */
function expiryColor(h) {
  if (!h || h <= 0) return 'text-red-600'
  if (h < 6)        return 'text-red-500'
  if (h < 24)       return 'text-amber-600'
  return 'text-sage-600'
}

/* ── History card ───────────────────────────────────────────────────── */
function HistoryCard({ d }) {
  const safe = d.safety_status === 'safe'
  return (
    <div className={`card p-4 animate-fade-in ${!safe ? 'border-red-200 bg-red-50' : ''}`}>
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div>
          <p className="font-semibold text-stone-800">{d.food_category} — {d.food_type}</p>
          <p className="text-xs text-stone-400 mt-0.5">
            {new Date(d.created_at).toLocaleString()}
          </p>
        </div>
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full
          ${d.status === 'claimed' ? 'bg-stone-100 text-stone-500' : 'bg-sage-100 text-sage-700'}`}>
          {d.status === 'claimed' ? '✓ Claimed' : 'Available'}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center mb-2">
        <div className="bg-stone-50 rounded-xl p-2">
          <p className="font-semibold text-sm text-stone-700">{d.quantity_kg} kg</p>
          <p className="text-[10px] text-stone-400">Quantity</p>
        </div>
        <div className="bg-stone-50 rounded-xl p-2">
          <p className={`font-semibold text-sm ${expiryColor(d.expiry_hours)}`}>
            {d.expiry_hours != null ? `${d.expiry_hours}h` : '—'}
          </p>
          <p className="text-[10px] text-stone-400">Expiry Left</p>
        </div>
        <div className="bg-stone-50 rounded-xl p-2">
          <p className="font-semibold text-sm text-stone-700">{d.storage_type}</p>
          <p className="text-[10px] text-stone-400">Storage</p>
        </div>
      </div>
      {!safe && (
        <p className="text-xs text-red-600 font-medium mt-1">⚠️ {d.safety_message}</p>
      )}
      {d.donor_location && (
        <p className="text-xs text-stone-400 mt-1">📍 {d.donor_location}</p>
      )}
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════════ */
export default function DonorDashboard() {
  const { user }                       = useAuth()
  const { toasts, toast, removeToast } = useToast()

  const [form, setForm] = useState({
    food_category:    '',
    food_type:        '',
    storage_type:     '',
    quantity_kg:      '',
    temperature_c:    '25',
    hours_since_prep: '',
    donor_location:   user?.location ?? '',
    donor_contact:    user?.contact  ?? '',
  })
  const [errors,   setErrors]   = useState({})
  const [loading,  setLoading]  = useState(false)
  const [result,   setResult]   = useState(null)
  const [history,  setHistory]  = useState([])
  const [histLoad, setHistLoad] = useState(true)

  /* load history */
  const loadHistory = useCallback(async () => {
    setHistLoad(true)
    try {
      const data = await getMyDonations()
      setHistory(data.donations ?? [])
    } catch { setHistory([]) }
    finally   { setHistLoad(false) }
  }, [])

  useEffect(() => { loadHistory() }, [loadHistory])

  function handleChange(e) {
    const { name, value } = e.target
    setForm(p => ({ ...p, [name]: value }))
    if (errors[name]) setErrors(p => ({ ...p, [name]: '' }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validate(form)
    if (Object.keys(errs).length) { setErrors(errs); return }

    setLoading(true); setResult(null)
    try {
      const data = await createDonation({
        food_category:    form.food_category,
        food_type:        form.food_type,
        storage_type:     form.storage_type,
        quantity_kg:      parseFloat(form.quantity_kg),
        temperature_c:    parseFloat(form.temperature_c),
        hours_since_prep: parseFloat(form.hours_since_prep),
        donor_location:   form.donor_location,
        donor_contact:    form.donor_contact,
      })
      setResult(data)
      toast.success(data.safety?.is_safe
        ? 'Submitted! NGOs notified.' : 'Food flagged unsafe — not listed.')
      loadHistory()
    } catch (err) {
      toast.error(err.message ?? 'Submission failed.')
    } finally { setLoading(false) }
  }

  function handleReset() {
    setForm({ food_category:'', food_type:'', storage_type:'',
              quantity_kg:'', temperature_c:'25', hours_since_prep:'',
              donor_location: user?.location ?? '', donor_contact: user?.contact ?? '' })
    setErrors({}); setResult(null)
  }

  const isSafe = result?.safety?.is_safe ?? null

  return (
    <>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 page-enter">

        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-wrap items-center gap-3 mb-2">
            <h1 className="font-display text-3xl font-semibold text-stone-900">Donor Dashboard</h1>
            <span className="badge-amber">Donor</span>
          </div>
          <p className="text-stone-500">
            Welcome, <strong>{user?.name}</strong>. Submit food details to connect with nearby NGOs.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">

          {/* ── FORM ─────────────────────────────────────────────── */}
          <div className="card">
            <h2 className="section-title mb-1">Submit Food Details</h2>
            <p className="text-sm text-stone-500 mb-6">Fields marked <span className="text-red-400">*</span> are required.</p>

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">

              {/* Contact + Location */}
              <div className="grid sm:grid-cols-2 gap-4">
                <FormInput label="Contact Number" name="donor_contact" type="text"
                  value={form.donor_contact} onChange={handleChange}
                  placeholder="9876543210" inputProps={{ maxLength: 15 }} />
                <FormInput label="Your Location / City" name="donor_location" type="text"
                  value={form.donor_location} onChange={handleChange}
                  placeholder="e.g. Mumbai" error={errors.donor_location} required />
              </div>

              {/* Food Category + Type */}
              <div className="grid sm:grid-cols-2 gap-4">
                <FormInput label="Food Category" name="food_category" type="select"
                  value={form.food_category} onChange={handleChange}
                  placeholder="Select category…" error={errors.food_category} required
                  options={[
                    { value:'Cooked Meal',    label:'🍲 Cooked Meal'    },
                    { value:'Raw Vegetables', label:'🥬 Raw Vegetables'  },
                    { value:'Raw Fruits',     label:'🍎 Raw Fruits'      },
                    { value:'Packaged Food',  label:'📦 Packaged Food'   },
                    { value:'Dairy Products', label:'🥛 Dairy Products'  },
                    { value:'Bakery Items',   label:'🍞 Bakery Items'    },
                  ]} />
                <FormInput label="Food Type (specific)" name="food_type" type="text"
                  value={form.food_type} onChange={handleChange}
                  placeholder="e.g. Rice and Curry" error={errors.food_type} required />
              </div>

              {/* Storage + Quantity */}
              <div className="grid sm:grid-cols-2 gap-4">
                <FormInput label="Storage Condition" name="storage_type" type="select"
                  value={form.storage_type} onChange={handleChange}
                  placeholder="Select storage…" error={errors.storage_type} required
                  options={[
                    { value:'Open Air',     label:'🌬️ Open Air'     },
                    { value:'Refrigerated', label:'🧊 Refrigerated'  },
                    { value:'Frozen',       label:'❄️ Frozen'        },
                  ]} />
                <FormInput label="Quantity (kg)" name="quantity_kg" type="number"
                  value={form.quantity_kg} onChange={handleChange}
                  placeholder="e.g. 15" error={errors.quantity_kg} required
                  inputProps={{ min:0.1, step:0.1 }} />
              </div>

              {/* Hours since prep */}
              <FormInput label="Hours Since Preparation" name="hours_since_prep" type="number"
                value={form.hours_since_prep} onChange={handleChange}
                placeholder="e.g. 2" error={errors.hours_since_prep} required
                inputProps={{ min:0, step:0.5 }}
                hint="How many hours ago was this food prepared or packed?" />

              {/* Temperature only (humidity removed) */}
              <FormInput label="Temperature (°C)" name="temperature_c" type="number"
                value={form.temperature_c} onChange={handleChange}
                placeholder="e.g. 25" error={errors.temperature_c}
                inputProps={{ min:-20, max:60, step:0.5 }}
                hint="Ambient storage temperature" />

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={loading} className="btn-primary flex-1 py-3.5">
                  {loading
                    ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Submitting…</>
                    : <><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z"/>
                      </svg>Submit &amp; Predict Expiry</>}
                </button>
                {result && <button type="button" onClick={handleReset} className="btn-ghost px-4">Reset</button>}
              </div>
            </form>
          </div>

          {/* ── RESULTS ──────────────────────────────────────────── */}
          <div className="flex flex-col gap-5">

            {!result && !loading && (
              <div className="card flex flex-col items-center justify-center py-16 text-center gap-4 border-dashed">
                <div className="w-16 h-16 rounded-3xl bg-stone-100 flex items-center justify-center">
                  <svg className="w-8 h-8 text-stone-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
                  </svg>
                </div>
                <div>
                  <p className="font-semibold text-stone-600">Results appear here</p>
                  <p className="text-sm text-stone-400 mt-0.5">Fill the form and submit to run AI analysis.</p>
                </div>
              </div>
            )}

            {loading && (
              <div className="card flex flex-col gap-4 animate-pulse-soft">
                <div className="h-6 w-32 bg-stone-100 rounded-xl"/>
                <div className="h-28 bg-stone-50 rounded-2xl"/>
                <div className="h-16 bg-stone-50 rounded-2xl"/>
              </div>
            )}

            {result && !loading && (
              <div className="card animate-slide-up">
                <h3 className="section-title mb-5">AI Analysis Result</h3>

                {/* Safety */}
                <div className={`p-4 rounded-2xl mb-4 ${isSafe ? 'bg-sage-50 border border-sage-200' : 'bg-red-50 border border-red-200'}`}>
                  <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">Safety Status</p>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-2xl">{isSafe ? '✅' : '❌'}</span>
                    <span className={`font-display text-lg font-semibold ${isSafe ? 'text-sage-700' : 'text-red-700'}`}>
                      {isSafe ? 'Safe to Donate' : 'Unsafe — Rejected'}
                    </span>
                  </div>
                  <p className="text-xs text-stone-500 leading-relaxed">{result.safety?.message}</p>
                </div>

                {/* Expiry */}
                {isSafe && result.expiry_hours != null && (
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 mb-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                      Predicted Shelf Life (ML Model)
                    </p>
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-4xl font-semibold text-amber-700">
                        {result.expiry_hours.toFixed(1)}
                      </span>
                      <span className="text-stone-500">hours remaining</span>
                    </div>
                    {result.expiry_hours >= 24 && (
                      <p className="text-xs text-amber-600 mt-1">≈ {(result.expiry_hours / 24).toFixed(1)} days</p>
                    )}
                  </div>
                )}

                {isSafe && (
                  <div className="flex items-center gap-2.5 p-3 bg-sage-50 border border-sage-200 rounded-2xl text-sm text-sage-700">
                    <span>🔔</span> All registered NGOs have been notified of your donation.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ── SUBMISSION HISTORY ────────────────────────────────── */}
        <div className="mt-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title">My Submissions</h2>
            <button onClick={loadHistory} disabled={histLoad} className="btn-ghost text-sm gap-1.5">
              {histLoad
                ? <div className="w-3.5 h-3.5 border-2 border-stone-300 border-t-stone-600 rounded-full animate-spin"/>
                : <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                  </svg>}
              Refresh
            </button>
          </div>

          {histLoad ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1,2,3].map(i => <div key={i} className="card h-36 animate-pulse-soft bg-stone-50"/>)}
            </div>
          ) : history.length === 0 ? (
            <div className="card py-12 text-center text-stone-400 border-dashed">
              <span className="text-3xl block mb-2">📭</span>
              No submissions yet — submit your first donation above!
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {history.map(d => <HistoryCard key={d.id} d={d} />)}
            </div>
          )}
        </div>

      </div>
    </>
  )
}
