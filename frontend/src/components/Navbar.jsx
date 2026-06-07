/**
 * Navbar.jsx — updated with NotificationBell
 */
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5 group shrink-0">
      <div className="w-9 h-9 bg-sage-600 rounded-xl flex items-center
                      justify-center shadow-sm group-hover:bg-sage-700
                      transition-colors">
        <svg className="w-5 h-5 text-white" viewBox="0 0 24 24"
             fill="currentColor">
          <path d="M17 8C8 10 5.9 16.17 3.82 21.34L5.71 22l1-2.3
                   A4.49 4.49 0 008 20C19 20 22 3 22 3c-1 2-8 2-8 2
                   7.76-4.34-1-6-1-6s-2 4 2 6-6 3-6 3z"/>
        </svg>
      </div>
      <span className="font-display font-semibold text-xl text-stone-800">
        Food<span className="text-sage-600">Bridge</span>
      </span>
    </Link>
  );
}

function NavLink({ to, children, onClick }) {
  const { pathname } = useLocation();
  const active = pathname === to;
  return (
    <Link to={to} onClick={onClick}
      className={`font-body font-medium text-sm px-3 py-2 rounded-xl
                  transition-all duration-200
                  ${active
                    ? "bg-sage-100 text-sage-700"
                    : "text-stone-600 hover:bg-stone-100 hover:text-stone-800"}`}
    >
      {children}
    </Link>
  );
}

function UserChip({ user }) {
  const initials = user.name
    ? user.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()
    : user.email[0].toUpperCase();
  const cls =
    user.role === "donor"
      ? "bg-amber-100 text-amber-700"
      : "bg-sage-100 text-sage-700";
  return (
    <div className="flex items-center gap-2">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center
                       text-xs font-bold ${cls}`}>
        {initials}
      </div>
      <div className="hidden sm:flex flex-col leading-tight">
        <span className="text-xs font-semibold text-stone-800">{user.name}</span>
        <span className="text-[10px] text-stone-400 capitalize">{user.role}</span>
      </div>
    </div>
  );
}

export default function Navbar() {
  const { isAuthenticated, user, role, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const dashPath = role === "donor" ? "/donor" : role === "ngo" ? "/ngo" : "/";

  function handleLogout() {
    logout();
    setOpen(false);
    navigate("/");
  }

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md
                       border-b border-stone-100">
      <nav className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center
                      justify-between gap-4">
        {/* Logo */}
        <Logo />

        {/* Desktop links */}
        <div className="hidden md:flex items-center gap-1">
          <NavLink to="/">Home</NavLink>
          {isAuthenticated && (
            <NavLink to={dashPath}>Dashboard</NavLink>
          )}
        </div>

        {/* Right controls */}
        <div className="hidden md:flex items-center gap-2">
          {isAuthenticated ? (
            <>
              {/* Notification bell — only when logged in */}
              <NotificationBell />
              <UserChip user={user} />
              <button onClick={handleLogout} className="btn-ghost text-sm">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login"  className="btn-ghost text-sm">Log in</Link>
              <Link to="/signup" className="btn-primary text-sm py-2 px-4">
                Sign up
              </Link>
            </>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          className="md:hidden btn-ghost p-2"
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle menu"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24"
               stroke="currentColor" strokeWidth={2}>
            {open
              ? <path strokeLinecap="round" strokeLinejoin="round"
                      d="M6 18L18 6M6 6l12 12"/>
              : <path strokeLinecap="round" strokeLinejoin="round"
                      d="M4 6h16M4 12h16M4 18h16"/>}
          </svg>
        </button>
      </nav>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden border-t border-stone-100 bg-white
                        animate-slide-down px-4 py-4 flex flex-col gap-2">
          <NavLink to="/" onClick={() => setOpen(false)}>Home</NavLink>
          {isAuthenticated && (
            <NavLink to={dashPath} onClick={() => setOpen(false)}>
              Dashboard
            </NavLink>
          )}
          <div className="h-px bg-stone-100 my-1" />
          {isAuthenticated ? (
            <>
              <div className="px-3 py-2">
                <UserChip user={user} />
              </div>
              <button
                onClick={handleLogout}
                className="btn-ghost text-sm justify-start
                           text-red-500 hover:bg-red-50 hover:text-red-600"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login"  onClick={() => setOpen(false)}
                    className="btn-ghost text-sm justify-start">
                Log in
              </Link>
              <Link to="/signup" onClick={() => setOpen(false)}
                    className="btn-primary text-sm justify-center mt-1">
                Sign up
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}
