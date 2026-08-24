import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Bouton from '../components/ui/Bouton.jsx'
import { ChampTexte, ZoneTexte } from '../components/ui/Champ.jsx'
import { BandeauErreur } from '../components/ui/Etats.jsx'
import SeparateurLamba from '../components/ui/SeparateurLamba.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useToasts } from '../context/ToastContext.jsx'
import { useMutation } from '../hooks/useRequete.js'
import { nomComplet } from '../lib/format.js'

const ETAT_INITIAL = {
  nom: '',
  prenom: '',
  email: '',
  mot_de_passe: '',
  mot_de_passe_confirmation: '',
  role: 'client',
  adresse_livraison: '',
  nom_boutique: '',
  description_boutique: '',
}

export default function Inscription() {
  const { inscription } = useAuth()
  const { succes } = useToasts()
  const navigate = useNavigate()
  const [formulaire, setFormulaire] = useState(ETAT_INITIAL)
  const { executer, chargement, erreur } = useMutation(inscription)

  const estVendeur = formulaire.role === 'vendeur'

  const champ = (nom) => ({
    value: formulaire[nom],
    onChange: (evenement) => setFormulaire((etat) => ({ ...etat, [nom]: evenement.target.value })),
    erreur: erreur?.messagePour?.(nom),
  })

  const soumettre = async (evenement) => {
    evenement.preventDefault()
    const charge = {
      nom: formulaire.nom,
      prenom: formulaire.prenom,
      email: formulaire.email,
      mot_de_passe: formulaire.mot_de_passe,
      mot_de_passe_confirmation: formulaire.mot_de_passe_confirmation,
      role: formulaire.role,
    }
    if (formulaire.adresse_livraison) charge.adresse_livraison = formulaire.adresse_livraison
    if (estVendeur) {
      charge.nom_boutique = formulaire.nom_boutique
      if (formulaire.description_boutique) charge.description_boutique = formulaire.description_boutique
    }
    const utilisateur = await executer(charge)
    if (!utilisateur) return
    succes(`Compte créé. Bienvenue ${nomComplet(utilisateur)}.`)
    navigate(estVendeur ? '/vendor/dashboard' : '/catalogue', { replace: true })
  }

  return (
    <div className="max-w-container-max mx-auto w-full px-margin-mobile lg:px-margin-desktop py-16 flex justify-center">
      <div className="w-full max-w-2xl bg-surface-container-lowest rounded-3xl shadow-[0px_4px_20px_rgba(26,25,24,0.05)] border border-outline-variant/20 p-8 sm:p-10 flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <span className="text-label-md font-label-md text-primary tracking-[0.2em] uppercase">Rejoindre Alafosa</span>
          <h1 className="text-headline-md font-headline-md text-on-surface">Créer un compte</h1>
        </div>
        <SeparateurLamba />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { valeur: 'client', titre: 'Client', detail: 'Acheter les créations des artisans.', icone: 'shopping_bag' },
            { valeur: 'vendeur', titre: 'Vendeur', detail: 'Ouvrir une boutique et vendre.', icone: 'storefront' },
          ].map((option) => (
            <button
              key={option.valeur}
              type="button"
              onClick={() => setFormulaire((etat) => ({ ...etat, role: option.valeur }))}
              className={`text-left rounded-2xl p-5 border transition-all ${
                formulaire.role === option.valeur
                  ? 'border-primary bg-primary/5 shadow-sm'
                  : 'border-outline-variant/40 hover:border-outline'
              }`}
            >
              <span className="material-symbols-outlined text-primary">{option.icone}</span>
              <p className="font-label-md text-label-md text-on-surface mt-2 uppercase tracking-wider">{option.titre}</p>
              <p className="font-body-md text-body-md text-on-surface-variant">{option.detail}</p>
            </button>
          ))}
        </div>
        {erreur?.messagePour?.('role') && (
          <p className="font-label-sm text-label-sm text-error">{erreur.messagePour('role')}</p>
        )}

        <form className="flex flex-col gap-5" onSubmit={soumettre} noValidate>
          {erreur && !erreur.estValidation && <BandeauErreur erreur={erreur} />}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <ChampTexte id="prenom" label="Prénom" requis autoComplete="given-name" {...champ('prenom')} />
            <ChampTexte id="nom" label="Nom" requis autoComplete="family-name" {...champ('nom')} />
          </div>
          <ChampTexte id="email" label="Email" type="email" requis autoComplete="email" {...champ('email')} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <ChampTexte
              id="mot_de_passe"
              label="Mot de passe"
              type="password"
              requis
              autoComplete="new-password"
              aide="8 caractères minimum"
              {...champ('mot_de_passe')}
            />
            <ChampTexte
              id="mot_de_passe_confirmation"
              label="Confirmation"
              type="password"
              requis
              autoComplete="new-password"
              {...champ('mot_de_passe_confirmation')}
            />
          </div>

          {estVendeur ? (
            <>
              <ChampTexte id="nom_boutique" label="Nom de la boutique" requis {...champ('nom_boutique')} />
              <ZoneTexte
                id="description_boutique"
                label="Description de la boutique"
                rows={3}
                aide="Optionnel — 2000 caractères maximum."
                {...champ('description_boutique')}
              />
            </>
          ) : (
            <ChampTexte
              id="adresse_livraison"
              label="Adresse de livraison"
              aide="Optionnel — réutilisée par défaut à la commande."
              {...champ('adresse_livraison')}
            />
          )}

          <Bouton type="submit" enCours={chargement} iconeApres="arrow_forward" className="w-full">
            Créer mon compte
          </Bouton>
        </form>

        <p className="font-body-md text-body-md text-on-surface-variant">
          Déjà inscrit ?{' '}
          <Link className="text-primary font-label-md hover:underline" to="/connexion">
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  )
}
