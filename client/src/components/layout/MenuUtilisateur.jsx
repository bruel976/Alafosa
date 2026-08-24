import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Icon from '../Icon.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useToasts } from '../../context/ToastContext.jsx'
import { initiales, nomComplet } from '../../lib/format.js'
import { ROLES } from '../../lib/statuts.js'

export default function MenuUtilisateur() {
  const { utilisateur, estConnecte, estVendeur, estAdmin, estClient, deconnexion } = useAuth()
  const { succes } = useToasts()
  const navigate = useNavigate()
  const [ouvert, setOuvert] = useState(false)
  const conteneur = useRef(null)

  useEffect(() => {
    if (!ouvert) return undefined
    const surClic = (evenement) => {
      if (!conteneur.current?.contains(evenement.target)) setOuvert(false)
    }
    document.addEventListener('mousedown', surClic)
    return () => document.removeEventListener('mousedown', surClic)
  }, [ouvert])

  const surDeconnexion = async () => {
    setOuvert(false)
    await deconnexion()
    succes('Vous êtes déconnecté.')
    navigate('/')
  }

  const liens = [
    estClient && { to: '/mes-commandes', libelle: 'Mes commandes', icone: 'receipt_long' },
    estVendeur && { to: '/vendor/dashboard', libelle: 'Espace vendeur', icone: 'dashboard' },
    estAdmin && { to: '/admin/users', libelle: 'Administration', icone: 'admin_panel_settings' },
  ].filter(Boolean)

  return (
    <div className="relative" ref={conteneur}>
      <button
        className="p-1 border border-outline-variant rounded-full flex items-center justify-center"
        onClick={() => setOuvert((etat) => !etat)}
        aria-haspopup="menu"
        aria-expanded={ouvert}
        aria-label={estConnecte ? nomComplet(utilisateur) : 'Compte'}
        type="button"
      >
        {estConnecte ? (
          <span className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-label-md text-label-md">
            {initiales(utilisateur.nom, utilisateur.prenom)}
          </span>
        ) : (
          <img alt="Profil" className="w-8 h-8 rounded-full object-cover" src="/images/avatar-admin.jpg" />
        )}
      </button>

      {ouvert && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-64 z-50 rounded-xl bg-surface-container-lowest border border-outline-variant/30 shadow-[0px_12px_32px_rgba(26,25,24,0.12)] py-2"
        >
          {estConnecte ? (
            <>
              <div className="px-4 py-3 border-b border-outline-variant/30">
                <p className="font-label-md text-label-md text-on-surface">{nomComplet(utilisateur)}</p>
                <p className="font-label-sm text-label-sm text-on-surface-variant">{utilisateur.email}</p>
                <p className="font-label-sm text-label-sm text-primary mt-1 uppercase tracking-wider">
                  {ROLES[utilisateur.role] ?? utilisateur.role}
                </p>
              </div>
              {liens.map((lien) => (
                <Link
                  key={lien.to}
                  to={lien.to}
                  role="menuitem"
                  onClick={() => setOuvert(false)}
                  className="w-full px-4 py-2.5 font-body-md text-body-md text-on-surface hover:bg-surface-container flex items-center gap-3 transition-colors"
                >
                  <Icon name={lien.icone} className="text-[18px]" />
                  {lien.libelle}
                </Link>
              ))}
              <button
                role="menuitem"
                type="button"
                onClick={surDeconnexion}
                className="w-full text-left px-4 py-2.5 font-body-md text-body-md text-error hover:bg-error-container/40 flex items-center gap-3 transition-colors"
              >
                <Icon name="logout" className="text-[18px]" />
                Se déconnecter
              </button>
            </>
          ) : (
            <>
              <Link
                to="/connexion"
                role="menuitem"
                onClick={() => setOuvert(false)}
                className="w-full px-4 py-2.5 font-body-md text-body-md text-on-surface hover:bg-surface-container flex items-center gap-3 transition-colors"
              >
                <Icon name="login" className="text-[18px]" />
                Se connecter
              </Link>
              <Link
                to="/inscription"
                role="menuitem"
                onClick={() => setOuvert(false)}
                className="w-full px-4 py-2.5 font-body-md text-body-md text-on-surface hover:bg-surface-container flex items-center gap-3 transition-colors"
              >
                <Icon name="person_add" className="text-[18px]" />
                Créer un compte
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  )
}
