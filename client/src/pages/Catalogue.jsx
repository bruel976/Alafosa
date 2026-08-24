import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import CarteProduit, { LigneProduit } from '../components/CarteProduit.jsx'
import Bouton from '../components/ui/Bouton.jsx'
import { ChampRecherche } from '../components/ui/Champ.jsx'
import { Chargement, EtatErreur, EtatVide, Squelette } from '../components/ui/Etats.jsx'
import { api } from '../api/index.js'
import { useRequete } from '../hooks/useRequete.js'
import { useDebounce } from '../hooks/useDebounce.js'
import { usePreferences } from '../context/PreferencesContext.jsx'
import { formatMontant } from '../lib/format.js'

const TRIS = [
  { value: 'recent', label: 'Nouveautés' },
  { value: 'prix_asc', label: 'Prix croissant' },
  { value: 'prix_desc', label: 'Prix décroissant' },
]

const CHECKBOX_BASE =
  'w-5 h-5 rounded border border-outline flex items-center justify-center group-hover:border-primary transition-colors'

function CaseFiltre({ cochee }) {
  return (
    <div className={cochee ? `${CHECKBOX_BASE} bg-primary border-primary` : CHECKBOX_BASE}>
      {cochee && <Icon name="check" className="text-[14px] text-on-primary" />}
    </div>
  )
}

