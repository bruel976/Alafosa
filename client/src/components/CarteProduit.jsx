import { Link } from 'react-router-dom'
import Icon from './Icon.jsx'
import { formatMontant } from '../lib/format.js'
import { usePanier } from '../context/PanierContext.jsx'
import { usePreferences } from '../context/PreferencesContext.jsx'
import { useToasts } from '../context/ToastContext.jsx'

const PLACEHOLDER = '/images/product-panier-raphia.jpg'

export default function CarteProduit({ produit }) {
  const { ajouter } = usePanier()
  const { estFavori, basculerFavori } = usePreferences()
  const { succes, info } = useToasts()
  const favori = estFavori(produit.id)
  const epuise = !produit.disponible || produit.stock === 0

  const ajouterAuPanier = (evenement) => {
    evenement.preventDefault()
    evenement.stopPropagation()
    if (epuise) {
      info(`« ${produit.nom} » est épuisé.`)
      return
    }
    ajouter(produit)
    succes(`« ${produit.nom} » ajouté au panier.`)
  }

  return (
    <article className="flex flex-col group">
      <Link to={`/produits/${produit.id}`} className="block">
        <div className="relative w-full aspect-[4/5] rounded-2xl overflow-hidden mb-4 bg-surface-container shadow-sm group-hover:shadow-md transition-all duration-300">
          <img
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
            alt={produit.nom}
            src={produit.photos?.[0] || PLACEHOLDER}
          />
          {epuise && (
            <div className="absolute top-4 left-4 bg-error-container text-on-error-container px-3 py-1 rounded-full text-label-sm font-label-sm shadow-sm">
              Épuisé
            </div>
          )}
          {!epuise && produit.stock <= 5 && (
            <div className="absolute top-4 left-4 bg-tertiary text-on-tertiary px-3 py-1 rounded-full text-label-sm font-label-sm shadow-sm">
              Derniers exemplaires
            </div>
          )}
          <button
            type="button"
            aria-label={favori ? 'Retirer des favoris' : 'Ajouter aux favoris'}
            onClick={(evenement) => {
              evenement.preventDefault()
              evenement.stopPropagation()
              basculerFavori(produit.id)
            }}
            className={`absolute top-4 right-4 w-10 h-10 rounded-full bg-surface/80 backdrop-blur flex items-center justify-center ${
              favori ? 'text-primary hover:bg-surface' : 'text-on-surface hover:text-primary hover:bg-surface'
            } transition-colors shadow-sm`}
          >
            <Icon name={favori ? 'favorite' : 'favorite_border'} className="text-[20px]" filled={favori} />
          </button>
          <div className="absolute bottom-4 left-4 right-4 translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
            <button
              type="button"
              onClick={ajouterAuPanier}
              disabled={epuise}
              className="w-full bg-primary text-on-primary py-3 rounded-full font-label-md text-label-md shadow-md flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Icon name="shopping_bag" className="text-[18px]" /> {epuise ? 'Indisponible' : 'Ajouter au panier'}
            </button>
          </div>
        </div>
      </Link>
      <div className="flex justify-between items-start gap-4">
        <div>
          <span className="text-label-sm font-label-sm text-on-surface-variant uppercase tracking-wider mb-1 block">
            {produit.categorie?.nom ?? '—'}
          </span>
          <h3 className="text-headline-sm font-headline-sm text-on-surface leading-tight mb-2 group-hover:text-primary transition-colors">
            <Link to={`/produits/${produit.id}`}>{produit.nom}</Link>
          </h3>
          <div className="flex items-center gap-1 text-on-surface-variant">
            <Icon name="storefront" className="text-[16px] text-tertiary" />
            <span className="text-label-sm font-label-sm">{produit.boutique?.nom_boutique ?? '—'}</span>
          </div>
        </div>
        <span className="text-headline-sm font-headline-sm text-on-surface whitespace-nowrap">
          {formatMontant(produit.prix, produit.devise)}
        </span>
      </div>
    </article>
  )
}

export function LigneProduit({ produit }) {
  const { ajouter } = usePanier()
  const { succes } = useToasts()
  const epuise = !produit.disponible || produit.stock === 0

  return (
    <article className="flex items-center gap-6 bg-surface-container-lowest rounded-2xl p-4 shadow-sm border border-outline-variant/20">
      <Link to={`/produits/${produit.id}`} className="w-24 h-24 rounded-xl overflow-hidden bg-surface-container shrink-0">
        <img className="w-full h-full object-cover" alt={produit.nom} src={produit.photos?.[0] || PLACEHOLDER} />
      </Link>
      <div className="flex-1 min-w-0">
        <span className="text-label-sm font-label-sm text-on-surface-variant uppercase tracking-wider">
          {produit.categorie?.nom ?? '—'}
        </span>
        <h3 className="text-headline-sm font-headline-sm text-on-surface truncate">
          <Link to={`/produits/${produit.id}`}>{produit.nom}</Link>
        </h3>
        <p className="font-body-md text-body-md text-on-surface-variant truncate">{produit.description}</p>
      </div>
      <div className="flex flex-col items-end gap-2 shrink-0">
        <span className="text-headline-sm font-headline-sm text-on-surface whitespace-nowrap">
          {formatMontant(produit.prix, produit.devise)}
        </span>
        <button
          type="button"
          disabled={epuise}
          onClick={() => {
            ajouter(produit)
            succes(`« ${produit.nom} » ajouté au panier.`)
          }}
          className="px-4 py-2 rounded-full bg-primary text-on-primary font-label-sm text-label-sm flex items-center gap-2 disabled:opacity-60"
        >
          <Icon name="shopping_bag" className="text-[16px]" />
          {epuise ? 'Épuisé' : 'Ajouter'}
        </button>
      </div>
    </article>
  )
}
