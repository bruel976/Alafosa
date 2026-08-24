import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import Bouton from '../components/ui/Bouton.jsx'
import { ChampTexte, ZoneTexte } from '../components/ui/Champ.jsx'
import { BandeauErreur } from '../components/ui/Etats.jsx'
import SeparateurLamba from '../components/ui/SeparateurLamba.jsx'
import { api } from '../api/index.js'
import { useMutation } from '../hooks/useRequete.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useToasts } from '../context/ToastContext.jsx'
import { formatDate, nomComplet } from '../lib/format.js'
import { ROLES } from '../lib/statuts.js'

export default function VendorSettings() {
  const { utilisateur, rafraichir } = useAuth()
  const { succes } = useToasts()
  const [formulaire, setFormulaire] = useState({ nom_boutique: '', description: '' })
  const mutation = useMutation(api.boutiques.modifierMienne)

  useEffect(() => {
    setFormulaire({
      nom_boutique: utilisateur?.boutique?.nom_boutique ?? '',
      description: utilisateur?.boutique?.description ?? '',
    })
  }, [utilisateur])

  const champ = (nom) => ({
    value: formulaire[nom],
    onChange: (evenement) => setFormulaire((etat) => ({ ...etat, [nom]: evenement.target.value })),
    erreur: mutation.erreur?.messagePour?.(nom),
  })

  const soumettre = async (evenement) => {
    evenement.preventDefault()
    const reponse = await mutation.executer({
      nom_boutique: formulaire.nom_boutique,
      description: formulaire.description || null,
    })
    if (!reponse) return
    await rafraichir()
    succes('Boutique mise à jour.')
  }

  return (
    <div className="flex flex-col w-full px-8 py-10 gap-10">
      <div className="w-full max-w-4xl mx-auto flex flex-col gap-10">
        <div className="flex flex-col gap-2">
          <span className="text-label-md font-label-md text-primary tracking-[0.2em] uppercase">Boutique</span>
          <h1 className="font-display-lg text-display-lg text-on-surface">Paramètres</h1>
        </div>
        <SeparateurLamba />

        <form
          className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-sm p-8 flex flex-col gap-6"
          onSubmit={soumettre}
          noValidate
        >
          <div className="flex flex-col gap-1">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">Ma boutique</h2>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Ces informations sont visibles sur votre vitrine publique.
            </p>
          </div>
          {mutation.erreur && !mutation.erreur.estValidation && <BandeauErreur erreur={mutation.erreur} />}
          <ChampTexte id="nom_boutique" label="Nom de la boutique" requis {...champ('nom_boutique')} />
          <ZoneTexte id="description" label="Description" rows={5} aide="5000 caractères maximum." {...champ('description')} />
          <div className="flex justify-end">
            <Bouton type="submit" icone="save" enCours={mutation.chargement}>
              Enregistrer
            </Bouton>
          </div>
        </form>

        <div className="bg-surface-container rounded-2xl p-8 flex flex-col gap-4">
          <h2 className="font-headline-sm text-headline-sm text-on-surface">Mon compte</h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-body-md text-body-md">
            {[
              ['Nom', nomComplet(utilisateur)],
              ['Email', utilisateur?.email],
              ['Rôle', ROLES[utilisateur?.role] ?? utilisateur?.role],
              ['Inscription', formatDate(utilisateur?.date_inscription)],
            ].map(([libelle, valeur]) => (
              <div key={libelle} className="flex flex-col">
                <dt className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">{libelle}</dt>
                <dd className="text-on-surface">{valeur || '—'}</dd>
              </div>
            ))}
          </dl>
          <p className="font-label-sm text-label-sm text-on-surface-variant flex items-start gap-2 mt-2">
            <Icon name="info" className="text-[16px] mt-0.5" />
            L’API n’expose pas encore d’endpoint de mise à jour du profil : ces champs sont en lecture seule.
          </p>
        </div>
      </div>
    </div>
  )
}
