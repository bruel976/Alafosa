import Icon from '../Icon.jsx'

const BASE_SAISIE =
  'w-full bg-surface border border-outline-variant/60 rounded-lg px-4 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-shadow disabled:opacity-60'

function Enveloppe({ label, requis, erreur, aide, htmlFor, children }) {
  return (
    <div className="flex flex-col gap-2">
      {label && (
        <label className="font-label-md text-label-md text-on-surface uppercase tracking-wider" htmlFor={htmlFor}>
          {label}
          {requis && <span className="text-primary"> *</span>}
        </label>
      )}
      {children}
      {aide && !erreur && <p className="font-label-sm text-label-sm text-on-surface-variant">{aide}</p>}
      {erreur && (
        <p className="font-label-sm text-label-sm text-error flex items-center gap-1">
          <Icon name="error" className="text-[14px]" />
          {erreur}
        </p>
      )}
    </div>
  )
}

export function ChampTexte({ label, requis, erreur, aide, id, className = '', ...rest }) {
  return (
    <Enveloppe label={label} requis={requis} erreur={erreur} aide={aide} htmlFor={id}>
      <input
        id={id}
        className={`${BASE_SAISIE} ${erreur ? 'border-error focus:ring-error/30 focus:border-error' : ''} ${className}`}
        {...rest}
      />
    </Enveloppe>
  )
}

export function ZoneTexte({ label, requis, erreur, aide, id, rows = 4, className = '', ...rest }) {
  return (
    <Enveloppe label={label} requis={requis} erreur={erreur} aide={aide} htmlFor={id}>
      <textarea
        id={id}
        rows={rows}
        className={`${BASE_SAISIE} resize-y ${erreur ? 'border-error' : ''} ${className}`}
        {...rest}
      />
    </Enveloppe>
  )
}

export function ChampSelection({ label, requis, erreur, aide, id, options = [], className = '', ...rest }) {
  return (
    <Enveloppe label={label} requis={requis} erreur={erreur} aide={aide} htmlFor={id}>
      <select id={id} className={`${BASE_SAISIE} cursor-pointer ${erreur ? 'border-error' : ''} ${className}`} {...rest}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Enveloppe>
  )
}

export function ChampRecherche({ valeur, onChange, placeholder = 'Rechercher…', className = '' }) {
  return (
    <div className={`relative ${className}`}>
      <Icon name="search" className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]" />
      <input
        className="w-full bg-surface py-3 pl-12 pr-10 rounded-full text-body-md font-body-md text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none focus:ring-2 focus:ring-primary/20 shadow-sm transition-all"
        placeholder={placeholder}
        type="search"
        value={valeur}
        onChange={(evenement) => onChange(evenement.target.value)}
      />
      {valeur && (
        <button
          type="button"
          aria-label="Effacer la recherche"
          onClick={() => onChange('')}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary transition-colors"
        >
          <Icon name="close" className="text-[18px]" />
        </button>
      )}
    </div>
  )
}
