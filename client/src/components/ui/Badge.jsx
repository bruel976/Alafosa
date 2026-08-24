import { classeStatutCommande, libelleStatutCommande } from '../../lib/statuts.js'

const BASE = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-label-sm font-label-sm whitespace-nowrap'

export default function Badge({ children, classe = 'bg-surface-variant text-on-surface-variant', pastille, className = '' }) {
  return (
    <span className={`${BASE} ${classe} ${className}`}>
      {pastille && <span className={`w-1.5 h-1.5 rounded-full ${pastille}`}></span>}
      {children}
    </span>
  )
}

export function BadgeStatutCommande({ statut, className = '' }) {
  return (
    <Badge classe={classeStatutCommande(statut)} className={className}>
      {libelleStatutCommande(statut)}
    </Badge>
  )
}

export function BadgeActif({ actif, className = '' }) {
  return actif ? (
    <Badge classe="bg-tertiary-fixed text-on-tertiary-fixed" pastille="bg-tertiary" className={className}>
      Actif
    </Badge>
  ) : (
    <Badge classe="bg-error-container text-on-error-container" pastille="bg-error" className={className}>
      Désactivé
    </Badge>
  )
}
