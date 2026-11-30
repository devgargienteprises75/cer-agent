import { useEffect, useState } from 'react'
import TranscriptionPage from '../presentation/pages/TranscriptionPage'
import FloorLoginPage from '../presentation/pages/FloorLoginPage'
import AdminPage from '../presentation/pages/AdminPage'
import { startPcmCapture, requestMicrophone } from '../infrastructure/browserAudio'
import { createTranscriptionSocket } from '../infrastructure/transcriptionSocket'
import { getFloorSession, logoutFloor } from '../infrastructure/floorAuth'

const audio = { requestMicrophone, startPcmCapture }

export default function App() {
  const isAdminRoute = window.location.pathname.replace(/\/+$/, '') === '/admin'
  const [account, setAccount] = useState(null)
  const [checkingSession, setCheckingSession] = useState(true)

  useEffect(() => {
    if (isAdminRoute) {
      setCheckingSession(false)
      return
    }

    sessionStorage.removeItem('vox.floor-session')
    getFloorSession()
      .then(({ account: currentAccount }) => setAccount(currentAccount))
      .catch(() => setAccount(null))
      .finally(() => setCheckingSession(false))
  }, [isAdminRoute])

  function handleLogin(authResponse) {
    setAccount(authResponse.account)
  }

  async function handleLogout() {
    try {
      await logoutFloor()
    } catch {
      // Clear the local view even if the server is unreachable.
    } finally {
      setAccount(null)
    }
  }

  if (isAdminRoute) return <AdminPage />

  if (checkingSession) {
    return <div className="app-shell session-loading" role="status">Checking floor session…</div>
  }

  if (!account) return <FloorLoginPage onLogin={handleLogin} />

  return (
    <TranscriptionPage
      createSocket={createTranscriptionSocket}
      audio={audio}
      account={account}
      onLogout={handleLogout}
    />
  )
}
