export const STATUTS_COMMANDE = {
  en_attente: { label: 'En attente', classe: 'bg-secondary-container text-on-secondary-container' },
  confirmee: { label: 'Confirmée', classe: 'bg-tertiary-container/20 text-tertiary' },
  en_preparation: { label: 'En préparation', classe: 'bg-tertiary-container/20 text-tertiary' },
  expediee: { label: 'Expédiée', classe: 'bg-surface-variant text-on-surface-variant' },
  livree: { label: 'Livrée', classe: 'bg-tertiary-fixed text-on-tertiary-fixed' },
  annulee: { label: 'Annulée', classe: 'bg-error-container text-on-error-container' },
}

export const STATUTS_LIVRAISON = {
  en_preparation: { label: 'En préparation' },
  expediee: { label: 'Expédiée' },
  en_transit: { label: 'En transit' },
  livree: { label: 'Livrée' },
  echec: { label: 'Échec' },
}

export function libelleStatutCommande(statut) {
  return STATUTS_COMMANDE[statut]?.label ?? statut ?? '—'
}

export function classeStatutCommande(statut) {
  return STATUTS_COMMANDE[statut]?.classe ?? 'bg-surface-variant text-on-surface-variant'
}

export function libelleStatutLivraison(statut) {
  return STATUTS_LIVRAISON[statut]?.label ?? statut ?? '—'
}

export const ROLES = {
  client: 'Client',
  vendeur: 'Vendeur',
  administrateur: 'Administrateur',
}
