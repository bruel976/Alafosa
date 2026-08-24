const NOMBRE = new Intl.NumberFormat('fr-FR')

export function formatMontant(montant, devise = 'MGA') {
  if (montant === null || montant === undefined || Number.isNaN(Number(montant))) return '—'
  return `${devise} ${NOMBRE.format(Number(montant))}`
}

export function formatNombre(valeur) {
  if (valeur === null || valeur === undefined) return '—'
  return NOMBRE.format(Number(valeur))
}

export function formatDate(iso) {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function initiales(nom = '', prenom = '') {
  const source = `${prenom || ''} ${nom || ''}`.trim() || nom || ''
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((mot) => mot.charAt(0).toUpperCase())
    .join('')
}

export function nomComplet(utilisateur) {
  if (!utilisateur) return ''
  return [utilisateur.prenom, utilisateur.nom].filter(Boolean).join(' ')
}
