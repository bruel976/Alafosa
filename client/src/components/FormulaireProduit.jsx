import { useEffect, useState } from 'react'
import Modale from './ui/Modale.jsx'
import Bouton from './ui/Bouton.jsx'
import { ChampSelection, ChampTexte, ZoneTexte } from './ui/Champ.jsx'
import { BandeauErreur } from './ui/Etats.jsx'
import { api } from '../api/index.js'
import { useMutation, useRequete } from '../hooks/useRequete.js'
import { useToasts } from '../context/ToastContext.jsx'

const VIDE = { nom: '', description: '', prix: '', stock: '', categorie_id: '', photos: '' }

export default function FormulaireProduit({ ouverte, onFermer, produit, onEnregistre }) {
  const { succes } = useToasts()
  const [formulaire, setFormulaire] = useState(VIDE)
  const { data: categories } = useRequete(() => api.categories.liste({ per_page: 100 }), [])

  const enEdition = Boolean(produit)
  const mutation = useMutation(
    enEdition ? (donnees) => api.produits.modifier(produit.id, donnees) : (donnees) => api.produits.creer(donnees),
  )

  useEffect(() => {
    if (!ouverte) return
    setFormulaire(
      produit
        ? {
            nom: produit.nom ?? '',
            description: produit.description ?? '',
            prix: String(produit.prix ?? ''),
            stock: String(produit.stock ?? ''),
            categorie_id: String(produit.categorie?.id ?? ''),
            photos: (produit.photos ?? []).join('\n'),
          }
        : VIDE,
    )
    mutation.setErreur(null)
  }, [ouverte, produit])

  const champ = (nom) => ({
    value: formulaire[nom],
    onChange: (evenement) => setFormulaire((etat) => ({ ...etat, [nom]: evenement.target.value })),
    erreur: mutation.erreur?.messagePour?.(nom),
  })

  const soumettre = async (evenement) => {
    evenement.preventDefault()
    const photos = formulaire.photos
      .split('\n')
      .map((ligne) => ligne.trim())
      .filter(Boolean)
      .slice(0, 10)

    const reponse = await mutation.executer({
      nom: formulaire.nom,
      description: formulaire.description || null,
      prix: formulaire.prix === '' ? '' : Number(formulaire.prix),
      stock: formulaire.stock === '' ? '' : Number(formulaire.stock),
      categorie_id: formulaire.categorie_id,
      photos,
    })
    if (!reponse) return
    succes(enEdition ? 'Produit mis à jour.' : 'Produit créé.')
    onEnregistre?.(reponse.data)
    onFermer()
  }

  const optionsCategories = [
    { value: '', label: '— Choisir une catégorie —' },
    ...(categories?.data ?? []).map((categorie) => ({ value: String(categorie.id), label: categorie.nom })),
  ]

  return (
    <Modale
      ouverte={ouverte}
      onFermer={onFermer}
      titre={enEdition ? `Modifier « ${produit.nom} »` : 'Nouveau produit'}
      sousTitre={enEdition ? `Réf. #${produit.id}` : 'La fiche sera rattachée à votre boutique.'}
      pied={
        <>
          <Bouton variante="secondaire" onClick={onFermer} disabled={mutation.chargement}>
            Annuler
          </Bouton>
          <Bouton onClick={soumettre} enCours={mutation.chargement} icone="save">
            {enEdition ? 'Enregistrer' : 'Créer le produit'}
          </Bouton>
        </>
      }
    >
      <form className="flex flex-col gap-5" onSubmit={soumettre} noValidate>
        {mutation.erreur && !mutation.erreur.estValidation && <BandeauErreur erreur={mutation.erreur} />}
        <ChampTexte id="nom" label="Nom du produit" requis placeholder="Panier en raphia" {...champ('nom')} />
        <ZoneTexte id="description" label="Description" rows={4} placeholder="Matière, origine, technique…" {...champ('description')} />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <ChampTexte id="prix" label="Prix (MGA)" requis inputMode="decimal" placeholder="45000" {...champ('prix')} />
          <ChampTexte id="stock" label="Stock" requis inputMode="numeric" placeholder="12" {...champ('stock')} />
          <ChampSelection id="categorie_id" label="Catégorie" requis options={optionsCategories} {...champ('categorie_id')} />
        </div>
        <ZoneTexte
          id="photos"
          label="Photos"
          rows={3}
          placeholder={'/images/mon-produit.jpg'}
          aide="Un chemin par ligne, 10 maximum (l'API attend un tableau de chaînes)."
          {...champ('photos')}
        />
      </form>
    </Modale>
  )
}
