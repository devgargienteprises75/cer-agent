const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || ''

export async function loginFloor({ emailId, password }) {
  let response

  try {
    response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emailId, password }),
    })
  } catch {
    throw new Error('Could not reach the server. Check that the backend is running.')
  }

  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(result.message || 'Sign-in failed. Check your email ID and password.')
  }
  if (!result.account) {
    throw new Error('The server returned an incomplete sign-in response.')
  }

  return result
}

export async function getFloorSession() {
  const response = await fetch(`${API_BASE_URL}/api/auth/session`, {
    credentials: 'include',
  })
  if (!response.ok) throw new Error('No active floor session')
  return response.json()
}

export async function logoutFloor() {
  await fetch(`${API_BASE_URL}/api/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  })
}
