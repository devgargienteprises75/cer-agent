import { useState } from 'react'
import Icon from '../components/Icon'
import {
  getFloorForAdmin,
  registerFloorAccount,
  updateFloorAccount,
  verifyAdminKey,
} from '../../infrastructure/adminApi'
import './transcription.css'
import './floor-login.css'
import './admin-page.css'

const floorOptions = [
  { value: '-1', label: 'Basement (-1)' },
  { value: '0', label: 'Ground floor (0)' },
  { value: '1', label: '1st floor' },
  { value: '2', label: '2nd floor' },
  { value: '3', label: '3rd floor' },
]

export default function AdminPage() {
  const [adminKey, setAdminKey] = useState('')
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [mode, setMode] = useState('dashboard')
  const [isRegistering, setIsRegistering] = useState(false)
  const [floorEmail, setFloorEmail] = useState('')
  const [password, setPassword] = useState('')
  const [registerFloorNumber, setRegisterFloorNumber] = useState('1')
  const [staffNames, setStaffNames] = useState('')
  const [editFloorNumber, setEditFloorNumber] = useState('')
  const [floorAccount, setFloorAccount] = useState(null)
  const [staffList, setStaffList] = useState([])
  const [newStaffName, setNewStaffName] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [isLoadingFloor, setIsLoadingFloor] = useState(false)
  const [isSavingEdit, setIsSavingEdit] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleVerify(event) {
    event.preventDefault()
    setError('')
    const normalizedKey = adminKey.trim()
    if (!normalizedKey) {
      setError('Enter the admin secret from the backend .env file.')
      return
    }

    setIsVerifying(true)
    try {
      await verifyAdminKey(normalizedKey)
      setAdminKey(normalizedKey)
      setIsAuthorized(true)
    } catch (verifyError) {
      setError(verifyError.message)
    } finally {
      setIsVerifying(false)
    }
  }

  async function handleRegister(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setIsRegistering(true)
    try {
      const staff = staffNames.split(/\r?\n/).map((name) => name.trim()).filter(Boolean)
      const result = await registerFloorAccount({
        adminKey,
        floorEmail: floorEmail.trim(),
        password,
        floor: registerFloorNumber,
        staffList: staff,
      })
      setSuccess(result.message || 'Floor account registered.')
      setFloorEmail('')
      setPassword('')
      setStaffNames('')
    } catch (registerError) {
      setError(registerError.message)
    } finally {
      setIsRegistering(false)
    }
  }

  async function handleSelectEditFloor(event) {
    const selectedFloor = event.target.value
    setEditFloorNumber(selectedFloor)
    setFloorAccount(null)
    setStaffList([])
    setError('')
    setSuccess('')
    if (!selectedFloor) return

    setIsLoadingFloor(true)
    try {
      const result = await getFloorForAdmin({ adminKey, floor: selectedFloor })
      setFloorAccount(result.account)
      setStaffList(result.account.staffList ?? [])
    } catch (loadError) {
      setError(loadError.message)
    } finally {
      setIsLoadingFloor(false)
    }
  }

  function addStaffMember(event) {
    event.preventDefault()
    const name = newStaffName.trim()
    if (!name) return
    if (staffList.some((existingName) => existingName.toLowerCase() === name.toLowerCase())) {
      setError('That staff member is already in this floor list.')
      return
    }
    if (staffList.length >= 100) {
      setError('A floor can have up to 100 staff names.')
      return
    }

    setError('')
    setStaffList((current) => [...current, name])
    setNewStaffName('')
  }

  async function handleSaveEdit(event) {
    event.preventDefault()
    if (!floorAccount) return

    setError('')
    setSuccess('')
    setIsSavingEdit(true)
    try {
      const result = await updateFloorAccount({
        adminKey,
        floor: editFloorNumber,
        staffList,
        password: newPassword,
      })
      setFloorAccount(result.account)
      setStaffList(result.account.staffList ?? [])
      setNewPassword('')
      setSuccess(result.message || 'Floor account updated.')
    } catch (updateError) {
      setError(updateError.message)
    } finally {
      setIsSavingEdit(false)
    }
  }

  function goToDashboard() {
    setMode('dashboard')
    setError('')
    setSuccess('')
  }

  function leaveAdminPanel() {
    setAdminKey('')
    setIsAuthorized(false)
    setMode('dashboard')
    setError('')
    setSuccess('')
  }

  return (
    <div className="app-shell login-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Vox home">
          <span className="brand-mark"><Icon name="wave" size={19} /></span>
          <span>GGS<span className="brand-dot">.</span></span>
        </a>
        <div className="topbar-meta">
          <span className="topbar-label">ADMINISTRATION</span>
          {isAuthorized && <button className="signout-button" type="button" onClick={leaveAdminPanel}>Lock panel</button>}
        </div>
      </header>

      <main className="login-workspace admin-workspace">
        {!isAuthorized ? (
          <section className="login-card" aria-labelledby="admin-access-title">
            <div className="login-emblem"><Icon name="wave" size={21} /></div>
            <div className="eyebrow"><span className="eyebrow-line" /> RESTRICTED ACCESS</div>
            <h1 id="admin-access-title">Admin access</h1>
            <p className="login-description">Enter the admin secret to manage floor accounts.</p>
            <form className="login-form" onSubmit={handleVerify}>
              <label htmlFor="admin-secret">Admin secret</label>
              <input
                id="admin-secret"
                name="admin-secret"
                type="password"
                autoComplete="off"
                value={adminKey}
                onChange={(event) => setAdminKey(event.target.value)}
                required
              />
              <div className="login-error" role="alert" aria-live="polite">{error}</div>
              <button className="login-submit" type="submit" disabled={isVerifying}>
                {isVerifying ? 'Verifying…' : 'Enter admin panel'}
                {!isVerifying && <span aria-hidden="true">→</span>}
              </button>
            </form>
            <p className="login-help">The secret is checked by the backend and kept in memory for this page only.</p>
          </section>
        ) : mode === 'dashboard' ? (
          <section className="login-card admin-dashboard-card" aria-labelledby="admin-dashboard-title">
            <div className="eyebrow"><span className="eyebrow-line" /> FLOOR MANAGEMENT</div>
            <h1 id="admin-dashboard-title">Admin dashboard</h1>
            <p className="login-description">Choose what you want to manage.</p>
            <div className="admin-dashboard-options">
              <button type="button" className="admin-option" onClick={() => { setMode('register'); setError(''); setSuccess('') }}>
                <span className="admin-option-title">Register floor</span>
                <span className="admin-option-description">Create floor credentials and add its staff list.</span>
                <span className="admin-option-arrow" aria-hidden="true">→</span>
              </button>
              <button type="button" className="admin-option" onClick={() => { setMode('edit'); setError(''); setSuccess('') }}>
                <span className="admin-option-title">Edit floor</span>
                <span className="admin-option-description">Add or remove staff and set a new password.</span>
                <span className="admin-option-arrow" aria-hidden="true">→</span>
              </button>
            </div>
          </section>
        ) : mode === 'register' ? (
          <section className="login-card admin-register-card" aria-labelledby="admin-register-title">
            <button type="button" className="admin-back-button" onClick={goToDashboard}>← Dashboard</button>
            <div className="eyebrow"><span className="eyebrow-line" /> FLOOR MANAGEMENT</div>
            <h1 id="admin-register-title">Register a floor</h1>
            <p className="login-description">Create the floor login and add its staff names.</p>

            <form className="login-form admin-form" onSubmit={handleRegister}>
              <label htmlFor="floor-email">Floor email</label>
              <input id="floor-email" type="email" autoComplete="off" value={floorEmail} onChange={(event) => setFloorEmail(event.target.value)} required />

              <label htmlFor="floor-password">Floor password</label>
              <input id="floor-password" type="password" autoComplete="new-password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} required />

              <label htmlFor="register-floor-number">Floor</label>
              <select id="register-floor-number" className="admin-control" value={registerFloorNumber} onChange={(event) => setRegisterFloorNumber(event.target.value)}>
                {floorOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>

              <label htmlFor="register-floor-staff">Staff names <span className="admin-label-hint">one name per line</span></label>
              <textarea id="register-floor-staff" className="admin-control admin-staff-list" value={staffNames} onChange={(event) => setStaffNames(event.target.value)} placeholder={'Aarav Sharma\nMeera Patel'} />

              <div className="login-error" role="alert" aria-live="polite">{error}</div>
              {success && <div className="admin-success" role="status">{success}</div>}
              <button className="login-submit" type="submit" disabled={isRegistering}>
                {isRegistering ? 'Registering…' : 'Register floor account'}
                {!isRegistering && <span aria-hidden="true">→</span>}
              </button>
            </form>
          </section>
        ) : (
          <section className="login-card admin-register-card" aria-labelledby="admin-edit-title">
            <button type="button" className="admin-back-button" onClick={goToDashboard}>← Dashboard</button>
            <div className="eyebrow"><span className="eyebrow-line" /> FLOOR MANAGEMENT</div>
            <h1 id="admin-edit-title">Edit a floor</h1>
            <p className="login-description">Choose a floor to update its staff list or password.</p>

            <div className="admin-form">
              <label htmlFor="edit-floor-number">Floor</label>
              <select id="edit-floor-number" className="admin-control" value={editFloorNumber} onChange={handleSelectEditFloor}>
                <option value="">Choose a floor</option>
                {floorOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </div>

            {isLoadingFloor && <p className="login-description">Loading floor account…</p>}
            {floorAccount && (
              <form className="login-form admin-form" onSubmit={handleSaveEdit}>
                <p className="admin-account-email">Account: {floorAccount.floorEmail}</p>
                <label>Staff list <span className="admin-label-hint">remove a name or add a new one</span></label>
                <ul className="admin-staff-list-view">
                  {staffList.map((name, index) => (
                    <li key={`${name}-${index}`}>
                      <span>{name}</span>
                      <button type="button" className="admin-remove-staff" aria-label={`Remove ${name}`} onClick={() => setStaffList((current) => current.filter((_, itemIndex) => itemIndex !== index))}>Remove</button>
                    </li>
                  ))}
                  {staffList.length === 0 && <li className="admin-empty-staff">No staff names yet.</li>}
                </ul>

                <div className="admin-add-staff-row">
                  <input aria-label="New staff name" type="text" value={newStaffName} onChange={(event) => setNewStaffName(event.target.value)} placeholder="Enter staff name" />
                  <button type="button" className="admin-add-staff" onClick={addStaffMember}>Add</button>
                </div>

                <label htmlFor="new-floor-password">New password <span className="admin-label-hint">optional; leave blank to keep current</span></label>
                <input id="new-floor-password" type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="At least 8 characters" />

                <div className="login-error" role="alert" aria-live="polite">{error}</div>
                {success && <div className="admin-success" role="status">{success}</div>}
                <button className="login-submit" type="submit" disabled={isSavingEdit || isLoadingFloor}>
                  {isSavingEdit ? 'Saving changes…' : 'Save floor changes'}
                  {!isSavingEdit && <span aria-hidden="true">→</span>}
                </button>
              </form>
            )}
            {!floorAccount && !isLoadingFloor && error && <div className="login-error" role="alert">{error}</div>}
          </section>
        )}
      </main>

      <footer className="page-footer">
        <span>Made for the moments worth remembering.</span>
        <span className="footer-language">ADMIN ACCESS</span>
      </footer>
    </div>
  )
}
