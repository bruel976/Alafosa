import Icon from '../Icon.jsx'
import Bouton from './Bouton.jsx'
import { ApiError, EndpointAbsentError, ReseauError } from '../../api/index.js'

export function Chargement({ libelle = 'Chargement…', className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 py-16 text-on-surface-variant ${className}`}>
      <Icon name="progress_activity" className="text-[32px] animate-spin text-primary" />
      <p className="font-label-md text-label-md">{libelle}</p>
    </div>
  )
}

export function Squelette({ className = '' }) {
  return <div className={`animate-pulse bg-surface-container-high/70 rounded-xl ${className}`}></div>
}

export function EtatVide({ icone = 'inbox', titre, message, action, className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 py-16 px-6 text-center ${className}`}>
      <div className="w-14 h-14 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant">
        <Icon name={icone} className="text-[24px]" />
      </div>
      <h3 className="font-headline-sm text-headline-sm text-on-surface">{titre}</h3>
      {message && <p className="font-body-md text-body-md text-on-surface-variant max-w-md">{message}</p>}
      {action}
    </div>
  )
}

function messageErreur(erreur) {
  if (erreur instanceof EndpointAbsentError) return erreur.message
  if (erreur instanceof ReseauError) return erreur.message
  if (erreur instanceof ApiError) return erreur.message
  return erreur?.message || 'Une erreur inattendue est survenue.'
}

export function EtatErreur({ erreur, onReessayer, className = '' }) {
  const absent = erreur instanceof EndpointAbsentError
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 py-14 px-6 text-center rounded-2xl border ${
        absent ? 'border-outline-variant/40 bg-surface-container-low' : 'border-error/20 bg-error-container/30'
      } ${className}`}
    >
      <div
        className={`w-14 h-14 rounded-full flex items-center justify-center ${
          absent ? 'bg-secondary-container text-on-secondary-container' : 'bg-error-container text-on-error-container'
        }`}
      >
        <Icon name={absent ? 'link_off' : 'error'} className="text-[24px]" />
      </div>
      <h3 className="font-headline-sm text-headline-sm text-on-surface">
        {absent ? 'Endpoint non disponible' : 'Chargement impossible'}
      </h3>
      <p className="font-body-md text-body-md text-on-surface-variant max-w-lg">{messageErreur(erreur)}</p>
      {erreur instanceof ApiError && erreur.code && (
        <span className="font-label-sm text-label-sm text-on-surface-variant/70">code : {erreur.code}</span>
      )}
      {onReessayer && !absent && (
        <Bouton variante="fantome" icone="refresh" onClick={onReessayer} className="mt-2">
          Réessayer
        </Bouton>
      )}
    </div>
  )
}

export function BandeauErreur({ erreur, className = '' }) {
  if (!erreur) return null
  return (
    <div
      className={`flex items-start gap-3 rounded-lg bg-error-container/60 border border-error/20 px-4 py-3 font-body-md text-body-md text-on-error-container ${className}`}
    >
      <Icon name="error" className="text-[20px] shrink-0 mt-0.5" />
      <span>{messageErreur(erreur)}</span>
    </div>
  )
}
