import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Stat({ number, label }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="font-display text-3xl font-semibold text-sage-600">{number}</span>
      <span className="text-sm text-stone-500 text-center">{label}</span>
    </div>
  )
}

function FeatureCard({ icon, title, desc }) {
  return (
    <div className="card card-hover p-6 flex flex-col gap-3">
      <div className="w-11 h-11 rounded-2xl bg-sage-50 border border-sage-200 flex items-center justify-center text-sage-600 text-xl">{icon}</div>
      <div>
        <h3 className="font-display text-lg font-semibold text-stone-800 mb-1">{title}</h3>
        <p className="text-sm text-stone-500 leading-relaxed">{desc}</p>
      </div>
    </div>
  )
}

export default function Landing() {
  const { isAuthenticated, role } = useAuth()
  const dash = role === 'donor' ? '/donor' : role === 'ngo' ? '/ngo' : '/signup'

  return (
    <div className="page-enter">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[450px] rounded-full bg-sage-100/60 blur-3xl"/>
          <div className="absolute bottom-0 right-0 w-64 h-64 rounded-full bg-amber-100/40 blur-3xl"/>
        </div>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-20 pb-24 text-center">
          <div className="inline-flex items-center gap-2 bg-sage-100 text-sage-700 text-xs font-semibold px-4 py-1.5 rounded-full mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-sage-500 animate-pulse-soft"/>
            AI-Powered · Real-Time · Score-Based Matching
          </div>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-stone-900 leading-tight max-w-3xl mx-auto mb-6">
            Every meal saved is a <span className="text-sage-600 italic">life changed.</span>
          </h1>
          <p className="text-lg text-stone-500 max-w-xl mx-auto mb-10 leading-relaxed">
            FoodBridge uses ML to predict food expiry and a score-based algorithm to match donors with the right NGO — intelligently and in real time.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            {isAuthenticated
              ? <Link to={dash} className="btn-primary px-8 py-3.5 text-base">Go to Dashboard →</Link>
              : <>
                  <Link to="/signup" className="btn-primary px-8 py-3.5 text-base">Get Started Free</Link>
                  <Link to="/login"  className="btn-secondary px-8 py-3.5 text-base">Log In</Link>
                </>
            }
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-white border-y border-stone-100">
        <div className="max-w-4xl mx-auto px-4 py-10 grid grid-cols-2 sm:grid-cols-4 gap-8">
          <Stat number="1.3B"  label="Tonnes wasted annually"/>
          <Stat number="828M"  label="People facing hunger"/>
          <Stat number="Score" label="Based NGO matching"/>
          <Stat number="< 2s"  label="Prediction time"/>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
        <div className="text-center mb-12">
          <p className="text-sm font-semibold text-sage-600 uppercase tracking-widest mb-2">How it works</p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-stone-800">Smart redistribution, end-to-end</h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <FeatureCard icon="🛡️" title="Food Safety Check" desc="Rule-based validation instantly rejects unsafe food before any ML processing."/>
          <FeatureCard icon="⏱️" title="Expiry Prediction (ML)" desc="RandomForestRegressor predicts remaining shelf life from storage, temp, and humidity."/>
          <FeatureCard icon="🏆" title="Score-Based NGO Match" desc="Your exact algorithm scores NGOs on availability, food type, expiry, location, and quantity."/>
          <FeatureCard icon="🔔" title="Real-Time Notifications" desc="NGOs are notified instantly when a donor submits. Donors notified when donation is claimed."/>
          <FeatureCard icon="📊" title="Live Database" desc="All data persisted in SQLite — zero mock data. Every submission is real and retrievable."/>
          <FeatureCard icon="📱" title="Responsive UI" desc="Clean card-based dashboards for both donors and NGOs, optimised for mobile and desktop."/>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-sage-50 border-y border-sage-100">
        <div className="max-w-3xl mx-auto px-4 py-20 text-center">
          <h2 className="font-display text-3xl font-semibold text-stone-800 mb-4">Ready to make a difference?</h2>
          <p className="text-stone-500 mb-8">Join as a donor or an NGO and start redistributing surplus food today.</p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link to="/signup" state={{ role:'donor' }} className="btn-amber px-8 py-3.5">Join as Donor</Link>
            <Link to="/signup" state={{ role:'ngo'   }} className="btn-secondary px-8 py-3.5">Join as NGO</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
