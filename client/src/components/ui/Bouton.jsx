import Icon from '../Icon.jsx'

const VARIANTES = {
  primaire:
    'bg-primary text-on-primary hover:bg-on-primary-fixed-variant shadow-md hover:shadow-lg disabled:hover:bg-primary',
  secondaire:
    'border-2 border-outline-variant text-on-surface hover:bg-surface-container-high',
  fantome: 'border border-outline text-on-surface hover:border-primary hover:text-primary',
  discret: 'text-primary hover:text-primary-container',
  danger: 'bg-error text-on-error hover:bg-on-error-container shadow-md',
  clair: 'bg-surface-bright text-primary hover:bg-surface-container-low shadow-lg',
}

const TAILLES = {
  sm: 'px-4 py-2 text-label-sm font-label-sm',
  md: 'px-6 py-3 text-label-md font-label-md',
  lg: 'px-8 py-4 text-label-md font-label-md',
}

export default function Bouton({
  variante = 'primaire',
  taille = 'md',
  icone,
  iconeApres,
  enCours = false,
  className = '',
  children,
  type = 'button',
  ...rest
}) {
  const classes = [
    'rounded-full inline-flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed',
    VARIANTES[variante] ?? VARIANTES.primaire,
    TAILLES[taille] ?? TAILLES.md,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button className={classes} type={type} disabled={enCours || rest.disabled} {...rest}>
      {enCours ? (
        <Icon name="progress_activity" className="text-[18px] animate-spin" />
      ) : (
        icone && <Icon name={icone} className="text-[18px]" />
      )}
      {children}
      {iconeApres && !enCours && <Icon name={iconeApres} className="text-[18px]" />}
    </button>
  )
}

export function BoutonIcone({ icone, className = '', classeIcone = 'text-[20px]', libelle, rempli = false, ...rest }) {
  return (
    <button
      aria-label={libelle}
      title={libelle}
      className={`p-2 rounded-full text-on-surface-variant hover:bg-surface-container hover:text-primary transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${className}`}
      type="button"
      {...rest}
    >
      <Icon name={icone} className={classeIcone} filled={rempli} />
    </button>
  )
}
