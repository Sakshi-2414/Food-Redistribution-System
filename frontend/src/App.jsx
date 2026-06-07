import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Navbar         from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import Landing        from './pages/Landing'
import Login          from './pages/Login'
import Signup         from './pages/Signup'
import DonorDashboard from './pages/DonorDashboard'
import NGODashboard   from './pages/NGODashboard'

function NotFound() {
  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center px-4 text-center gap-4">
      <span className="text-7xl">🍽️</span>
      <h1 className="font-display text-4xl font-semibold text-stone-800">404 – Page not found</h1>
      <a href="/" className="btn-primary mt-2">Go home</a>
    </div>
  )
}

function PublicRoute({ children }) {
  const { isAuthenticated, role, loading } = useAuth()
  if (loading) return null
  if (isAuthenticated) return <Navigate to={role === 'donor' ? '/donor' : '/ngo'} replace/>
  return children
}

function Layout({ children }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar/>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-stone-100 bg-white">
        <div className="max-w-6xl mx-auto px-4 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-400">
          <span>© {new Date().getFullYear()} FoodBridge v2 – AI Food Redistribution</span>
          <span>React · Tailwind · Flask · scikit-learn · MongoDB</span>
        </div>
      </footer>
    </div>
  )
}

function AppRoutes() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Landing/>}/>
        <Route path="/login"  element={<PublicRoute><Login/></PublicRoute>}/>
        <Route path="/signup" element={<PublicRoute><Signup/></PublicRoute>}/>
        <Route path="/donor"  element={<ProtectedRoute requiredRole="donor"><DonorDashboard/></ProtectedRoute>}/>
        <Route path="/ngo"    element={<ProtectedRoute requiredRole="ngo"><NGODashboard/></ProtectedRoute>}/>
        <Route path="*"       element={<NotFound/>}/>
      </Routes>
    </Layout>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes/>
      </AuthProvider>
    </BrowserRouter>
  )
}
