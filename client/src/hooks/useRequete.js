import { useCallback, useEffect, useRef, useState } from 'react'

export function useRequete(appel, cles = [], { actif = true } = {}) {
  const [data, setData] = useState(null)
  const [chargement, setChargement] = useState(actif)
  const [erreur, setErreur] = useState(null)
  const [compteur, setCompteur] = useState(0)
  const appelRef = useRef(appel)
  appelRef.current = appel

  useEffect(() => {
    if (!actif) {
      setChargement(false)
      return undefined
    }
    let annule = false
    setChargement(true)
    setErreur(null)
    appelRef
      .current()
      .then((resultat) => {
        if (!annule) setData(resultat)
      })
      .catch((cause) => {
        if (!annule) setErreur(cause)
      })
      .finally(() => {
        if (!annule) setChargement(false)
      })
    return () => {
      annule = true
    }
  }, [...cles, compteur, actif])

  const recharger = useCallback(() => setCompteur((n) => n + 1), [])

  return { data, chargement, erreur, recharger, setData }
}

export function useMutation(appel) {
  const [chargement, setChargement] = useState(false)
  const [erreur, setErreur] = useState(null)

  const executer = useCallback(
    async (...args) => {
      setChargement(true)
      setErreur(null)
      try {
        return await appel(...args)
      } catch (cause) {
        setErreur(cause)
        return null
      } finally {
        setChargement(false)
      }
    },
    [appel],
  )

  return { executer, chargement, erreur, setErreur }
}
