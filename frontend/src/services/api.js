const DEFAULT_API_BASE_URL = 'http://localhost:5000'

const API_BASE_URL = (import.meta.env?.VITE_API_URL || DEFAULT_API_BASE_URL).replace(/\/+$/, '')

const buildQueryString = (params = {}) => {
  const searchParams = new URLSearchParams()

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) return
    const str = String(value).trim()
    if (!str || str === 'All') return
    searchParams.set(key, str)
  })

  const qs = searchParams.toString()
  return qs ? `?${qs}` : ''
}

const requestJson = async (path, options = {}) => {
  const url = `${API_BASE_URL}${path}`
  let response

  try {
    response = await fetch(url, {
      method: 'GET',
      ...options,
      headers: {
        Accept: 'application/json',
        ...(options.headers || {}),
      },
    })
  } catch (err) {
    if (err.name === 'AbortError') {
      throw err
    }
    const networkError = new Error(
      'Unable to reach the MatchDay server. Please verify the backend is running.'
    )
    networkError.isNetworkError = true
    throw networkError
  }

  let payload
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) {
    const message =
      payload?.message || `Request failed with status ${response.status}`
    const apiError = new Error(message)
    apiError.status = response.status
    apiError.code = payload?.error || 'RequestError'
    throw apiError
  }

  return payload
}

export const getMatches = (params = {}, options = {}) => {
  const queryString = buildQueryString(params)
  return requestJson(`/api/matches${queryString}`, options)
}

export const getMatchById = (id, options = {}) => {
  if (!id) {
    return Promise.reject(new Error('Match ID is required.'))
  }
  return requestJson(`/api/matches/${encodeURIComponent(id)}`, options)
}

export const getHealth = (options = {}) => {
  return requestJson('/api/health', options)
}

export { API_BASE_URL }
