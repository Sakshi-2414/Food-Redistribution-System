/**
 * Login.jsx — uses real /auth/login backend endpoint
 */
import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { apiLogin } from '../services/api'
import FormInput from '../components/FormInput'

function validate({ email, password }) {
  const e = {}
  if (!email)                           e.email    = 'Email is required.'
  else if (!/\S+@\S+\.\S+/.test(email)) e.email    = 'Enter a valid email.'
  if (!password)                        e.password = 'Password is required.'
  else if (password.length < 6)         e.password = 'Min 6 characters.'
  return e
}

export default function Login() {
  const { login }    = useAuth()
  const navigate     = useNavigate()
  const location     = useLocation()
  const from         = location.state?.from?.pathname ?? null

  const [form,     setForm]     = useState({ email: '', password: '' })
  const [errors,   setErrors]   = useState({})
  const [apiError, setApiError] = useState('')
  const [loading,  setLoading]  = useState(false)

  function handleChange(e) {
    const { name, value } = e.target
    setForm(p => ({ ...p, [name]: value }))
    if (errors[name])  setErrors(p => ({ ...p, [name]: '' }))
    if (apiError)      setApiError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validate(form)
    if (Object.keys(errs).length) { setErrors(errs); return }

    setLoading(true)
    try {
      const userData = await apiLogin(form)
      login(userData)
      if (from) return navigate(from, { replace: true })
      navigate(userData.role === 'donor' ? '/donor' : '/ngo', { replace: true })
    } catch (err) {
      setApiError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md animate-slide-up">
        <div className="card p-8 sm:p-10">

          <div className="text-center mb-8">
            <div className="w-14 h-14 bg-sage-100 rounded-3xl flex items-center justify-center mx-auto mb-4">
              <svg className="w-7 h-7 text-sage-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
              </svg>
            </div>
            <h1 className="font-display text-2xl font-semibold text-stone-900 mb-1">Welcome back</h1>
            <p className="text-sm text-stone-500">Log in to your FoodBridge account</p>
          </div>

          {apiError && (
            <div className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-2.5 animate-fade-in">
              <svg className="w-4 h-4 text-red-500 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd"/>
              </svg>
              <span className="text-sm text-red-600 font-medium">{apiError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
            <FormInput label="Email address" name="email" type="email"
              value={form.email} onChange={handleChange}
              placeholder="you@example.com" error={errors.email} required />
            <FormInput label="Password" name="password" type="password"
              value={form.password} onChange={handleChange}
              placeholder="••••••••" error={errors.password} required />
            <button type="submit" disabled={loading} className="btn-primary w-full py-3.5 mt-1">
              {loading
                ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Logging in…</>
                : 'Log In'}
            </button>
          </form>

          <p className="text-center text-sm text-stone-500 mt-6">
            Don't have an account?{' '}
            <Link to="/signup" className="text-sage-600 font-semibold hover:text-sage-700">Sign up free</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
