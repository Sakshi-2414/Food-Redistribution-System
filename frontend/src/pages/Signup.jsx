/**
 * Signup.jsx — uses real /auth/signup backend endpoint
 * No urgency field. Contact + location collected at signup.
 */
import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { apiSignup } from '../services/api'
import FormInput from '../components/FormInput'

function validate({ name, email, password, confirmPassword, role }) {
  const e = {}
  if (!name.trim())                        e.name            = 'Full name is required.'
  else if (name.trim().length < 2)         e.name            = 'Name too short.'
  if (!email)                              e.email           = 'Email is required.'
  else if (!/\S+@\S+\.\S+/.test(email))   e.email           = 'Enter a valid email.'
  if (!password)                           e.password        = 'Password is required.'
  else if (password.length < 6)           e.password        = 'Min 6 characters.'
  if (password !== confirmPassword)        e.confirmPassword = 'Passwords do not match.'
  if (!role)                               e.role            = 'Please select your role.'
  return e
}

function RoleCard({ value, selected, onSelect, icon, title, desc }) {
  return (
    <button type="button" onClick={() => onSelect(value)}
      className={`flex-1 flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all
        ${selected ? 'border-sage-500 bg-sage-50 shadow-glow' : 'border-stone-200 bg-white hover:border-stone-300'}`}>
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center
        ${selected ? 'bg-sage-100 text-sage-600' : 'bg-stone-100 text-stone-500'}`}>{icon}</div>
      <div className="text-center">
        <p className={`font-semibold text-sm ${selected ? 'text-sage-700' : 'text-stone-700'}`}>{title}</p>
        <p className="text-xs text-stone-400 mt-0.5">{desc}</p>
      </div>
      {selected && (
        <div className="w-5 h-5 rounded-full bg-sage-600 flex items-center justify-center">
          <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
          </svg>
        </div>
      )}
    </button>
  )
}

export default function Signup() {
  const { login }    = useAuth()
  const navigate     = useNavigate()
  const location     = useLocation()

  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    role: location.state?.role ?? '',
    contact: '', location_: '',
  })
  const [errors,   setErrors]   = useState({})
  const [apiError, setApiError] = useState('')
  const [loading,  setLoading]  = useState(false)

  function handleChange(e) {
    const { name, value } = e.target
    setForm(p => ({ ...p, [name]: value }))
    if (errors[name])  setErrors(p => ({ ...p, [name]: '' }))
    if (apiError)      setApiError('')
  }

  function selectRole(role) {
    setForm(p => ({ ...p, role }))
    if (errors.role) setErrors(p => ({ ...p, role: '' }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validate(form)
    if (Object.keys(errs).length) { setErrors(errs); return }

    setLoading(true)
    try {
      const userData = await apiSignup({
        name:     form.name.trim(),
        email:    form.email.trim().toLowerCase(),
        password: form.password,
        role:     form.role,
        contact:  form.contact,
        location: form.location_,
      })
      login(userData)
      navigate(userData.role === 'donor' ? '/donor' : '/ngo', { replace: true })
    } catch (err) {
      setApiError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const DonorIcon = <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"/></svg>
  const NgoIcon   = <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-2 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md animate-slide-up">
        <div className="card p-8 sm:p-10">

          <div className="text-center mb-8">
            <div className="w-14 h-14 bg-amber-100 rounded-3xl flex items-center justify-center mx-auto mb-4">
              <svg className="w-7 h-7 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"/>
              </svg>
            </div>
            <h1 className="font-display text-2xl font-semibold text-stone-900 mb-1">Create your account</h1>
            <p className="text-sm text-stone-500">Join FoodBridge and start making a difference</p>
          </div>

          {apiError && (
            <div className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-2.5">
              <svg className="w-4 h-4 text-red-500 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd"/>
              </svg>
              <span className="text-sm text-red-600 font-medium">{apiError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">

            {/* Role selector */}
            <div>
              <p className="input-label mb-2">I am joining as <span className="text-red-400">*</span></p>
              <div className="flex gap-3">
                <RoleCard value="donor" selected={form.role === 'donor'} onSelect={selectRole}
                  icon={DonorIcon} title="Donor" desc="I have food to donate"/>
                <RoleCard value="ngo" selected={form.role === 'ngo'} onSelect={selectRole}
                  icon={NgoIcon} title="NGO" desc="We serve people in need"/>
              </div>
              {errors.role && <p className="text-xs text-red-500 mt-1.5">{errors.role}</p>}
            </div>

            <FormInput label="Full name"       name="name"    type="text"
              value={form.name}    onChange={handleChange} placeholder="Priya Sharma"
              error={errors.name}  required />

            <FormInput label="Email address"   name="email"   type="email"
              value={form.email}   onChange={handleChange} placeholder="you@example.com"
              error={errors.email} required />

            {/* Contact + Location */}
            <div className="grid sm:grid-cols-2 gap-4">
              <FormInput label="Contact Number" name="contact" type="text"
                value={form.contact} onChange={handleChange} placeholder="9876543210"
                inputProps={{ maxLength: 15 }}/>
              <FormInput label="City / Location" name="location_" type="text"
                value={form.location_} onChange={handleChange} placeholder="e.g. Ahmedabad"/>
            </div>

            <FormInput label="Password"        name="password" type="password"
              value={form.password} onChange={handleChange} placeholder="Min. 6 characters"
              error={errors.password} required />
            <FormInput label="Confirm password" name="confirmPassword" type="password"
              value={form.confirmPassword} onChange={handleChange} placeholder="Re-enter password"
              error={errors.confirmPassword} required />

            <button type="submit" disabled={loading} className="btn-primary w-full py-3.5 mt-1">
              {loading
                ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Creating account…</>
                : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-sm text-stone-500 mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-sage-600 font-semibold hover:text-sage-700">Log in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
