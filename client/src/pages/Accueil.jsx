import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import CarteProduit from '../components/CarteProduit.jsx'
import SeparateurLamba from '../components/ui/SeparateurLamba.jsx'
import { EtatErreur, Squelette } from '../components/ui/Etats.jsx'
import { api } from '../api/index.js'
import { useRequete } from '../hooks/useRequete.js'
import { useAuth } from '../context/AuthContext.jsx'
import { formatMontant, formatNombre, nomComplet } from '../lib/format.js'

const PROMESSES = [
  {
    icone: 'handshake',
    titre: 'Rémunération juste',
    texte: 'Chaque vente revient à l’atelier qui a façonné la pièce, sans intermédiaire.',
  },
  {
    icone: 'verified',
    titre: 'Pièces authentiques',
    texte: 'Raphia, soie sauvage, corne de zébu, palissandre : des matières et des gestes tracés.',
  },
  {
    icone: 'local_shipping',
    titre: 'Expédition suivie',
    texte: 'Frais et délai calculés à la commande, livraison estimée avant paiement.',
  },
]

export default function Accueil() {
  const { estConnecte, estVendeur } = useAuth()

  const nouveautes = useRequete(() => api.produits.liste({ tri: 'recent', per_page: 3 }), [])
  const petitsPrix = useRequete(() => api.produits.liste({ tri: 'prix_asc', per_page: 4 }), [])
  const categories = useRequete(() => api.categories.liste({ per_page: 100 }), [])

  const vedette = nouveautes.data?.data?.[0]
  const boutiqueId = vedette?.boutique?.id
  const boutique = useRequete(() => api.boutiques.detail(boutiqueId, { per_page: 3 }), [boutiqueId], {
    actif: Boolean(boutiqueId),
  })

  const totalProduits = nouveautes.data?.meta?.total
  const totalCategories = categories.data?.meta?.total
  const prixPlancher = petitsPrix.data?.data?.[0]?.prix

  return (
    <div className="flex flex-col w-full">
      <section className="w-full bg-surface-container-low border-b border-outline-variant/30">
        <div className="max-w-container-max mx-auto w-full px-margin-mobile lg:px-margin-desktop py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="flex flex-col gap-6">
            <span className="text-label-md font-label-md text-primary tracking-[0.2em] uppercase">
              Marketplace artisanale malgache
            </span>
            <h1 className="text-display-lg-mobile md:text-display-lg font-display-lg text-on-surface">
              L’artisanat de la Grande Île, sans intermédiaire.
            </h1>
            <p className="font-body-lg text-body-lg text-on-surface-variant max-w-xl">
              Alafosa relie les ateliers de Madagascar aux boutiques et aux amateurs du monde entier. Vannerie, textiles,
              bijoux et épices, façonnés à la main et expédiés depuis l’île.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                to="/catalogue"
                className="px-8 py-4 rounded-full bg-primary text-on-primary hover:bg-on-primary-fixed-variant shadow-md hover:shadow-lg font-label-md text-label-md transition-all flex items-center gap-3"
              >
                Explorer le catalogue
                <Icon name="arrow_forward" className="text-[18px]" />
              </Link>
              {!estVendeur && (
                <Link
                  to={estConnecte ? '/catalogue' : '/inscription'}
                  className="px-8 py-4 rounded-full border border-outline text-on-surface hover:border-primary hover:text-primary font-label-md text-label-md transition-colors flex items-center gap-3"
                >
                  {estConnecte ? 'Voir les nouveautés' : 'Ouvrir une boutique'}
                  <Icon name="storefront" className="text-[18px]" />
                </Link>
              )}
            </div>

            <SeparateurLamba className="mt-2 max-w-sm" />

            <dl className="flex flex-wrap gap-x-12 gap-y-6">
              {[
                { valeur: totalProduits, libelle: 'pièces en ligne' },
                { valeur: totalCategories, libelle: 'familles d’artisanat' },
                { valeur: prixPlancher, libelle: 'premier prix', montant: true },
              ].map((statistique) => (
                <div key={statistique.libelle} className="flex flex-col">
                  <dt className="font-headline-md text-headline-md text-on-surface">
                    {statistique.valeur === undefined
                      ? '—'
                      : statistique.montant
                        ? formatMontant(statistique.valeur)
                        : formatNombre(statistique.valeur)}
                  </dt>
                  <dd className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                    {statistique.libelle}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative">
            {nouveautes.chargement && <Squelette className="w-full aspect-[4/5] rounded-2xl" />}
            {vedette && (
              <>
                <Link
                  to={`/produits/${vedette.id}`}
                  className="block w-full aspect-[4/5] rounded-2xl overflow-hidden bg-surface-container shadow-[0px_12px_32px_rgba(26,25,24,0.12)] group"
                >
                  <img
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    alt={vedette.nom}
                    src={vedette.photos?.[0] || '/images/product-panier-raphia.jpg'}
                  />
                </Link>
                <div className="absolute bottom-6 left-6 right-6 bg-surface/90 backdrop-blur-md rounded-xl p-5 shadow-[0px_4px_20px_rgba(26,25,24,0.05)]">
                  <span className="text-label-sm font-label-sm text-primary uppercase tracking-wider">
                    Dernière arrivée
                  </span>
                  <p className="font-headline-sm text-headline-sm text-on-surface leading-tight mt-1">{vedette.nom}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="font-label-md text-label-md text-on-surface-variant">
                      {vedette.boutique?.nom_boutique}
                    </span>
                    <span className="font-headline-sm text-headline-sm text-on-surface">
                      {formatMontant(vedette.prix, vedette.devise)}
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="max-w-container-max mx-auto w-full px-margin-mobile lg:px-margin-desktop py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PROMESSES.map((promesse) => (
            <div key={promesse.titre} className="bg-surface-container rounded-2xl p-6 shadow-sm flex flex-col gap-3">
              <span className="w-12 h-12 rounded-full bg-primary-container/20 text-primary flex items-center justify-center">
                <Icon name={promesse.icone} />
              </span>
              <h3 className="font-headline-sm text-headline-sm text-on-surface">{promesse.titre}</h3>
              <p className="font-body-md text-body-md text-on-surface-variant">{promesse.texte}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-container-max mx-auto w-full px-margin-mobile lg:px-margin-desktop pb-16">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-headline-md font-headline-md text-on-surface">Explorer par savoir-faire</h2>
            <p className="font-body-md text-body-md text-on-surface-variant mt-1">
              Les familles d’artisanat référencées sur la marketplace.
            </p>
          </div>
          <Link
            className="font-label-md text-label-md text-primary hover:text-primary-container transition-colors flex items-center gap-1"
            to="/catalogue"
          >
            Tout le catalogue <Icon name="arrow_forward" className="text-[18px]" />
          </Link>
        </div>

        {categories.erreur && <EtatErreur erreur={categories.erreur} onReessayer={categories.recharger} />}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.chargement && Array.from({ length: 4 }).map((_, index) => <Squelette key={index} className="h-40" />)}
          {(categories.data?.data ?? []).map((categorie) => (
            <Link
              key={categorie.id}
              to={`/catalogue?categorie_id=${categorie.id}`}
              className="bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant/20 shadow-sm hover:-translate-y-1 transition-transform duration-300 flex flex-col gap-3 group"
            >
              <span className="w-11 h-11 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center">
                <Icon name="category" className="text-[20px]" />
              </span>
              <h3 className="font-headline-sm text-headline-sm text-on-surface group-hover:text-primary transition-colors">
                {categorie.nom}
              </h3>
              <p className="font-body-md text-body-md text-on-surface-variant line-clamp-2 flex-1">
                {categorie.description || 'Découvrir les pièces de cette famille.'}
              </p>
              <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                {formatNombre(categorie.produits_count)} pièce(s)
              </span>
            </Link>
          ))}
        </div>
      </section>

      <div className="max-w-container-max mx-auto w-full px-margin-mobile lg:px-margin-desktop">
        <SeparateurLamba />
      </div>

      <section className="max-w-container-max mx-auto w-full px-margin-mobile lg:px-margin-desktop py-16">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-headline-md font-headline-md text-on-surface">Dernières arrivées</h2>
            <p className="font-body-md text-body-md text-on-surface-variant mt-1">
              Les pièces les plus récemment mises en ligne par les ateliers.
            </p>
          </div>
          <Link
            className="font-label-md text-label-md text-primary hover:text-primary-container transition-colors flex items-center gap-1"
            to="/catalogue?tri=recent"
          >
            Voir tout <Icon name="arrow_forward" className="text-[18px]" />
          </Link>
        </div>

        {nouveautes.erreur ? (
          <EtatErreur erreur={nouveautes.erreur} onReessayer={nouveautes.recharger} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-12">
            {nouveautes.chargement &&
              Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="flex flex-col gap-4">
                  <Squelette className="w-full aspect-[4/5] rounded-2xl" />
                  <Squelette className="h-4 w-1/3" />
                  <Squelette className="h-6 w-2/3" />
                </div>
              ))}
            {(nouveautes.data?.data ?? []).map((produit) => (
              <CarteProduit key={produit.id} produit={produit} />
            ))}
          </div>
        )}
      </section>

      {boutique.data && (
        <section className="max-w-container-max mx-auto w-full px-margin-mobile lg:px-margin-desktop pb-16">
          <div className="rounded-3xl bg-tertiary-container p-8 sm:p-12 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-tertiary/30 to-transparent"></div>
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
              <div className="flex flex-col gap-4">
                <span className="text-label-md font-label-md text-on-tertiary-container/80 tracking-[0.2em] uppercase">
                  Atelier à l’honneur
                </span>
                <h2 className="text-headline-md font-headline-md text-on-tertiary-container">
                  {boutique.data.data.nom_boutique}
                </h2>
                <p className="font-body-lg text-body-lg text-on-tertiary-container/90">
                  {boutique.data.data.description || 'Un atelier malgache présent sur la marketplace.'}
                </p>
                <div className="flex flex-wrap items-center gap-6 font-label-md text-label-md text-on-tertiary-container">
                  <span className="flex items-center gap-2">
                    <Icon name="person" className="text-[18px]" />
                    {nomComplet(boutique.data.data.vendeur) || 'Artisan'}
                  </span>
                  <span className="flex items-center gap-2">
                    <Icon name="inventory_2" className="text-[18px]" />
                    {formatNombre(boutique.data.data.produits_count)} pièce(s)
                  </span>
                </div>
                <Link
                  to={`/boutiques/${boutique.data.data.id}`}
                  className="self-start mt-2 px-6 py-3 rounded-full bg-surface text-tertiary font-label-md text-label-md hover:bg-surface-container transition-colors flex items-center gap-2"
                >
                  Visiter la boutique
                  <Icon name="arrow_forward" className="text-[18px]" />
                </Link>
              </div>
              <div className="grid grid-cols-3 gap-4">
                {(boutique.data.produits?.data ?? []).slice(0, 3).map((produit) => (
                  <Link
                    key={produit.id}
                    to={`/produits/${produit.id}`}
                    className="aspect-[3/4] rounded-xl overflow-hidden bg-surface-container shadow-sm group"
                    title={produit.nom}
                  >
                    <img
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                      alt={produit.nom}
                      src={produit.photos?.[0] || '/images/product-panier-raphia.jpg'}
                    />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="max-w-container-max mx-auto w-full px-margin-mobile lg:px-margin-desktop pb-16">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-headline-md font-headline-md text-on-surface">Premiers achats</h2>
            <p className="font-body-md text-body-md text-on-surface-variant mt-1">
              Les pièces les plus accessibles du catalogue.
            </p>
          </div>
          <Link
            className="font-label-md text-label-md text-primary hover:text-primary-container transition-colors flex items-center gap-1"
            to="/catalogue?tri=prix_asc"
          >
            Trier par prix <Icon name="arrow_forward" className="text-[18px]" />
          </Link>
        </div>

        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-sm divide-y divide-outline-variant/20">
          {petitsPrix.chargement && <Squelette className="h-24 m-4" />}
          {(petitsPrix.data?.data ?? []).map((produit) => (
            <Link
              key={produit.id}
              to={`/produits/${produit.id}`}
              className="flex items-center gap-5 p-4 hover:bg-surface-container-low transition-colors group"
            >
              <span className="w-16 h-16 rounded-xl overflow-hidden bg-surface-container shrink-0">
                <img
                  className="w-full h-full object-cover"
                  alt={produit.nom}
                  src={produit.photos?.[0] || '/images/product-panier-raphia.jpg'}
                />
              </span>
              <span className="flex flex-col flex-1 min-w-0">
                <span className="text-label-sm font-label-sm text-on-surface-variant uppercase tracking-wider">
                  {produit.categorie?.nom ?? '—'}
                </span>
                <span className="font-headline-sm text-headline-sm text-on-surface truncate group-hover:text-primary transition-colors">
                  {produit.nom}
                </span>
                <span className="font-label-sm text-label-sm text-on-surface-variant truncate">
                  {produit.boutique?.nom_boutique}
                </span>
              </span>
              <span className="font-headline-sm text-headline-sm text-on-surface whitespace-nowrap">
                {formatMontant(produit.prix, produit.devise)}
              </span>
              <Icon name="arrow_forward" className="text-on-surface-variant group-hover:translate-x-1 transition-transform" />
            </Link>
          ))}
        </div>
      </section>

      {!estVendeur && (
        <section className="max-w-container-max mx-auto w-full px-margin-mobile lg:px-margin-desktop pb-4">
          <div className="bg-primary text-on-primary rounded-3xl p-8 sm:p-12 shadow-lg relative overflow-hidden group">
            <div className="absolute inset-0 opacity-10 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCI+PHBhdGggZD0iTTAgMGwyMCAyME0yMCAwbC0yMCAyMCIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjEiIGZpbGw9Im5vbmUiLz48L3N2Zz4=')]"></div>
            <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
              <div className="flex flex-col gap-3 max-w-2xl">
                <h2 className="text-headline-md font-headline-md">Vous êtes artisan ou coopérative ?</h2>
                <p className="font-body-lg text-body-lg text-primary-fixed-dim">
                  Ouvrez votre boutique, publiez vos pièces et suivez vos commandes depuis un back-office dédié.
                </p>
              </div>
              <Link
                to="/inscription"
                className="px-8 py-4 rounded-full bg-surface-bright text-primary font-label-md text-label-md hover:bg-surface-container-low transition-colors shadow-lg flex items-center gap-2 group-hover:-translate-y-1 duration-300 whitespace-nowrap"
              >
                Devenir vendeur
                <Icon name="arrow_forward" className="text-[18px]" />
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
