import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import Icon from '../components/Icon.jsx'

const ToastContext = createContext(null)

const STYLES = {
  succes: { classe: 'bg-tertiary text-on-tertiary', icone: 'check_circle' },
  erreur: { classe: 'bg-error text-on-error', icone: 'error' },
  info: { classe: 'bg-inverse-surface text-inverse-on-surface', icone: 'info' },
}

let compteur = 0

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const retirer = useCallback((id) => setToasts((liste) => liste.filter((t) => t.id !== id)), [])

  const notifier = useCallback(
    (message, type = 'info', duree = 4500) => {
      const id = ++compteur
      setToasts((liste) => [...liste, { id, message, type }])
      setTimeout(() => retirer(id), duree)
      return id
    },
    [retirer],
  )

  const valeur = useMemo(
    () => ({
      notifier,
      succes: (message) => notifier(message, 'succes'),
      erreur: (message) => notifier(message, 'erreur'),
      info: (message) => notifier(message, 'info'),
    }),
    [notifier],
  )

  return (
    <ToastContext.Provider value={valeur}>
      {children}
      <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3 w-[min(92vw,380px)]" role="status" aria-live="polite">
        {toasts.map((toast) => {
          const style = STYLES[toast.type] ?? STYLES.info
          return (
            <div
              key={toast.id}
              className={`${style.classe} rounded-xl px-4 py-3 shadow-[0px_12px_32px_rgba(26,25,24,0.12)] flex items-start gap-3 font-body-md text-body-md`}
            >
              <Icon name={style.icone} className="text-[20px] mt-0.5 shrink-0" />
              <span className="flex-1">{toast.message}</span>
              <button className="opacity-70 hover:opacity-100 transition-opacity" onClick={() => retirer(toast.id)} aria-label="Fermer">
                <Icon name="close" className="text-[18px]" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToasts() {
  const contexte = useContext(ToastContext)
  if (!contexte) throw new Error('useToasts doit être utilisé dans un ToastProvider.')
  return contexte
}
