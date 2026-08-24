const CLE_TOKEN = 'alafosa.token'
const CLE_LANGUE = 'alafosa.langue'

export function lireToken() {
  try {
    return localStorage.getItem(CLE_TOKEN)
  } catch {
    return null
  }
}

export function ecrireToken(token) {
  try {
    if (token) localStorage.setItem(CLE_TOKEN, token)
    else localStorage.removeItem(CLE_TOKEN)
  } catch {
  }
}

export function lireLangue() {
  try {
    return localStorage.getItem(CLE_LANGUE) || 'fr'
  } catch {
    return 'fr'
  }
}

export function ecrireLangue(langue) {
  try {
    localStorage.setItem(CLE_LANGUE, langue)
  } catch {
  }
}
