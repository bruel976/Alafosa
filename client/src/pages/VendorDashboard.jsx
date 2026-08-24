import { Link, useNavigate } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import Bouton from '../components/ui/Bouton.jsx'
import { BadgeStatutCommande } from '../components/ui/Badge.jsx'
import { Chargement, EtatErreur, EtatVide, Squelette } from '../components/ui/Etats.jsx'
import SeparateurLamba from '../components/ui/SeparateurLamba.jsx'
import { api } from '../api/index.js'
import { useRequete } from '../hooks/useRequete.js'
import { formatDate, formatMontant, formatNombre, initiales, nomComplet } from '../lib/format.js'
import { libelleStatutCommande } from '../lib/statuts.js'

const COULEURS_STATUT = {
  en_attente: '#f2ddba',
  confirmee: '#586f5e',
  en_preparation: '#405746',
  expediee: '#8b716c',
  livree: '#932f18',
  annulee: '#ba1a1a',
}

function AnneauStatuts({ repartition }) {
  const entrees = Object.entries(repartition || {}).filter(([, valeur]) => valeur > 0)
  const total = entrees.reduce((somme, [, valeur]) => somme + valeur, 0)
  const circonference = 251.2
  let decalage = 0

  return (
    <>
      <div className="flex-1 flex items-center justify-center relative">
        <svg className="w-48 h-48 transform -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" fill="none" r="40" stroke="#e6e2df" strokeDasharray={circonference} strokeWidth="20"></circle>
          {entrees.map(([statut, valeur]) => {
            const portion = (valeur / total) * circonference
            const cercle = (
              <circle
                key={statut}
                cx="50"
                cy="50"
                fill="none"
                r="40"
                stroke={COULEURS_STATUT[statut] ?? '#8b716c'}
                strokeDasharray={`${portion} ${circonference - portion}`}
                strokeDashoffset={-decalage}
                strokeWidth="20"
                className="transition-all duration-1000 ease-out"
              />
            )
            decalage += portion
            return cercle
          })}
        </svg>
        <div className="absolute inset-0 flex items-center justify-center flex-col">
          <span className="font-headline-md text-headline-md text-on-surface">{formatNombre(total)}</span>
          <span className="font-label-sm text-label-sm text-on-surface-variant">Commandes</span>
        </div>
      </div>
      <div className="flex flex-col gap-3 mt-4">
        {entrees.length === 0 && (
          <p className="font-body-md text-body-md text-on-surface-variant text-center">Aucune commande pour le moment.</p>
        )}
        {entrees.map(([statut, valeur]) => (
          <div key={statut} className="flex items-center justify-between font-label-sm text-label-sm text-on-surface">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COULEURS_STATUT[statut] ?? '#8b716c' }}></div>
              <span>{libelleStatutCommande(statut)}</span>
            </div>
            <span className="font-label-md text-label-md">{Math.round((valeur / total) * 100)}%</span>
          </div>
        ))}
      </div>
    </>
  )
}

