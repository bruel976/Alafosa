import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import Bouton, { BoutonIcone } from '../components/ui/Bouton.jsx'
import Badge from '../components/ui/Badge.jsx'
import Pagination from '../components/ui/Pagination.jsx'
import { ModaleConfirmation } from '../components/ui/Modale.jsx'
import { EtatErreur, EtatVide, Squelette } from '../components/ui/Etats.jsx'
import SeparateurLamba from '../components/ui/SeparateurLamba.jsx'
import FormulaireProduit from '../components/FormulaireProduit.jsx'
import { api } from '../api/index.js'
import { useMutation, useRequete } from '../hooks/useRequete.js'
import { useDebounce } from '../hooks/useDebounce.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useToasts } from '../context/ToastContext.jsx'
import { formatMontant, formatNombre } from '../lib/format.js'

function pastilleStock(stock) {
  if (stock === 0) return { point: 'bg-error', texte: 'text-error font-medium' }
  if (stock <= 5) return { point: 'bg-[#f59e0b]', texte: 'text-[#b45309] font-medium' }
  return { point: 'bg-tertiary', texte: '' }
}

export default function VendorProducts() {
  const { utilisateur } = useAuth()
  const { succes } = useToasts()
  const [parametresUrl, setParametresUrl] = useSearchParams()

  const boutiqueId = utilisateur?.boutique?.id
  const [recherche, setRecherche] = useState(parametresUrl.get('q') ?? '')
  const rechercheDifferee = useDebounce(recherche, 400)
  const [categorieId, setCategorieId] = useState('')
  const [page, setPage] = useState(1)
  const [categoriesOuvertes, setCategoriesOuvertes] = useState(true)
  const [formulaireOuvert, setFormulaireOuvert] = useState(parametresUrl.get('nouveau') === '1')
  const [produitEnEdition, setProduitEnEdition] = useState(null)
  const [produitASupprimer, setProduitASupprimer] = useState(null)

  const { data: categories } = useRequete(() => api.categories.liste({ per_page: 100 }), [])
  const stats = useRequete(() => api.boutiques.statistiques(), [])

  const { data, chargement, erreur, recharger } = useRequete(
    () =>
      api.produits.liste({
        boutique_id: boutiqueId,
        q: rechercheDifferee || undefined,
        categorie_id: categorieId || undefined,
        page,
        per_page: 8,
      }),
    [boutiqueId, rechercheDifferee, categorieId, page],
    { actif: Boolean(boutiqueId) },
  )

  const suppression = useMutation(api.produits.supprimer)

  useEffect(() => {
    setPage(1)
  }, [rechercheDifferee, categorieId])

  useEffect(() => {
    if (parametresUrl.get('nouveau') === '1') {
      setFormulaireOuvert(true)
      const suivants = new URLSearchParams(parametresUrl)
      suivants.delete('nouveau')
      setParametresUrl(suivants, { replace: true })
    }
  }, [parametresUrl])

  const rafraichirTout = () => {
    recharger()
    stats.recharger()
  }

  const confirmerSuppression = async () => {
    const reponse = await suppression.executer(produitASupprimer.id)
    if (!reponse) return
    succes(`« ${produitASupprimer.nom} » supprimé.`)
    setProduitASupprimer(null)
    rafraichirTout()
  }

  if (!boutiqueId) {
    return (
      <div className="px-8 py-10">
        <EtatVide
          icone="storefront"
          titre="Aucune boutique rattachée"
          message="Renseignez votre boutique avant de publier des produits."
          action={
            <Link
              to="/vendor/settings"
              className="mt-2 px-6 py-3 rounded-full bg-primary text-on-primary hover:bg-on-primary-fixed-variant shadow-md font-label-md text-label-md transition-all flex items-center gap-2"
            >
              <Icon name="settings" className="text-[18px]" />
              Configurer ma boutique
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col w-full h-full relative">
      <div className="flex items-center justify-between px-margin-desktop py-gutter z-10 sticky top-0 bg-surface/90 backdrop-blur-md">
        <div className="flex flex-col gap-2">
          <h1 className="font-display-lg text-display-lg text-on-surface">Mes Produits</h1>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
            Gérez votre catalogue artisanal : stock, prix et mise en ligne pour la marketplace.
          </p>
        </div>
        <Bouton
          icone="add"
          onClick={() => {
            setProduitEnEdition(null)
            setFormulaireOuvert(true)
          }}
          className="shadow-[0px_4px_20px_rgba(26,25,24,0.05)]"
        >
          Ajouter un Produit
        </Bouton>
      </div>

      <div className="px-margin-desktop pb-margin-desktop flex gap-gutter flex-1 items-start">
        <aside className="w-64 flex-shrink-0 flex flex-col gap-6 sticky top-[160px]">
          <div className="bg-surface-container-low rounded-xl p-6 shadow-[0px_4px_20px_rgba(26,25,24,0.05)] flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <label className="font-label-md text-label-md text-on-surface uppercase tracking-wider" htmlFor="recherche-produit">
                Recherche
              </label>
              <div className="relative">
                <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/50 text-[18px]" />
                <input
                  id="recherche-produit"
                  className="w-full bg-surface py-2 pl-9 pr-3 rounded-md font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/40 focus:outline-none focus:ring-1 focus:ring-primary shadow-sm transition-shadow"
                  placeholder="Nom du produit…"
                  type="search"
                  value={recherche}
                  onChange={(evenement) => setRecherche(evenement.target.value)}
                />
              </div>
            </div>

            <SeparateurLamba variante="tisse" />

            <div className="flex flex-col gap-3">
              <button
                type="button"
                className="font-label-md text-label-md text-on-surface uppercase tracking-wider flex items-center justify-between"
                onClick={() => setCategoriesOuvertes((etat) => !etat)}
              >
                Catégories
                <Icon
                  name="expand_more"
                  className={`text-[18px] transition-transform duration-200${categoriesOuvertes ? '' : ' rotate-180'}`}
                />
              </button>
              <div className={categoriesOuvertes ? 'flex flex-col gap-2' : 'hidden'}>
                {(categories?.data ?? []).map((categorie) => {
                  const active = String(categorie.id) === categorieId
                  return (
                    <button
                      key={categorie.id}
                      type="button"
                      onClick={() => setCategorieId(active ? '' : String(categorie.id))}
                      className="flex items-center gap-3 group relative text-left"
                    >
                      <span
                        className={`w-4 h-4 rounded-sm flex items-center justify-center shadow-sm transition-colors ${
                          active ? 'bg-primary' : 'bg-surface'
                        }`}
                      >
                        {active && <Icon name="check" className="text-[12px] text-on-primary" filled />}
                      </span>
                      <span className="font-body-md text-body-md text-on-surface-variant group-hover:text-on-surface transition-colors flex-1">
                        {categorie.nom}
                      </span>
                      <span className="font-label-sm text-label-sm text-on-surface-variant/50">{categorie.produits_count}</span>
                      {active && <span className="w-0.5 h-full bg-primary absolute left-0 -ml-6"></span>}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="bg-tertiary rounded-xl p-6 shadow-md flex flex-col gap-4 relative overflow-hidden group">
            <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-surface via-transparent to-transparent"></div>
            <div className="relative z-10 flex flex-col gap-1">
              <span className="font-label-sm text-label-sm text-on-tertiary/70 uppercase tracking-widest">Stock total</span>
              <span className="font-display-lg text-display-lg-mobile text-on-tertiary font-bold tracking-tight">
                {stats.data ? formatNombre(stats.data.data.catalogue.stock_total) : '…'}
              </span>
            </div>
            <div className="relative z-10 flex items-center gap-2 text-on-tertiary">
              <Icon name="inventory_2" className="text-[16px]" />
              <span className="font-label-md text-label-md">
                {stats.data ? `${formatNombre(stats.data.data.catalogue.produits_total)} produits en ligne` : 'Chargement…'}
              </span>
            </div>
          </div>
        </aside>

        <main className="flex-1 bg-surface-container-low rounded-2xl shadow-[0px_4px_20px_rgba(26,25,24,0.05)] overflow-hidden">
          {erreur && (
            <div className="p-6">
              <EtatErreur erreur={erreur} onReessayer={recharger} />
            </div>
          )}

          {!erreur && (
            <>
              <div className="overflow-x-auto defilement-x">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-secondary-fixed/30 border-b border-secondary/10">
                      <th className="py-4 px-4 font-label-sm text-label-sm text-on-surface uppercase tracking-wider w-20">Photo</th>
                      <th className="py-4 px-4 font-label-sm text-label-sm text-on-surface uppercase tracking-wider">Nom</th>
                      <th className="py-4 px-4 font-label-sm text-label-sm text-on-surface uppercase tracking-wider">Catégorie</th>
                      <th className="py-4 px-4 font-label-sm text-label-sm text-on-surface uppercase tracking-wider">Stock</th>
                      <th className="py-4 px-4 font-label-sm text-label-sm text-on-surface uppercase tracking-wider">Prix</th>
                      <th className="py-4 px-4 font-label-sm text-label-sm text-on-surface uppercase tracking-wider text-right rounded-tr-2xl">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-surface font-body-md text-body-md text-on-surface-variant">
                    {chargement &&
                      Array.from({ length: 4 }).map((_, index) => (
                        <tr key={index}>
                          <td className="py-4 px-4" colSpan={6}>
                            <Squelette className="h-12" />
                          </td>
                        </tr>
                      ))}

                    {!chargement &&
                      (data?.data ?? []).map((produit) => {
                        const pastille = pastilleStock(produit.stock)
                        return (
                          <tr key={produit.id} className="hover:bg-surface-container-highest/20 transition-colors group">
                            <td className="py-4 px-4">
                              <div className="w-12 h-12 rounded-lg overflow-hidden shadow-sm relative group-hover:shadow-md transition-shadow">
                                <img
                                  className="w-full h-full object-cover"
                                  alt={produit.nom}
                                  src={produit.photos?.[0] || '/images/product-panier-raphia.jpg'}
                                />
                              </div>
                            </td>
                            <td className="py-4 px-4">
                              <div className="flex flex-col">
                                <Link
                                  className="font-headline-sm text-headline-sm text-on-surface hover:text-primary transition-colors"
                                  to={`/produits/${produit.id}`}
                                >
                                  {produit.nom}
                                </Link>
                                <span className="font-label-sm text-label-sm text-on-surface-variant/60">Réf. #{produit.id}</span>
                              </div>
                            </td>
                            <td className="py-4 px-4">
                              <Badge classe="bg-secondary-container text-on-secondary-container">
                                {produit.categorie?.nom ?? '—'}
                              </Badge>
                            </td>
                            <td className="py-4 px-4">
                              <div className="flex items-center gap-2">
                                <div className={`w-2 h-2 rounded-full shrink-0 ${pastille.point}`}></div>
                                <span className={`${pastille.texte} whitespace-nowrap`}>
                                  {produit.stock === 0 ? 'Épuisé' : `${formatNombre(produit.stock)} en stock`}
                                </span>
                              </div>
                            </td>
                            <td className="py-4 px-4 font-label-md text-label-md text-on-surface whitespace-nowrap">
                              {formatMontant(produit.prix, produit.devise)}
                            </td>
                            <td className="py-4 px-4 text-right">
                              <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                                <BoutonIcone
                                  icone="edit"
                                  libelle="Modifier"
                                  onClick={() => {
                                    setProduitEnEdition(produit)
                                    setFormulaireOuvert(true)
                                  }}
                                />
                                <BoutonIcone
                                  icone="delete"
                                  libelle="Supprimer"
                                  className="hover:bg-error-container hover:text-error"
                                  onClick={() => setProduitASupprimer(produit)}
                                />
                              </div>
                            </td>
                          </tr>
                        )
                      })}

                    {!chargement && (data?.data ?? []).length === 0 && (
                      <tr>
                        <td colSpan={6}>
                          <EtatVide
                            icone="inventory_2"
                            titre="Aucun produit"
                            message={
                              recherche || categorieId
                                ? 'Aucun produit ne correspond à ces filtres.'
                                : 'Créez votre première fiche produit pour apparaître au catalogue.'
                            }
                            action={
                              <Bouton
                                className="mt-2"
                                icone="add"
                                onClick={() => {
                                  setProduitEnEdition(null)
                                  setFormulaireOuvert(true)
                                }}
                              >
                                Ajouter un produit
                              </Bouton>
                            }
                          />
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="bg-surface-container-low px-6 py-4 border-t border-surface-variant/30">
                <Pagination meta={data?.meta} onChangerPage={setPage} libelleObjet="produits" />
              </div>
            </>
          )}
        </main>
      </div>

      <FormulaireProduit
        ouverte={formulaireOuvert}
        produit={produitEnEdition}
        onFermer={() => {
          setFormulaireOuvert(false)
          setProduitEnEdition(null)
        }}
        onEnregistre={rafraichirTout}
      />

      <ModaleConfirmation
        ouverte={Boolean(produitASupprimer)}
        onFermer={() => setProduitASupprimer(null)}
        onConfirmer={confirmerSuppression}
        enCours={suppression.chargement}
        titre="Supprimer ce produit ?"
        libelleConfirmer="Supprimer"
        message={`« ${produitASupprimer?.nom} » sera retiré du catalogue. Cette action est définitive.`}
      />
    </div>
  )
}
