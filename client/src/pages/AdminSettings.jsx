import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import Bouton from '../components/ui/Bouton.jsx'
import { ChampSelection, ChampTexte } from '../components/ui/Champ.jsx'
import { BandeauErreur, Chargement, EtatErreur } from '../components/ui/Etats.jsx'
import SeparateurLamba from '../components/ui/SeparateurLamba.jsx'
import { api } from '../api/index.js'
import { useMutation, useRequete } from '../hooks/useRequete.js'
import { useToasts } from '../context/ToastContext.jsx'

const CHAMPS = [
  { cle: 'nom_site', label: 'Nom du site', type: 'texte' },
  { cle: 'devise_reference', label: 'Devise de référence', type: 'texte', aide: 'MGA par défaut.' },
  { cle: 'email_contact', label: 'Email de contact', type: 'email' },
  { cle: 'frais_livraison', label: 'Frais de livraison (MGA)', type: 'nombre' },
  { cle: 'delai_livraison_jours', label: 'Délai de livraison (jours)', type: 'nombre' },
]

export default function AdminSettings() {
  const { succes } = useToasts()
  const { data, chargement, erreur, recharger, setData } = useRequete(() => api.admin.parametres(), [])
  const mutation = useMutation(api.admin.modifierParametres)
  const [formulaire, setFormulaire] = useState({})

  useEffect(() => {
    if (data?.data) setFormulaire(data.data)
  }, [data])

  if (chargement) return <Chargement libelle="Chargement des paramètres…" className="min-h-[60vh]" />
  if (erreur) {
    return (
      <div className="px-8 py-10">
        <EtatErreur erreur={erreur} onReessayer={recharger} />
      </div>
    )
  }

  const champ = (cle) => ({
    value: formulaire[cle] ?? '',
    onChange: (evenement) => setFormulaire((etat) => ({ ...etat, [cle]: evenement.target.value })),
    erreur: mutation.erreur?.messagePour?.(`parametres.${cle}`),
  })

  const soumettre = async (evenement) => {
    evenement.preventDefault()
    const charge = {}
    CHAMPS.forEach(({ cle }) => {
      charge[cle] = String(formulaire[cle] ?? '')
    })
    charge.inscriptions_ouvertes = formulaire.inscriptions_ouvertes === '1' ? '1' : '0'
    const reponse = await mutation.executer(charge)
    if (!reponse) return
    setData({ data: reponse.data })
    succes('Paramètres mis à jour.')
  }

  return (
    <div className="flex flex-col w-full px-8 py-10 gap-10">
      <div className="w-full max-w-3xl mx-auto flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <span className="text-label-md font-label-md text-primary tracking-[0.2em] uppercase">Alafosa Central</span>
          <h1 className="font-display-lg text-display-lg text-on-surface">Paramètres</h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Ces valeurs alimentent le chiffrage des commandes (frais et délai de livraison).
          </p>
        </div>
        <SeparateurLamba />

        <form
          className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-sm p-8 flex flex-col gap-6"
          onSubmit={soumettre}
          noValidate
        >
          {mutation.erreur && !mutation.erreur.estValidation && <BandeauErreur erreur={mutation.erreur} />}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {CHAMPS.map((definition) => (
              <ChampTexte
                key={definition.cle}
                id={`parametre-${definition.cle}`}
                label={definition.label}
                aide={definition.aide}
                type={definition.type === 'email' ? 'email' : 'text'}
                inputMode={definition.type === 'nombre' ? 'numeric' : undefined}
                {...champ(definition.cle)}
              />
            ))}
            <ChampSelection
              id="parametre-inscriptions"
              label="Inscriptions ouvertes"
              options={[
                { value: '1', label: 'Oui' },
                { value: '0', label: 'Non' },
              ]}
              value={formulaire.inscriptions_ouvertes === '1' ? '1' : '0'}
              onChange={(evenement) => setFormulaire((etat) => ({ ...etat, inscriptions_ouvertes: evenement.target.value }))}
              erreur={mutation.erreur?.messagePour?.('parametres.inscriptions_ouvertes')}
            />
          </div>

          <p className="font-label-sm text-label-sm text-on-surface-variant flex items-start gap-2">
            <Icon name="info" className="text-[16px] mt-0.5" />
            Toute clé hors liste blanche est rejetée en 422 par l’API.
          </p>

          <div className="flex justify-end gap-3">
            <Bouton variante="secondaire" onClick={() => setFormulaire(data.data)} disabled={mutation.chargement}>
              Réinitialiser
            </Bouton>
            <Bouton type="submit" icone="save" enCours={mutation.chargement}>
              Enregistrer
            </Bouton>
          </div>
        </form>
      </div>
    </div>
  )
}
