const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || ''

async function readResponse(response, defaultMessage) {
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.message || defaultMessage)
  return result
}

export async function verifyAdminKey(adminKey) {
  let response
  try {
    response = await fetch(`${API_BASE_URL}/api/auth/admin/verify`, {
      method: 'POST',
      headers: { 'x-admin-key': adminKey },
    })
  } catch {
    throw new Error('Could not reach the server. Check that the backend is running.')
  }

  return readResponse(response, 'Admin verification failed.')
}

export async function registerFloorAccount({ adminKey, floorEmail, password, floor, staffList }) {
  let response
  try {
    response = await fetch(`${API_BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-key': adminKey,
      },
      body: JSON.stringify({ floorEmail, password, floor, staffList }),
    })
  } catch {
    throw new Error('Could not reach the server. Check that the backend is running.')
  }

  return readResponse(response, 'Could not register the floor account.')
}

export async function getFloorForAdmin({ adminKey, floor }) {
  let response
  try {
    response = await fetch(`${API_BASE_URL}/api/auth/floors/${encodeURIComponent(floor)}`, {
      headers: { 'x-admin-key': adminKey },
    })
  } catch {
    throw new Error('Could not reach the server. Check that the backend is running.')
  }

  return readResponse(response, 'Could not load the floor account.')
}

export async function updateFloorAccount({ adminKey, floor, staffList, password }) {
  const body = { staffList }
  if (password) body.password = password

  let response
  try {
    response = await fetch(`${API_BASE_URL}/api/auth/floors/${encodeURIComponent(floor)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-key': adminKey,
      },
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error('Could not reach the server. Check that the backend is running.')
  }

  return readResponse(response, 'Could not update the floor account.')
}
