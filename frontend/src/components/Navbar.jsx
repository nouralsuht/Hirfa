import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getUser } from '../api/auth'
import './Navbar.css'

function Navbar() {
  // auth is { user, redirect_to } when someone is logged in, otherwise null
  const [auth, setAuth] = useState(null)

  useEffect(() => {
    getUser()
      .then((data) => setAuth(data))
      .catch(() => setAuth(null))
  }, [])

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="navbar-logo">
          Hirfa
        </Link>

        <nav className="navbar-links">
          <a href="#crafts">Crafts</a>
          <a href="#how-it-works">How it works</a>
          <a href="#teach">Teach</a>
        </nav>

        <div className="navbar-actions">
          {auth ? (
            <Link to={auth.redirect_to} className="btn btn-primary">
              My dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="navbar-login">
                Log in
              </Link>
              <Link to="/register" className="btn btn-primary">
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

export default Navbar
