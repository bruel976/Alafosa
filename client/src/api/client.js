import { ApiError, ReseauError } from './erreurs.js'
import { lireLangue, lireToken } from './session.js'

const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000/api').replace(/\/$/, '')

function serialiser(valeur) {
  if (typeof valeur === 'boolean') return valeur ? '1' : '0'
  return String(valeur)
}

function construireUrl(chemin, params) {
  const url = new URL(BASE_URL + chemin, window.location.origin)
  Object.entries(params || {}).forEach(([cle, valeur]) => {
    if (valeur === undefined || valeur === null || valeur === '') return
    if (Array.isArray(valeur)) valeur.forEach((v) => url.searchParams.append(`${cle}[]`, serialiser(v)))
    else url.searchParams.set(cle, serialiser(valeur))
  })
  return url.toString()
}

export async function requete(methode, chemin, { params, body, signal } = {}) {
  const entetes = {
    Accept: 'application/json',
    'Accept-Language': lireLangue(),
  }
  if (body !== undefined) entetes['Content-Type'] = 'application/json'

  const token = lireToken()
  if (token) entetes.Authorization = `Bearer ${token}`

  let reponse
  try {
    reponse = await fetch(construireUrl(chemin, params), {
      method: methode,
      headers: entetes,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (cause) {
    if (cause?.name === 'AbortError') throw cause
    throw new ReseauError(cause)
  }

  if (reponse.status === 204) return null

  let charge = null
  const type = reponse.headers.get('content-type') || ''
  if (type.includes('application/json')) {
    charge = await reponse.json().catch(() => null)
  }

  if (!reponse.ok) throw new ApiError(reponse.status, charge || {})

  return charge
}

export const http = {
  get: (chemin, params, options) => requete('GET', chemin, { params, ...options }),
  post: (chemin, body, options) => requete('POST', chemin, { body, ...options }),
  put: (chemin, body, options) => requete('PUT', chemin, { body, ...options }),
  patch: (chemin, body, options) => requete('PATCH', chemin, { body, ...options }),
  delete: (chemin, options) => requete('DELETE', chemin, options),
}