export default function VendorDashboard() {
  const navigate = useNavigate()
  const { data, chargement, erreur, recharger } = useRequete(() => api.boutiques.statistiques(), [])
  const commandesRecentes = useRequete(() => api.commandes.listeVendeur({ per_page: 4 }), [])

  if (chargement) return <Chargement libelle="Calcul de vos statistiques…" className="min-h-[60vh]" />
  if (erreur) {
    return (
      <div className="px-8 py-10">
        <EtatErreur erreur={erreur} onReessayer={recharger} />
      </div>
    )
  }

  const stats = data.data
  const cartes = [
    {
      label: 'Chiffre d’affaires',
      valeur: formatMontant(stats.ventes.chiffre_affaires, stats.ventes.devise),
      icone: 'payments',
      blob: 'bg-primary/5',
      iconeClasse: 'text-primary bg-primary-container/20',
      detail: 'Commandes annulées exclues',
      detailClasse: 'text-on-surface-variant',
    },
    {
      label: 'Commandes',
      valeur: formatNombre(stats.ventes.commandes_total),
      icone: 'shopping_bag',
      blob: 'bg-secondary/5',
      iconeClasse: 'text-secondary bg-secondary-container/30',
      detail: `${formatNombre(stats.ventes.articles_vendus)} articles vendus`,
      detailClasse: 'text-tertiary',
    },
    {
      label: 'Panier moyen',
      valeur: formatMontant(stats.ventes.panier_moyen, stats.ventes.devise),
      icone: 'trending_up',
      blob: 'bg-tertiary/5',
      iconeClasse: 'text-tertiary bg-tertiary-container/20',
      detail: 'Par commande facturée',
      detailClasse: 'text-on-surface-variant',
    },
    {
      label: 'Catalogue',
      valeur: formatNombre(stats.catalogue.produits_total),
      icone: 'inventory_2',
      blob: 'bg-primary/5',
      iconeClasse: 'text-primary bg-primary-container/20',
      detail: `${formatNombre(stats.catalogue.produits_epuises)} épuisé(s) · stock ${formatNombre(stats.catalogue.stock_total)}`,
      detailClasse: stats.catalogue.produits_epuises > 0 ? 'text-error' : 'text-tertiary',
    },
  ]

  const meilleurs = stats.meilleurs_produits ?? []
  const maxVendu = Math.max(...meilleurs.map((produit) => produit.quantite_vendue), 1)

  return (
    <div className="flex flex-col w-full px-8 py-10 gap-12">
      <div className="flex flex-col gap-8 w-full max-w-7xl mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex flex-col gap-2">
            <h1 className="font-display-lg text-display-lg text-on-surface">Overview</h1>
            <p className="font-body-lg text-body-lg text-on-surface-variant">
              {stats.boutique.nom_boutique} — votre performance en un coup d’œil.
            </p>
          </div>
          <Bouton icone="refresh" variante="secondaire" onClick={recharger}>
            Actualiser
          </Bouton>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {cartes.map((carte) => (
            <div
              key={carte.label}
              className="bg-surface-container rounded-2xl p-6 shadow-sm flex flex-col gap-4 relative overflow-hidden group"
            >
              <div
                className={`absolute -right-4 -top-4 w-24 h-24 ${carte.blob} rounded-full transition-transform group-hover:scale-150 duration-500 ease-out`}
              ></div>
              <div className="flex items-center justify-between z-10">
                <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-widest">{carte.label}</span>
                <Icon name={carte.icone} className={`${carte.iconeClasse} p-2 rounded-full`} />
              </div>
              <div className="flex flex-col gap-1 z-10">
                <span className="font-headline-md text-headline-md text-on-surface">{carte.valeur}</span>
                <span className={`font-label-sm text-label-sm ${carte.detailClasse} flex items-center gap-1`}>{carte.detail}</span>
              </div>
            </div>
          ))}
        </div>

        <SeparateurLamba className="my-4" />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-surface-container rounded-2xl p-8 shadow-sm flex flex-col gap-6">
            <div className="flex justify-between items-end">
              <div className="flex flex-col gap-1">
                <h2 className="font-headline-sm text-headline-sm text-on-surface">Meilleures ventes</h2>
                <p className="font-body-md text-body-md text-on-surface-variant">
                  Classement par quantité vendue (prix figés à la commande)
                </p>
              </div>
              <Link
                className="font-label-md text-label-md text-primary hover:text-primary-container transition-colors flex items-center gap-1"
                to="/vendor/products"
              >
                Gérer le catalogue <Icon name="arrow_forward" className="text-[18px]" />
              </Link>
            </div>
            {meilleurs.length === 0 ? (
              <EtatVide icone="bar_chart" titre="Pas encore de vente" message="Vos meilleures pièces apparaîtront ici." />
            ) : (
              <div className="flex flex-col gap-5">
                {meilleurs.map((produit) => (
                  <div key={produit.produit_id} className="flex flex-col gap-2">
                    <div className="flex items-center justify-between font-body-md text-body-md">
                      <Link className="text-on-surface hover:text-primary transition-colors" to={`/produits/${produit.produit_id}`}>
                        {produit.nom}
                      </Link>
                      <span className="font-label-md text-label-md text-on-surface">
                        {formatMontant(produit.chiffre_affaires)}
                      </span>
                    </div>
                    <div className="w-full bg-surface-variant h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-primary h-full rounded-full transition-all duration-700"
                        style={{ width: `${Math.max((produit.quantite_vendue / maxVendu) * 100, 4)}%` }}
                      ></div>
                    </div>
                    <span className="font-label-sm text-label-sm text-on-surface-variant">
                      {formatNombre(produit.quantite_vendue)} unité(s) vendue(s)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-surface-container rounded-2xl p-8 shadow-sm flex flex-col gap-6">
            <div className="flex flex-col gap-1">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Pipeline des commandes</h2>
              <p className="font-body-md text-body-md text-on-surface-variant">Répartition par statut</p>
            </div>
            <AnneauStatuts repartition={stats.commandes_par_statut} />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-3 bg-surface-container rounded-2xl shadow-sm overflow-hidden flex flex-col">
            <div className="p-6 pb-4 flex justify-between items-center bg-surface-container-low border-b border-outline-variant/30">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Commandes récentes</h2>
              <Link
                className="font-label-md text-label-md text-primary hover:text-primary-container transition-colors flex items-center gap-1"
                to="/vendor/orders"
              >
                Voir le suivi <Icon name="arrow_forward" className="text-[18px]" />
              </Link>
            </div>
            {commandesRecentes.chargement && <Squelette className="h-40 m-6" />}
            {commandesRecentes.erreur && (
              <div className="p-6">
                <EtatErreur erreur={commandesRecentes.erreur} />
              </div>
            )}
            {!commandesRecentes.chargement && !commandesRecentes.erreur && (
              <div className="overflow-x-auto defilement-x">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container-high/50 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                      <th className="p-4 pl-6 font-medium">Commande</th>
                      <th className="p-4 font-medium">Date</th>
                      <th className="p-4 font-medium">Client</th>
                      <th className="p-4 font-medium">Statut</th>
                      <th className="p-4 pr-6 font-medium text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="font-body-md text-body-md text-on-surface divide-y divide-outline-variant/20">
                    {(commandesRecentes.data?.data ?? []).map((commande) => (
                      <tr
                        key={commande.id}
                        className="hover:bg-surface-container-high/30 transition-colors cursor-pointer"
                        onClick={() => navigate(`/vendor/orders/${commande.id}`)}
                      >
                        <td className="p-4 pl-6 font-label-md">#{commande.id}</td>
                        <td className="p-4 text-on-surface-variant">{formatDate(commande.date_commande)}</td>
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-secondary-container flex items-center justify-center font-label-md text-on-secondary-container">
                              {initiales(commande.client?.nom, commande.client?.prenom)}
                            </div>
                            <span>{nomComplet(commande.client) || '—'}</span>
                          </div>
                        </td>
                        <td className="p-4">
                          <BadgeStatutCommande statut={commande.statut} />
                        </td>
                        <td className="p-4 pr-6 text-right font-label-md">
                          {formatMontant(commande.montant_total, commande.devise)}
                        </td>
                      </tr>
                    ))}
                    {(commandesRecentes.data?.data ?? []).length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-8 text-center font-body-md text-body-md text-on-surface-variant">
                          Aucune commande sur votre boutique pour le moment.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-primary text-on-primary rounded-2xl p-8 shadow-md flex flex-col justify-between relative overflow-hidden group h-full min-h-[300px]">
            <div className="absolute inset-0 bg-gradient-to-t from-primary/90 to-primary/40"></div>
            <div className="relative z-10 flex flex-col gap-2">
              <Icon name="add_circle" className="text-4xl mb-2" />
              <h3 className="font-headline-md text-headline-md">Ajouter un produit</h3>
              <p className="font-body-md text-body-md text-primary-fixed-dim">
                Enrichissez votre catalogue et mettez en avant de nouvelles créations malgaches.
              </p>
            </div>
            <div className="relative z-10 mt-8">
              <button
                type="button"
                onClick={() => navigate('/vendor/products?nouveau=1')}
                className="w-full py-4 px-6 bg-surface-bright text-primary rounded-full font-label-md text-label-md hover:bg-surface-container-low transition-colors shadow-lg flex items-center justify-center gap-2 group-hover:-translate-y-1 duration-300"
              >
                Créer une fiche <Icon name="arrow_forward" className="text-[18px]" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
