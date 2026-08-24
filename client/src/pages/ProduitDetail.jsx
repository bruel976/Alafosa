import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import Bouton from '../components/ui/Bouton.jsx'
import Badge from '../components/ui/Badge.jsx'
import { Chargement, EtatErreur } from '../components/ui/Etats.jsx'
import SeparateurLamba from '../components/ui/SeparateurLamba.jsx'
import { api } from '../api/index.js'
import { useRequete } from '../hooks/useRequete.js'
import { usePanier } from '../context/PanierContext.jsx'
import { usePreferences } from '../context/PreferencesContext.jsx'
import { useToasts } from '../context/ToastContext.jsx'
import { formatDate, formatMontant, formatNombre } from '../lib/format.js'

export default function ProduitDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { ajouter } = usePanier()
  const { estFavori, basculerFavori } = usePreferences()
  const { succes } = useToasts()
  const [quantite, setQuantite] = useState(1)

  const { data, chargement, erreur, recharger } = useRequete(() => api.produits.detail(id), [id])

  if (chargement) return <Chargement libelle="Chargement de la pièce…" />
  if (erreur) {
    return (
      <div className="max-w-container-max mx-auto px-margin-mobile lg:px-margin-desktop py-12">
        <EtatErreur erreur={erreur} onReessayer={recharger} />
      </div>
    )
  }

  const produit = data.data
  const epuise = !produit.disponible || produit.stock === 0
  const favori = estFavori(produit.id)

  const ajouterAuPanier = () => {
    ajouter(produit, quantite)
    succes(`${quantite} × « ${produit.nom} » ajouté(s) au panier.`)
  }

  return (
    <div className="max-w-container-max mx-auto w-full px-margin-mobile lg:px-margin-desktop py-12">
      <button
        className="flex items-center gap-2 font-label-md text-label-md text-on-surface-variant hover:text-primary transition-colors mb-8"
        onClick={() => navigate(-1)}
        type="button"
      >
        <Icon name="arrow_back" className="text-[18px]" />
        Retour au catalogue
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="w-full aspect-[4/5] rounded-2xl overflow-hidden bg-surface-container shadow-sm">
          <img
            className="w-full h-full object-cover"
            alt={produit.nom}
            src={produit.photos?.[0] || '/images/product-panier-raphia.jpg'}
          />
        </div>

        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <span className="text-label-md font-label-md text-primary uppercase tracking-[0.2em]">
              {produit.categorie?.nom ?? '—'}
            </span>
            <h1 className="text-display-lg-mobile md:text-display-lg font-display-lg text-on-surface">{produit.nom}</h1>
            <div className="flex items-center gap-3">
              <span className="text-headline-md font-headline-md text-on-surface">
                {formatMontant(produit.prix, produit.devise)}
              </span>
              {epuise ? (
                <Badge classe="bg-error-container text-on-error-container" pastille="bg-error">
                  Épuisé
                </Badge>
              ) : (
                <Badge classe="bg-tertiary-fixed text-on-tertiary-fixed" pastille="bg-tertiary">
                  {formatNombre(produit.stock)} en stock
                </Badge>
              )}
            </div>
          </div>

          <SeparateurLamba />

          <p className="font-body-lg text-body-lg text-on-surface-variant whitespace-pre-line">
            {produit.description || 'Aucune description fournie pour cette pièce.'}
          </p>

          {produit.boutique && (
            <Link
              to={`/boutiques/${produit.boutique.id}`}
              className="flex items-center gap-4 rounded-2xl bg-surface-container-low p-5 hover:bg-surface-container transition-colors group"
            >
              <span className="w-12 h-12 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center">
                <Icon name="storefront" />
              </span>
              <span className="flex flex-col flex-1">
                <span className="font-label-md text-label-md text-on-surface">{produit.boutique.nom_boutique}</span>
                <span className="font-body-md text-body-md text-on-surface-variant line-clamp-1">
                  {produit.boutique.description || 'Voir la boutique de cet artisan'}
                </span>
              </span>
              <Icon name="arrow_forward" className="text-on-surface-variant group-hover:translate-x-1 transition-transform" />
            </Link>
          )}

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3 bg-surface-container rounded-full px-2 py-1">
              <button
                type="button"
                aria-label="Diminuer la quantité"
                className="w-9 h-9 rounded-full hover:bg-surface-container-high flex items-center justify-center text-on-surface"
                onClick={() => setQuantite((valeur) => Math.max(1, valeur - 1))}
              >
                <Icon name="remove" className="text-[18px]" />
              </button>
              <span className="font-label-md text-label-md w-8 text-center">{quantite}</span>
              <button
                type="button"
                aria-label="Augmenter la quantité"
                className="w-9 h-9 rounded-full hover:bg-surface-container-high flex items-center justify-center text-on-surface"
                onClick={() => setQuantite((valeur) => Math.min(1000, valeur + 1))}
              >
                <Icon name="add" className="text-[18px]" />
              </button>
            </div>
            <Bouton icone="shopping_bag" onClick={ajouterAuPanier} disabled={epuise} taille="lg">
              {epuise ? 'Indisponible' : 'Ajouter au panier'}
            </Bouton>
            <Bouton
              variante="fantome"
              icone={favori ? 'favorite' : 'favorite_border'}
              onClick={() => basculerFavori(produit.id)}
              taille="lg"
            >
              {favori ? 'En favori' : 'Ajouter aux favoris'}
            </Bouton>
          </div>

          <p className="font-label-sm text-label-sm text-on-surface-variant">
            Ajouté au catalogue le {formatDate(produit.date_ajout)} · Réf. #{produit.id}
          </p>
        </div>
      </div>
    </div>
  )
}
