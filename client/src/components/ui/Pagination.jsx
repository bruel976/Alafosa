import Icon from '../Icon.jsx'

export default function Pagination({ meta, onChangerPage, libelleObjet = 'éléments', className = '' }) {
  if (!meta || meta.last_page <= 1) {
    if (!meta?.total) return null
  }

  const page = meta.current_page ?? 1
  const dernierePage = meta.last_page ?? 1
  const pages = []
  const debut = Math.max(1, Math.min(page - 1, dernierePage - 2))
  for (let index = debut; index <= Math.min(debut + 2, dernierePage); index += 1) pages.push(index)

  return (
    <div className={`flex items-center justify-between gap-4 ${className}`}>
      <span className="font-label-sm text-label-sm text-on-surface-variant">
        {meta.total ? `Affichage ${meta.from}-${meta.to} sur ${meta.total} ${libelleObjet}` : `Aucun ${libelleObjet}`}
      </span>
      <div className="flex items-center gap-2">
        <button
          className="p-2 rounded-full text-on-surface-variant hover:bg-surface-container transition-colors disabled:opacity-50"
          disabled={page <= 1}
          onClick={() => onChangerPage(page - 1)}
          aria-label="Page précédente"
          type="button"
        >
          <Icon name="chevron_left" className="text-[20px]" />
        </button>
        <div className="flex items-center gap-1">
          {pages.map((numero) => (
            <button
              key={numero}
              type="button"
              aria-current={numero === page ? 'page' : undefined}
              onClick={() => onChangerPage(numero)}
              className={
                numero === page
                  ? 'w-8 h-8 rounded-full bg-primary text-on-primary font-label-md flex items-center justify-center'
                  : 'w-8 h-8 rounded-full text-on-surface-variant hover:bg-surface-container font-label-md flex items-center justify-center transition-colors'
              }
            >
              {numero}
            </button>
          ))}
        </div>
        <button
          className="p-2 rounded-full text-on-surface-variant hover:bg-surface-container transition-colors disabled:opacity-50"
          disabled={page >= dernierePage}
          onClick={() => onChangerPage(page + 1)}
          aria-label="Page suivante"
          type="button"
        >
          <Icon name="chevron_right" className="text-[20px]" />
        </button>
      </div>
    </div>
  )
}
