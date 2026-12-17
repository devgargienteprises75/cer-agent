const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || ''
const API_BASE_URL2 = 'http://localhost:8000/' || ''

export async function saveCerEntry(formData) {
  let response

  try {
    response = await fetch(`${API_BASE_URL}/api/audio/upload-data`, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    })
  } catch {
    throw new Error('Could not reach the server. Check that the backend is running.')
  }

  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(result.details || result.message || 'Could not save this floor entry.')
  }

  return result
}
