import { useNavigate } from 'react-router-dom'
import Bouton from '../components/ui/Bouton.jsx'
import { EtatVide } from '../components/ui/Etats.jsx'

export default function NonTrouvee() {
  const navigate = useNavigate()
  return (
    <div className="max-w-container-max mx-auto w-full px-margin-mobile lg:px-margin-desktop py-24">
      <EtatVide
        icone="explore_off"
        titre="Page introuvable"
        message="Cette page n’existe pas ou a été déplacée."
        action={
          <Bouton className="mt-2" icone="home" onClick={() => navigate('/')}>
            Retour au catalogue
          </Bouton>
        }
      />
    </div>
  )
}
