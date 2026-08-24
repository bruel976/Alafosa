import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import Bouton, { BoutonIcone } from '../components/ui/Bouton.jsx'
import Badge from '../components/ui/Badge.jsx'
import Modale, { ModaleConfirmation } from '../components/ui/Modale.jsx'
import { ChampTexte, ZoneTexte } from '../components/ui/Champ.jsx'
import { BandeauErreur, EtatErreur, EtatVide, Squelette } from '../components/ui/Etats.jsx'
import SeparateurLamba from '../components/ui/SeparateurLamba.jsx'
import { api } from '../api/index.js'
import { useMutation, useRequete } from '../hooks/useRequete.js'
import { useToasts } from '../context/ToastContext.jsx'
import { formatNombre } from '../lib/format.js'

function ModaleCategorie({ ouverte, onFermer, categorie, onEnregistre }) {
  const { succes } = useToasts()
  const enEdition = Boolean(categorie)
  const [formulaire, setFormulaire] = useState({ nom: '', description: '' })
  const mutation = useMutation(
    enEdition ? (donnees) => api.categories.modifier(categorie.id, donnees) : (donnees) => api.categories.creer(donnees),
  )

  useEffect(() => {
    if (!ouverte) return
    setFormulaire({ nom: categorie?.nom ?? '', description: categorie?.description ?? '' })
    mutation.setErreur(null)
  }, [ouverte, categorie])

  const champ = (nom) => ({
    value: formulaire[nom],
    onChange: (evenement) => setFormulaire((etat) => ({ ...etat, [nom]: evenement.target.value })),
    erreur: mutation.erreur?.messagePour?.(nom),
  })

  const soumettre = async (evenement) => {
    evenement.preventDefault()
    const reponse = await mutation.executer({ nom: formulaire.nom, description: formulaire.description || null })
    if (!reponse) return
    succes(enEdition ? 'Catégorie mise à jour.' : 'Catégorie créée.')
    onEnregistre?.()
    onFermer()
  }

  return (
    <Modale
      ouverte={ouverte}
      onFermer={onFermer}
      titre={enEdition ? `Modifier « ${categorie.nom} »` : 'Nouvelle catégorie'}
      taille="sm"
      pied={
        <>
          <Bouton variante="secondaire" onClick={onFermer} disabled={mutation.chargement}>
            Annuler
          </Bouton>
          <Bouton onClick={soumettre} enCours={mutation.chargement} icone="save">
            Enregistrer
          </Bouton>
        </>
      }
    >
      <form className="flex flex-col gap-5" onSubmit={soumettre} noValidate>
        {mutation.erreur && !mutation.erreur.estValidation && <BandeauErreur erreur={mutation.erreur} />}
        <ChampTexte id="categorie-nom" label="Nom" requis placeholder="Vannerie" {...champ('nom')} />
        <ZoneTexte id="categorie-description" label="Description" rows={3} {...champ('description')} />
      </form>
    </Modale>
  )
}

export default function AdminCategories() {
  const { succes } = useToasts()
  const { data, chargement, erreur, recharger } = useRequete(() => api.categories.liste({ per_page: 100 }), [])
  const suppression = useMutation(api.categories.supprimer)
  const [modaleOuverte, setModaleOuverte] = useState(false)
  const [categorieEnEdition, setCategorieEnEdition] = useState(null)
  const [categorieASupprimer, setCategorieASupprimer] = useState(null)

  const confirmerSuppression = async () => {
    const reponse = await suppression.executer(categorieASupprimer.id)
    if (!reponse) return
    succes('Catégorie supprimée.')
    setCategorieASupprimer(null)
    recharger()
  }

  return (
    <div className="flex flex-col w-full px-8 py-10 gap-10">
      <div className="w-full max-w-5xl mx-auto flex flex-col gap-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex flex-col gap-2">
            <span className="text-label-md font-label-md text-primary tracking-[0.2em] uppercase">Alafosa Central</span>
            <h1 className="font-display-lg text-display-lg text-on-surface">Catégories</h1>
            <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
              Une catégorie encore rattachée à des produits ne peut pas être supprimée (409 côté API).
            </p>
          </div>
          <Bouton
            icone="add"
            onClick={() => {
              setCategorieEnEdition(null)
              setModaleOuverte(true)
            }}
          >
            Nouvelle catégorie
          </Bouton>
        </div>
        <SeparateurLamba />

        {erreur && <EtatErreur erreur={erreur} onReessayer={recharger} />}
        {chargement && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Squelette key={index} className="h-28" />
            ))}
          </div>
        )}

        {!chargement && !erreur && (data?.data ?? []).length === 0 && (
          <EtatVide icone="category" titre="Aucune catégorie" message="Créez la première catégorie du catalogue." />
        )}

        {!chargement && !erreur && (data?.data ?? []).length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {data.data.map((categorie) => (
              <div
                key={categorie.id}
                className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-sm p-6 flex flex-col gap-3 group"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center">
                      <Icon name="category" className="text-[20px]" />
                    </span>
                    <h2 className="font-headline-sm text-headline-sm text-on-surface">{categorie.nom}</h2>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                    <BoutonIcone
                      icone="edit"
                      libelle="Modifier"
                      onClick={() => {
                        setCategorieEnEdition(categorie)
                        setModaleOuverte(true)
                      }}
                    />
                    <BoutonIcone
                      icone="delete"
                      libelle="Supprimer"
                      className="hover:bg-error-container hover:text-error"
                      onClick={() => setCategorieASupprimer(categorie)}
                    />
                  </div>
                </div>
                <p className="font-body-md text-body-md text-on-surface-variant flex-1">
                  {categorie.description || 'Aucune description.'}
                </p>
                <Badge classe="bg-surface-variant text-on-surface-variant" className="self-start">
                  {formatNombre(categorie.produits_count)} produit(s)
                </Badge>
              </div>
            ))}
          </div>
        )}
      </div>

      <ModaleCategorie
        ouverte={modaleOuverte}
        categorie={categorieEnEdition}
        onFermer={() => {
          setModaleOuverte(false)
          setCategorieEnEdition(null)
        }}
        onEnregistre={recharger}
      />

      <ModaleConfirmation
        ouverte={Boolean(categorieASupprimer)}
        onFermer={() => setCategorieASupprimer(null)}
        onConfirmer={confirmerSuppression}
        enCours={suppression.chargement}
        titre="Supprimer cette catégorie ?"
        libelleConfirmer="Supprimer"
        message={`« ${categorieASupprimer?.nom} » sera retirée. L'API refuse la suppression si des produits y sont encore rattachés.`}
      />
    </div>
  )
}
