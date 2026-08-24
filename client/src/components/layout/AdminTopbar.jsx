import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Icon from '../Icon.jsx'
import { api } from '../../api/index.js'
import { useRequete } from '../../hooks/useRequete.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { formatNombre } from '../../lib/format.js'

function Alertes({ estAdmin }) {
  const [ouvert, setOuvert] = useState(false)
  const conteneur = useRef(null)

  const { data, chargement } = useRequete(
    () => (estAdmin ? api.admin.utilisateurs({ actif: false, per_page: 5 }) : api.boutiques.statistiques()),
    [estAdmin],
  )

  useEffect(() => {
    if (!ouvert) return undefined
    const surClic = (evenement) => {
      if (!conteneur.current?.contains(evenement.target)) setOuvert(false)
    }
    document.addEventListener('mousedown', surClic)
    return () => document.removeEventListener('mousedown', surClic)
  }, [ouvert])

  const alertes = []
  if (estAdmin && data?.meta?.total) {
    alertes.push({
      icone: 'person_off',
      titre: `${formatNombre(data.meta.total)} compte(s) désactivé(s)`,
      detail: 'À réactiver ou à examiner dans la gestion des utilisateurs.',
      to: '/admin/users?actif=false',
    })
  }
  if (!estAdmin && data?.data) {
    const epuises = data.data.catalogue?.produits_epuises ?? 0
    if (epuises > 0) {
      alertes.push({
        icone: 'production_quantity_limits',
        titre: `${formatNombre(epuises)} produit(s) épuisé(s)`,
        detail: 'Réapprovisionnez votre stock pour rester visible au catalogue.',
        to: '/vendor/products',
      })
    }
    const enAttente = data.data.commandes_par_statut?.en_attente ?? 0
    if (enAttente > 0) {
      alertes.push({
        icone: 'hourglass_top',
        titre: `${formatNombre(enAttente)} commande(s) en attente`,
        detail: 'À confirmer depuis le suivi des commandes.',
        to: '/vendor/orders',
      })
    }
  }

  return (
    <div className="relative" ref={conteneur}>
      <button
        className="relative p-2 text-on-surface-variant hover:text-primary transition-colors"
        onClick={() => setOuvert((etat) => !etat)}
        aria-label="Alertes"
        aria-expanded={ouvert}
        type="button"
      >
        <Icon name="notifications" />
        {alertes.length > 0 && <span className="absolute top-1 right-1 w-2 h-2 bg-primary rounded-full"></span>}
      </button>
      {ouvert && (
        <div className="absolute right-0 mt-2 w-80 z-50 rounded-xl bg-surface-container-lowest border border-outline-variant/30 shadow-[0px_12px_32px_rgba(26,25,24,0.12)] overflow-hidden">
          <div className="px-4 py-3 border-b border-outline-variant/30">
            <p className="font-label-md text-label-md text-on-surface uppercase tracking-wider">Alertes</p>
          </div>
          {chargement && <p className="px-4 py-4 font-body-md text-body-md text-on-surface-variant">Chargement…</p>}
          {!chargement && alertes.length === 0 && (
            <p className="px-4 py-4 font-body-md text-body-md text-on-surface-variant">Rien à signaler pour le moment.</p>
          )}
          {alertes.map((alerte) => (
            <Link
              key={alerte.titre}
              to={alerte.to}
              onClick={() => setOuvert(false)}
              className="flex items-start gap-3 px-4 py-3 hover:bg-surface-container transition-colors"
            >
              <span className="w-9 h-9 rounded-full bg-primary-container/20 text-primary flex items-center justify-center shrink-0">
                <Icon name={alerte.icone} className="text-[18px]" />
              </span>
              <span className="flex flex-col">
                <span className="font-label-md text-label-md text-on-surface">{alerte.titre}</span>
                <span className="font-label-sm text-label-sm text-on-surface-variant">{alerte.detail}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

export default function AdminTopbar() {
  const { estAdmin } = useAuth()
  const navigate = useNavigate()
  const [recherche, setRecherche] = useState('')

  const soumettre = (evenement) => {
    evenement.preventDefault()
    const terme = recherche.trim()
    if (!terme) return
    navigate(
      estAdmin
        ? `/admin/users?q=${encodeURIComponent(terme)}`
        : `/vendor/products?q=${encodeURIComponent(terme)}`,
    )
  }

  return (
    <header className="fixed top-0 left-72 right-0 h-20 bg-surface/80 backdrop-blur-md z-40 px-8 flex items-center justify-between shadow-[0_1px_8px_rgba(26,25,24,0.04)]">
      <div className="flex items-center gap-4">
        <span className="text-label-md font-label-md text-on-surface-variant uppercase tracking-widest">Admin Portal</span>
        <Link
          className="text-label-sm font-label-sm text-primary hover:text-primary-container transition-colors flex items-center gap-1"
          to="/"
        >
          <Icon name="storefront" className="text-[16px]" />
          Voir la boutique
        </Link>
      </div>
      <div className="flex items-center gap-6">
        <form
          className="flex items-center bg-surface-container rounded-full px-4 py-2 border border-outline-variant/30"
          onSubmit={soumettre}
          role="search"
        >
          <button type="submit" aria-label="Rechercher" className="material-symbols-outlined text-on-surface-variant mr-2">
            search
          </button>
          <input
            className="bg-transparent border-none focus:outline-none text-body-md w-48"
            placeholder="Quick search..."
            type="search"
            value={recherche}
            onChange={(evenement) => setRecherche(evenement.target.value)}
          />
        </form>
        <Alertes estAdmin={estAdmin} />
      </div>
    </header>
  )
}
