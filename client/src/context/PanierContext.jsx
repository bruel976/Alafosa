import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const PanierContext = createContext(null)
const CLE = 'alafosa.panier'

function lireStockage() {
  try {
    const brut = localStorage.getItem(CLE)
    const lignes = brut ? JSON.parse(brut) : []
    return Array.isArray(lignes) ? lignes : []
  } catch {
    return []
  }
}

export function PanierProvider({ children }) {
  const [lignes, setLignes] = useState(lireStockage)

  useEffect(() => {
    try {
      localStorage.setItem(CLE, JSON.stringify(lignes))
    } catch {
    }
  }, [lignes])

  const ajouter = useCallback((produit, quantite = 1) => {
    setLignes((actuelles) => {
      const existante = actuelles.find((l) => l.produit_id === produit.id)
      if (existante) {
        return actuelles.map((l) =>
          l.produit_id === produit.id ? { ...l, quantite: Math.min(l.quantite + quantite, 1000) } : l,
        )
      }
      return [
        ...actuelles,
        {
          produit_id: produit.id,
          quantite,
          apercu: {
            nom: produit.nom,
            prix: produit.prix,
            devise: produit.devise ?? 'MGA',
            photo: produit.photos?.[0] ?? null,
            boutique: produit.boutique?.nom_boutique ?? null,
          },
        },
      ]
    })
  }, [])

  const definirQuantite = useCallback((produitId, quantite) => {
    setLignes((actuelles) =>
      actuelles
        .map((l) => (l.produit_id === produitId ? { ...l, quantite: Math.max(0, Math.min(quantite, 1000)) } : l))
        .filter((l) => l.quantite > 0),
    )
  }, [])

  const retirer = useCallback((produitId) => {
    setLignes((actuelles) => actuelles.filter((l) => l.produit_id !== produitId))
  }, [])

  const vider = useCallback(() => setLignes([]), [])

  const valeur = useMemo(() => {
    const nombreArticles = lignes.reduce((total, l) => total + l.quantite, 0)
    const sousTotal = lignes.reduce((total, l) => total + (l.apercu?.prix ?? 0) * l.quantite, 0)
    return {
      lignes,
      nombreArticles,
      sousTotal,
      estVide: lignes.length === 0,
      ajouter,
      definirQuantite,
      retirer,
      vider,
      versApi: () => lignes.map(({ produit_id, quantite }) => ({ produit_id, quantite })),
      contient: (produitId) => lignes.some((l) => l.produit_id === produitId),
    }
  }, [lignes, ajouter, definirQuantite, retirer, vider])

  return <PanierContext.Provider value={valeur}>{children}</PanierContext.Provider>
}

export function usePanier() {
  const contexte = useContext(PanierContext)
  if (!contexte) throw new Error('usePanier doit être utilisé dans un PanierProvider.')
  return contexte
}
