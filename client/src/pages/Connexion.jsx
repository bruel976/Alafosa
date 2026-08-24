import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Bouton from '../components/ui/Bouton.jsx'
import { ChampTexte } from '../components/ui/Champ.jsx'
import { BandeauErreur } from '../components/ui/Etats.jsx'
import SeparateurLamba from '../components/ui/SeparateurLamba.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useToasts } from '../context/ToastContext.jsx'
import { useMutation } from '../hooks/useRequete.js'
import { MODE_DEMO } from '../api/index.js'
import { nomComplet } from '../lib/format.js'

const DESTINATIONS = {
  administrateur: '/admin/users',
  vendeur: '/vendor/dashboard',
  client: '/mes-commandes',
}

export default function Connexion() {
  const { connexion } = useAuth()
  const { succes } = useToasts()
  const navigate = useNavigate()
  const [parametresUrl] = useSearchParams()
  const [formulaire, setFormulaire] = useState({ email: '', mot_de_passe: '' })
  const { executer, chargement, erreur } = useMutation(connexion)

  const champ = (nom) => ({
    value: formulaire[nom],
    onChange: (evenement) => setFormulaire((etat) => ({ ...etat, [nom]: evenement.target.value })),
    erreur: erreur?.messagePour?.(nom),
  })

  const soumettre = async (evenement) => {
    evenement.preventDefault()
    const utilisateur = await executer(formulaire)
    if (!utilisateur) return
    succes(`Bienvenue ${nomComplet(utilisateur)}.`)
    const suite = parametresUrl.get('suite')
    navigate(suite || DESTINATIONS[utilisateur.role] || '/', { replace: true })
  }

  return (
    <div className="max-w-container-max mx-auto w-full px-margin-mobile lg:px-margin-desktop py-16 flex justify-center">
      <div className="w-full max-w-lg bg-surface-container-lowest rounded-3xl shadow-[0px_4px_20px_rgba(26,25,24,0.05)] border border-outline-variant/20 p-8 sm:p-10 flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <span className="text-label-md font-label-md text-primary tracking-[0.2em] uppercase">Alafosa</span>
          <h1 className="text-headline-md font-headline-md text-on-surface">Connexion</h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Accédez à votre espace client, vendeur ou administrateur.
          </p>
        </div>
        <SeparateurLamba />
        <form className="flex flex-col gap-5" onSubmit={soumettre} noValidate>
          {erreur && !erreur.estValidation && <BandeauErreur erreur={erreur} />}
          <ChampTexte id="email" label="Email" type="email" autoComplete="email" requis placeholder="vous@exemple.mg" {...champ('email')} />
          <ChampTexte
            id="mot_de_passe"
            label="Mot de passe"
            type="password"
            autoComplete="current-password"
            requis
            placeholder="••••••••"
            {...champ('mot_de_passe')}
          />
          <Bouton type="submit" enCours={chargement} iconeApres="arrow_forward" className="w-full">
            Se connecter
          </Bouton>
        </form>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Pas encore de compte ?{' '}
          <Link className="text-primary font-label-md hover:underline" to="/inscription">
            Créer un compte
          </Link>
        </p>
        {MODE_DEMO && (
          <div className="rounded-xl bg-secondary-container/40 border border-secondary/20 p-4 flex flex-col gap-1">
            <p className="font-label-md text-label-md text-on-secondary-container uppercase tracking-wider">
              Comptes de démonstration
            </p>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Mot de passe commun : <code className="font-label-md">password</code>
            </p>
            <ul className="font-body-md text-body-md text-on-surface-variant list-disc pl-5">
              <li>admin@artisanmada.mg — administrateur</li>
              <li>vendeur@artisanmada.mg — vendeur</li>
              <li>client@artisanmada.mg — client</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