export default function Catalogue() {
  const [parametresUrl, setParametresUrl] = useSearchParams()
  const { favoris, nombreFavoris } = usePreferences()

  const q = parametresUrl.get('q') ?? ''
  const categorieId = parametresUrl.get('categorie_id') ?? ''
  const prixMin = parametresUrl.get('prix_min') ?? ''
  const prixMax = parametresUrl.get('prix_max') ?? ''
  const tri = parametresUrl.get('tri') ?? 'recent'
  const seulementFavoris = parametresUrl.get('favoris') === '1'

  const [recherche, setRecherche] = useState(q)
  const rechercheDifferee = useDebounce(recherche, 400)
  const [affichage, setAffichage] = useState('grille')
  const [page, setPage] = useState(1)
  const [cumul, setCumul] = useState([])

  const majParametres = (modifications) => {
    const suivants = new URLSearchParams(parametresUrl)
    Object.entries(modifications).forEach(([cle, valeur]) => {
      if (valeur === null || valeur === undefined || valeur === '') suivants.delete(cle)
      else suivants.set(cle, String(valeur))
    })
    setParametresUrl(suivants, { replace: true })
  }

  useEffect(() => {
    setRecherche(q)
  }, [q])

  useEffect(() => {
    if (rechercheDifferee !== q) majParametres({ q: rechercheDifferee })
  }, [rechercheDifferee])

  useEffect(() => {
    setPage(1)
    setCumul([])
  }, [q, categorieId, prixMin, prixMax, tri])

  const { data: categories } = useRequete(() => api.categories.liste({ per_page: 100 }), [])

  const { data, chargement, erreur, recharger } = useRequete(
    () =>
      api.produits.liste({
        q: q || undefined,
        categorie_id: categorieId || undefined,
        prix_min: prixMin || undefined,
        prix_max: prixMax || undefined,
        tri,
        page,
        per_page: 9,
      }),
    [q, categorieId, prixMin, prixMax, tri, page],
  )

  useEffect(() => {
    if (!data?.data) return
    setCumul((actuels) => (data.meta.current_page === 1 ? data.data : [...actuels, ...data.data]))
  }, [data])

  const produitsAffiches = useMemo(
    () => (seulementFavoris ? cumul.filter((produit) => favoris.includes(produit.id)) : cumul),
    [cumul, seulementFavoris, favoris],
  )

  const premiereBoutique = cumul[0]?.boutique
  const encoreDesPages = Boolean(data?.links?.next)

  return (
    <div className="flex flex-col w-full min-h-[calc(100vh-80px)] font-body-md text-on-surface">
      <div className="w-full bg-surface-container-low border-b border-outline-variant/30 px-margin-mobile lg:px-margin-desktop py-6">
        <div className="max-w-container-max mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <ChampRecherche
            className="flex-1 w-full"
            valeur={recherche}
            onChange={setRecherche}
            placeholder="Search the Alafosa artisan collection..."
          />
          <div className="flex items-center gap-4 w-full md:w-auto">
            <span className="text-label-md font-label-md text-on-surface-variant whitespace-nowrap">Trier par :</span>
            <select
              className="bg-transparent text-body-md font-body-md text-on-surface cursor-pointer focus:outline-none pr-8"
              value={tri}
              onChange={(evenement) => majParametres({ tri: evenement.target.value })}
            >
              {TRIS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="flex-1 max-w-container-max mx-auto w-full px-margin-mobile lg:px-margin-desktop py-12 flex flex-col lg:flex-row gap-12">
        <aside className="w-full lg:w-72 flex-shrink-0 flex flex-col gap-8">
          <div>
            <h3 className="text-label-md font-label-md text-on-surface uppercase tracking-[0.1em] mb-4 flex justify-between items-center">
              Catégories
              {categorieId && (
                <button
                  className="text-label-sm font-label-sm text-primary normal-case tracking-normal hover:underline"
                  onClick={() => majParametres({ categorie_id: null })}
                  type="button"
                >
                  Tout voir
                </button>
              )}
            </h3>
            <div className="flex flex-col gap-3">
              {!categories && <Squelette className="h-24" />}
              {(categories?.data ?? []).map((categorie) => {
                const active = String(categorie.id) === categorieId
                return (
                  <button
                    key={categorie.id}
                    type="button"
                    onClick={() => majParametres({ categorie_id: active ? null : categorie.id })}
                    className="flex items-center gap-3 cursor-pointer group text-left"
                  >
                    <CaseFiltre cochee={active} />
                    <span className={`text-body-md font-body-md ${active ? 'text-on-surface' : 'text-on-surface-variant'}`}>
                      {categorie.nom}
                    </span>
                    <span
                      className={`ml-auto text-label-sm font-label-sm text-on-surface-variant ${
                        active ? 'bg-surface-container-high' : 'bg-surface-container'
                      } px-2 py-0.5 rounded-full`}
                    >
                      {categorie.produits_count}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="h-1 w-8 bg-surface-variant rounded-full"></div>

          <div>
            <h3 className="text-label-md font-label-md text-on-surface uppercase tracking-[0.1em] mb-4">Sélection</h3>
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => majParametres({ favoris: seulementFavoris ? null : '1' })}
                className="flex items-center gap-3 cursor-pointer group text-left"
              >
                <CaseFiltre cochee={seulementFavoris} />
                <span className={`text-body-md font-body-md ${seulementFavoris ? 'text-on-surface' : 'text-on-surface-variant'}`}>
                  Mes favoris
                </span>
                <span className="ml-auto text-label-sm font-label-sm text-on-surface-variant bg-surface-container px-2 py-0.5 rounded-full">
                  {nombreFavoris}
                </span>
              </button>
            </div>
          </div>

          <div className="h-1 w-8 bg-surface-variant rounded-full"></div>

          <div>
            <h3 className="text-label-md font-label-md text-on-surface uppercase tracking-[0.1em] mb-4">Fourchette de prix</h3>
            <div className="px-2 flex flex-col gap-4">
              <div className="flex justify-between items-center gap-3">
                <input
                  className="bg-surface-container px-3 py-1.5 rounded text-body-md font-body-md text-on-surface w-full focus:outline-none focus:ring-1 focus:ring-primary"
                  inputMode="numeric"
                  placeholder="Min"
                  defaultValue={prixMin}
                  onBlur={(evenement) => majParametres({ prix_min: evenement.target.value })}
                  aria-label="Prix minimum (MGA)"
                />
                <span className="text-on-surface-variant">-</span>
                <input
                  className="bg-surface-container px-3 py-1.5 rounded text-body-md font-body-md text-on-surface w-full focus:outline-none focus:ring-1 focus:ring-primary"
                  inputMode="numeric"
                  placeholder="Max"
                  defaultValue={prixMax}
                  onBlur={(evenement) => majParametres({ prix_max: evenement.target.value })}
                  aria-label="Prix maximum (MGA)"
                />
              </div>
              <p className="text-label-sm font-label-sm text-on-surface-variant">
                Montants en MGA{prixMin || prixMax ? ` — ${formatMontant(prixMin || 0)} à ${prixMax ? formatMontant(prixMax) : '∞'}` : ''}
              </p>
            </div>
          </div>

          <Link
            className="mt-4 p-6 bg-tertiary-container rounded-2xl relative overflow-hidden group block"
            to={premiereBoutique ? `/boutiques/${premiereBoutique.id}` : '/catalogue'}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-tertiary/20 to-transparent z-0"></div>
            <div className="relative z-10 flex flex-col gap-2">
              <Icon name="eco" className="text-on-tertiary-container text-[32px] mb-2" />
              <h4 className="text-headline-sm font-headline-sm text-on-tertiary-container">Artisan Stories</h4>
              <p className="text-body-md font-body-md text-on-tertiary-container/80 line-clamp-2">
                {premiereBoutique?.description || 'Meet the weavers preserving Malagasy traditions.'}
              </p>
              <div className="flex items-center gap-2 mt-2 text-on-tertiary-container font-label-md group-hover:translate-x-2 transition-transform">
                <span>{premiereBoutique ? `Visiter ${premiereBoutique.nom_boutique}` : 'Read more'}</span>
                <Icon name="arrow_forward" className="text-[16px]" />
              </div>
            </div>
          </Link>
        </aside>

        <div className="flex-1">
          <div className="mb-8 flex justify-between items-end">
            <div>
              <h2 className="text-display-lg-mobile md:text-display-lg font-display-lg text-on-surface">Artisanal Goods</h2>
              <p className="text-body-md font-body-md text-on-surface-variant mt-2 max-w-2xl">
                {data?.meta?.total !== undefined
                  ? `${data.meta.total} pièce(s) façonnée(s) par les artisans de la Grande Île.`
                  : 'Discover handcrafted pieces reflecting the rich heritage and biodiversity of the Red Island.'}
              </p>
            </div>
            <div className="hidden md:flex gap-2">
              <button
                type="button"
                aria-label="Affichage grille"
                onClick={() => setAffichage('grille')}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                  affichage === 'grille'
                    ? 'bg-surface-container text-on-surface'
                    : 'text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                <Icon name="grid_view" />
              </button>
              <button
                type="button"
                aria-label="Affichage liste"
                onClick={() => setAffichage('liste')}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                  affichage === 'liste'
                    ? 'bg-surface-container text-on-surface'
                    : 'text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                <Icon name="view_list" />
              </button>
            </div>
          </div>

          {erreur && <EtatErreur erreur={erreur} onReessayer={recharger} />}

          {!erreur && chargement && cumul.length === 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-12">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="flex flex-col gap-4">
                  <Squelette className="w-full aspect-[4/5] rounded-2xl" />
                  <Squelette className="h-4 w-1/3" />
                  <Squelette className="h-6 w-2/3" />
                </div>
              ))}
            </div>
          )}

          {!erreur && !chargement && produitsAffiches.length === 0 && (
            <EtatVide
              icone="search_off"
              titre="Aucune pièce trouvée"
              message={
                seulementFavoris
                  ? "Vous n'avez pas encore de favori dans cette sélection."
                  : 'Ajustez vos filtres ou élargissez votre fourchette de prix.'
              }
              action={
                <Bouton
                  variante="fantome"
                  icone="filter_alt_off"
                  className="mt-2"
                  onClick={() => setParametresUrl(new URLSearchParams(), { replace: true })}
                >
                  Réinitialiser les filtres
                </Bouton>
              }
            />
          )}

          {produitsAffiches.length > 0 &&
            (affichage === 'grille' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-12">
                {produitsAffiches.map((produit) => (
                  <CarteProduit key={produit.id} produit={produit} />
                ))}
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {produitsAffiches.map((produit) => (
                  <LigneProduit key={produit.id} produit={produit} />
                ))}
              </div>
            ))}

          {encoreDesPages && !seulementFavoris && (
            <div className="mt-16 flex justify-center">
              <button
                type="button"
                onClick={() => setPage((actuelle) => actuelle + 1)}
                disabled={chargement}
                className="px-8 py-4 rounded-full border border-outline text-on-surface hover:border-primary hover:text-primary font-label-md text-label-md transition-colors flex items-center gap-3 disabled:opacity-60"
              >
                {chargement ? 'Chargement…' : 'Load More Pieces'}
                <Icon name={chargement ? 'progress_activity' : 'expand_more'} className={chargement ? 'animate-spin' : 'animate-bounce'} />
              </button>
            </div>
          )}

          {chargement && cumul.length > 0 && !encoreDesPages && <Chargement libelle="Mise à jour…" />}
        </div>
      </div>
    </div>
  )
}
