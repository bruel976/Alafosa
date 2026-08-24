import { Link, NavLink, useNavigate } from 'react-router-dom'
import Icon from '../Icon.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useToasts } from '../../context/ToastContext.jsx'
import { initiales, nomComplet } from '../../lib/format.js'
import { ROLES } from '../../lib/statuts.js'

const ITEM_BASE = 'flex items-center px-6 py-3.5'
const ITEM_ACTIF = `${ITEM_BASE} rounded-full transition-all bg-primary text-on-primary shadow-lg`
const ITEM_INACTIF = `${ITEM_BASE} rounded-full text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-all`

const NAV_VENDEUR = [
  { icone: 'dashboard', libelle: 'Dashboard', to: '/vendor/dashboard' },
  { icone: 'inventory_2', libelle: 'Products', to: '/vendor/products' },
  { icone: 'receipt_long', libelle: 'Orders', to: '/vendor/orders' },
  { icone: 'settings', libelle: 'Settings', to: '/vendor/settings' },
]

const NAV_ADMIN = [
  { icone: 'group', libelle: 'Utilisateurs', to: '/admin/users' },
  { icone: 'category', libelle: 'Catégories', to: '/admin/categories' },
  { icone: 'tune', libelle: 'Paramètres', to: '/admin/settings' },
]

export default function AdminSidebar() {
  const { utilisateur, estAdmin, deconnexion } = useAuth()
  const { succes } = useToasts()
  const navigate = useNavigate()

  const items = estAdmin ? NAV_ADMIN : NAV_VENDEUR

  const surDeconnexion = async () => {
    await deconnexion()
    succes('Vous êtes déconnecté.')
    navigate('/connexion')
  }

  return (
    <aside className="fixed left-0 top-0 h-full w-72 bg-surface-container-low shadow-[2px_0_20px_rgba(26,25,24,0.03)] z-50 flex flex-col">
      <Link className="p-8 flex items-center gap-3 border-b border-outline-variant/30 mb-6" to="/">
        <img alt="Alafosa" className="h-8 w-auto" src="/images/logo-alafosa.jpg" />
        <span className="font-headline-sm text-headline-sm text-primary">Alafosa</span>
      </Link>
      <nav className="flex-1 px-4 flex flex-col gap-2">
        {items.map((item) => (
          <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? ITEM_ACTIF : ITEM_INACTIF)}>
            <Icon name={item.icone} className="mr-4" />
            <span className="text-label-md font-label-md">{item.libelle}</span>
          </NavLink>
        ))}
      </nav>
      <div className="p-8 mt-auto flex items-center gap-4 bg-surface-container-high/40">
        <span className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-label-md text-label-md shrink-0">
          {initiales(utilisateur?.nom, utilisateur?.prenom)}
        </span>
        <div className="flex flex-col min-w-0 flex-1">
          <span className="text-label-md font-label-md text-on-surface truncate">{nomComplet(utilisateur) || 'Compte'}</span>
          <span className="text-label-sm font-label-sm text-on-surface-variant">
            {utilisateur?.boutique?.nom_boutique ?? ROLES[utilisateur?.role] ?? 'Back Office'}
          </span>
        </div>
        <button
          className="p-2 rounded-full text-on-surface-variant hover:bg-surface-container hover:text-primary transition-colors"
          onClick={surDeconnexion}
          aria-label="Se déconnecter"
          title="Se déconnecter"
          type="button"
        >
          <Icon name="logout" className="text-[20px]" />
        </button>
      </div>
    </aside>
  )
}
