import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { Chargement, EtatVide } from '../ui/Etats.jsx'
import Bouton from '../ui/Bouton.jsx'
import { ROLES } from '../../lib/statuts.js'

export default function ProtectionRole({ roles }) {
  const { utilisateur, chargement, estConnecte } = useAuth()
  const emplacement = useLocation()

  if (chargement) return <Chargement libelle="Vérification de la session…" className="min-h-screen" />

  if (!estConnecte) {
    const suite = encodeURIComponent(emplacement.pathname + emplacement.search)
    return <Navigate replace to={`/connexion?suite=${suite}`} />
  }

  if (roles && !roles.includes(utilisateur.role)) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <EtatVide
          icone="lock"
          titre="Accès refusé"
          message={`Cet espace est réservé aux comptes ${roles.map((role) => ROLES[role] ?? role).join(' / ')}. Votre compte est ${
            ROLES[utilisateur.role] ?? utilisateur.role
          }.`}
          action={
            <Bouton variante="fantome" icone="arrow_back" onClick={() => window.history.back()} className="mt-2">
              Revenir en arrière
            </Bouton>
          }
        />
      </div>
    )
  }

  return <Outlet />
}
