import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../Icon.jsx'
import MenuUtilisateur from './MenuUtilisateur.jsx'
import { api } from '../../api/index.js'
import { useRequete } from '../../hooks/useRequete.js'
import { usePanier } from '../../context/PanierContext.jsx'
import { usePreferences } from '../../context/PreferencesContext.jsx'

export default function StorefrontHeader() {
  const navigate = useNavigate()
  const [parametresUrl] = useSearchParams()
  const [recherche, setRecherche] = useState(parametresUrl.get('q') ?? '')
  const { nombreArticles } = usePanier()
  const { langue, definirLangue, nombreFavoris } = usePreferences()

  const { data: categories } = useRequete(() => api.categories.liste({ per_page: 100 }), [])
  const rubriques = (categories?.data ?? []).slice(0, 4)

  const soumettreRecherche = (evenement) => {
    evenement.preventDefault()
    const parametres = new URLSearchParams()
    if (recherche.trim()) parametres.set('q', recherche.trim())
    navigate({ pathname: '/catalogue', search: parametres.toString() })
  }

  return (
    <header className="fixed top-0 w-full z-50 bg-surface/90 backdrop-blur-md shadow-[0_1px_8px_rgba(26,25,24,0.05)]">
      <div className="h-20 max-w-container-max mx-auto px-margin-mobile lg:px-margin-desktop flex items-center justify-between gap-gutter">
        <Link className="flex items-center gap-4" to="/">
          <img alt="Alafosa Logo" className="h-8 w-auto object-contain" src="/images/logo-alafosa.jpg" />
          <span className="font-headline-sm text-headline-sm text-primary">Alafosa</span>
        </Link>
        <form className="flex-1 max-w-xl mx-8 relative hidden md:block" onSubmit={soumettreRecherche} role="search">
          <input
            className="w-full bg-surface-container-low border-none rounded-full py-2 px-12 text-body-md focus:ring-1 focus:ring-primary"
            placeholder="Search Madagascar's finest..."
            type="search"
            value={recherche}
            onChange={(evenement) => setRecherche(evenement.target.value)}
          />
          <button
            className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary transition-colors"
            type="submit"
            aria-label="Rechercher"
          >
            search
          </button>
        </form>
        <nav className="hidden lg:flex items-center gap-6">
          {rubriques.map((categorie) => (
            <Link
              key={categorie.id}
              className="text-label-md font-label-md text-on-surface-variant hover:text-primary transition-colors uppercase"
              to={`/catalogue?categorie_id=${categorie.id}`}
            >
              {categorie.nom}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-4 ml-auto">
          <div className="hidden md:flex items-center gap-2 mr-2">
            <button
              className={`text-label-sm font-label-sm transition-colors ${
                langue === 'en' ? 'text-on-surface font-bold' : 'text-on-surface-variant hover:text-on-surface'
              }`}
              onClick={() => definirLangue('en')}
              type="button"
            >
              EN
            </button>
            <span className="text-on-surface-variant/50">|</span>
            <button
              className={`text-label-sm font-label-sm transition-colors ${
                langue === 'fr' ? 'text-on-surface font-bold' : 'text-on-surface-variant hover:text-on-surface'
              }`}
              onClick={() => definirLangue('fr')}
              type="button"
            >
              FR
            </button>
          </div>
          <Link
            className="p-2 text-on-surface-variant hover:text-primary transition-colors relative"
            to="/catalogue?favoris=1"
            aria-label="Mes favoris"
          >
            <Icon name="favorite" filled={nombreFavoris > 0} />
            {nombreFavoris > 0 && (
              <span className="absolute top-0 right-0 min-w-4 h-4 px-1 rounded-full bg-primary text-on-primary text-[10px] font-label-sm flex items-center justify-center">
                {nombreFavoris}
              </span>
            )}
          </Link>
          <Link className="p-2 text-on-surface-variant hover:text-primary transition-colors relative" to="/panier" aria-label="Mon panier">
            <Icon name="shopping_bag" />
            {nombreArticles > 0 && (
              <span className="absolute top-0 right-0 min-w-4 h-4 px-1 rounded-full bg-primary text-on-primary text-[10px] font-label-sm flex items-center justify-center">
                {nombreArticles}
              </span>
            )}
          </Link>
          <MenuUtilisateur />
        </div>
      </div>
    </header>
  )
}
