import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../api/index.js'
import { ecrireToken, lireToken } from '../api/session.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [utilisateur, setUtilisateur] = useState(null)
  const [chargement, setChargement] = useState(Boolean(lireToken()))

  useEffect(() => {
    if (!lireToken()) return
    let annule = false
    api.auth
      .moi()
      .then((reponse) => {
        if (!annule) setUtilisateur(reponse.utilisateur)
      })
      .catch(() => {
        ecrireToken(null)
        if (!annule) setUtilisateur(null)
      })
      .finally(() => {
        if (!annule) setChargement(false)
      })
    return () => {
      annule = true
    }
  }, [])

  const connexion = useCallback(async (identifiants) => {
    const reponse = await api.auth.connexion(identifiants)
    ecrireToken(reponse.token)
    setUtilisateur(reponse.utilisateur)
    return reponse.utilisateur
  }, [])

  const inscription = useCallback(async (donnees) => {
    const reponse = await api.auth.inscription(donnees)
    ecrireToken(reponse.token)
    setUtilisateur(reponse.utilisateur)
    return reponse.utilisateur
  }, [])

  const deconnexion = useCallback(async () => {
    try {
      await api.auth.deconnexion()
    } finally {
      ecrireToken(null)
      setUtilisateur(null)
    }
  }, [])

  const rafraichir = useCallback(async () => {
    const reponse = await api.auth.moi()
    setUtilisateur(reponse.utilisateur)
    return reponse.utilisateur
  }, [])

  const valeur = useMemo(
    () => ({
      utilisateur,
      chargement,
      connexion,
      inscription,
      deconnexion,
      rafraichir,
      estConnecte: Boolean(utilisateur),
      estClient: utilisateur?.role === 'client',
      estVendeur: utilisateur?.role === 'vendeur',
      estAdmin: utilisateur?.role === 'administrateur',
    }),
    [utilisateur, chargement, connexion, inscription, deconnexion, rafraichir],
  )

  return <AuthContext.Provider value={valeur}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const contexte = useContext(AuthContext)
  if (!contexte) throw new Error('useAuth doit être utilisé dans un AuthProvider.')
  return contexte
}
