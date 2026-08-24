import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { ecrireLangue, lireLangue } from '../api/session.js'

const PreferencesContext = createContext(null)
const CLE_FAVORIS = 'alafosa.favoris'

function lireFavoris() {
  try {
    const brut = localStorage.getItem(CLE_FAVORIS)
    const ids = brut ? JSON.parse(brut) : []
    return Array.isArray(ids) ? ids : []
  } catch {
    return []
  }
}

export function PreferencesProvider({ children }) {
  const [langue, setLangue] = useState(lireLangue)
  const [favoris, setFavoris] = useState(lireFavoris)

  useEffect(() => {
    ecrireLangue(langue)
    document.documentElement.setAttribute('lang', langue)
  }, [langue])

  useEffect(() => {
    try {
      localStorage.setItem(CLE_FAVORIS, JSON.stringify(favoris))
    } catch {
    }
  }, [favoris])

  const basculerFavori = useCallback((produitId) => {
    setFavoris((actuels) =>
      actuels.includes(produitId) ? actuels.filter((id) => id !== produitId) : [...actuels, produitId],
    )
  }, [])

  const valeur = useMemo(
    () => ({
      langue,
      definirLangue: setLangue,
      favoris,
      estFavori: (produitId) => favoris.includes(produitId),
      basculerFavori,
      nombreFavoris: favoris.length,
    }),
    [langue, favoris, basculerFavori],
  )

  return <PreferencesContext.Provider value={valeur}>{children}</PreferencesContext.Provider>
}

export function usePreferences() {
  const contexte = useContext(PreferencesContext)
  if (!contexte) throw new Error('usePreferences doit être utilisé dans un PreferencesProvider.')
  return contexte
}
