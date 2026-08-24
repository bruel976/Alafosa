import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon.jsx'

export default function MenuActions({ actions = [], icone = 'more_vert', libelle = 'Actions' }) {
  const [ouvert, setOuvert] = useState(false)
  const conteneur = useRef(null)

  useEffect(() => {
    if (!ouvert) return undefined
    const surClic = (evenement) => {
      if (!conteneur.current?.contains(evenement.target)) setOuvert(false)
    }
    const surTouche = (evenement) => {
      if (evenement.key === 'Escape') setOuvert(false)
    }
    document.addEventListener('mousedown', surClic)
    document.addEventListener('keydown', surTouche)
    return () => {
      document.removeEventListener('mousedown', surClic)
      document.removeEventListener('keydown', surTouche)
    }
  }, [ouvert])

  const utilisables = actions.filter(Boolean)
  if (!utilisables.length) return null

  return (
    <div className="relative inline-block text-left" ref={conteneur}>
      <button
        type="button"
        aria-label={libelle}
        aria-haspopup="menu"
        aria-expanded={ouvert}
        onClick={() => setOuvert((etat) => !etat)}
        className="p-2 text-on-surface-variant hover:text-primary transition-colors rounded-full hover:bg-surface-variant/50"
      >
        <Icon name={icone} className="text-[20px]" />
      </button>
      {ouvert && (
        <div
          role="menu"
          className="absolute right-0 z-30 mt-1 w-56 origin-top-right rounded-xl bg-surface-container-lowest shadow-[0px_12px_32px_rgba(26,25,24,0.12)] border border-outline-variant/30 py-2"
        >
          {utilisables.map((action) => (
            <button
              key={action.libelle}
              role="menuitem"
              type="button"
              disabled={action.desactive}
              onClick={() => {
                setOuvert(false)
                action.onClick?.()
              }}
              className={`w-full text-left px-4 py-2.5 font-body-md text-body-md flex items-center gap-3 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                action.danger
                  ? 'text-error hover:bg-error-container/40'
                  : 'text-on-surface hover:bg-surface-container'
              }`}
            >
              {action.icone && <Icon name={action.icone} className="text-[18px]" />}
              {action.libelle}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
