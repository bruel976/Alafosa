import { useEffect } from 'react'
import Icon from '../Icon.jsx'
import Bouton from './Bouton.jsx'

export default function Modale({ ouverte, onFermer, titre, sousTitre, taille = 'md', pied, children }) {
  useEffect(() => {
    if (!ouverte) return undefined
    const surTouche = (evenement) => {
      if (evenement.key === 'Escape') onFermer?.()
    }
    document.addEventListener('keydown', surTouche)
    const overflowInitial = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', surTouche)
      document.body.style.overflow = overflowInitial
    }
  }, [ouverte, onFermer])

  if (!ouverte) return null

  const largeurs = { sm: 'max-w-md', md: 'max-w-2xl', lg: 'max-w-4xl' }

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto p-4 sm:p-8">
      <div
        className="fixed inset-0 bg-inverse-surface/40 backdrop-blur-sm"
        onClick={onFermer}
        aria-hidden="true"
      ></div>
      <div
        className={`relative z-10 w-full ${largeurs[taille] ?? largeurs.md} my-auto bg-surface-container-lowest rounded-2xl shadow-[0px_12px_32px_rgba(26,25,24,0.12)] overflow-hidden`}
        role="dialog"
        aria-modal="true"
        aria-label={titre}
      >
        <div className="px-8 pt-8 pb-4 flex items-start justify-between gap-6 border-b border-outline-variant/30">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">{titre}</h2>
            {sousTitre && <p className="font-body-md text-body-md text-on-surface-variant">{sousTitre}</p>}
          </div>
          <button
            className="p-2 -mr-2 -mt-2 rounded-full text-on-surface-variant hover:bg-surface-container hover:text-primary transition-colors"
            onClick={onFermer}
            aria-label="Fermer"
            type="button"
          >
            <Icon name="close" className="text-[20px]" />
          </button>
        </div>
        <div className="px-8 py-6">{children}</div>
        {pied && <div className="px-8 py-5 bg-surface-container-low border-t border-outline-variant/30 flex justify-end gap-3">{pied}</div>}
      </div>
    </div>
  )
}

export function ModaleConfirmation({
  ouverte,
  onFermer,
  onConfirmer,
  titre = 'Confirmer l’action',
  message,
  libelleConfirmer = 'Confirmer',
  variante = 'danger',
  enCours = false,
}) {
  return (
    <Modale
      ouverte={ouverte}
      onFermer={onFermer}
      titre={titre}
      taille="sm"
      pied={
        <>
          <Bouton variante="secondaire" onClick={onFermer} disabled={enCours}>
            Annuler
          </Bouton>
          <Bouton variante={variante} onClick={onConfirmer} enCours={enCours}>
            {libelleConfirmer}
          </Bouton>
        </>
      }
    >
      <p className="font-body-md text-body-md text-on-surface-variant">{message}</p>
    </Modale>
  )
}
