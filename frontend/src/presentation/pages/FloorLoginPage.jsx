import { useState } from 'react'
import Icon from '../components/Icon'
import { loginFloor } from '../../infrastructure/floorAuth'
import './transcription.css'
import './floor-login.css'

export default function FloorLoginPage({ onLogin }) {
  const [emailId, setEmailId] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const session = await loginFloor({ emailId: emailId.trim(), password })
      onLogin(session)
    } catch (loginError) {
      setError(loginError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="app-shell login-shell">
      <header className="topbar">
        <a className="brand" href="#login" aria-label="Vox home">
          <span className="brand-mark"><Icon name="wave" size={19} /></span>
          <span>vox<span className="brand-dot">.</span></span>
        </a>
        <span className="topbar-label">FLOOR STAFF ACCESS</span>
      </header>

      <main className="login-workspace" id="login">
        <section className="login-card" aria-labelledby="login-title">
          <div className="login-emblem"><Icon name="wave" size={21} /></div>
          <div className="eyebrow"><span className="eyebrow-line" /> SECURE FLOOR ACCESS</div>
          <h1 id="login-title">Welcome back</h1>
          <p className="login-description">Sign in with the email ID and password assigned to your floor.</p>

          <form className="login-form" onSubmit={handleSubmit}>
            <label htmlFor="emailId">Floor email ID</label>
            <input
              id="emailId"
              name="emailId"
              type="email"
              autoComplete="username"
              placeholder="floor@example.com"
              value={emailId}
              onChange={(event) => setEmailId(event.target.value)}
              required
            />

            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />

            <div className="login-error" role="alert" aria-live="polite">{error}</div>
            <button className="login-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in…' : 'Sign in'}
              {!isSubmitting && <span aria-hidden="true">→</span>}
            </button>
          </form>
          <p className="login-help">Your floor administrator provides your sign-in details.</p>
        </section>
      </main>

      <footer className="page-footer">
        <span>Made for the moments worth remembering.</span>
        <span className="footer-language">PRIVATE FLOOR ACCESS</span>
      </footer>
    </div>
  )
}
