import { useState, useCallback, useEffect } from 'react'

const ICONS = {
  success: <svg className="w-4 h-4 shrink-0" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>,
  error:   <svg className="w-4 h-4 shrink-0" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd"/></svg>,
  info:    <svg className="w-4 h-4 shrink-0" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd"/></svg>,
}
const STYLE = { success:'bg-sage-600 text-white', error:'bg-red-600 text-white', info:'bg-stone-700 text-white' }

function Toast({ toast, onRemove }) {
  const [vis, setVis] = useState(false)
  useEffect(() => {
    const t1 = setTimeout(() => setVis(true), 10)
    const t2 = setTimeout(() => { setVis(false); setTimeout(() => onRemove(toast.id), 300) }, toast.duration ?? 4000)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [toast.id, toast.duration, onRemove])

  return (
    <div role="alert" onClick={() => { setVis(false); setTimeout(() => onRemove(toast.id), 300) }}
         className={`flex items-center gap-3 min-w-64 max-w-sm px-4 py-3 rounded-2xl shadow-lg text-sm font-medium cursor-pointer select-none transition-all duration-300 ${STYLE[toast.type]??STYLE.info} ${vis?'opacity-100 translate-y-0':'opacity-0 translate-y-2'}`}>
      {ICONS[toast.type]}
      <span className="flex-1">{toast.message}</span>
    </div>
  )
}

export function ToastContainer({ toasts, onRemove }) {
  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-2 items-end pointer-events-none">
      {toasts.map(t => <div key={t.id} className="pointer-events-auto"><Toast toast={t} onRemove={onRemove}/></div>)}
    </div>
  )
}

let _id = 0
export function useToast() {
  const [toasts, setToasts] = useState([])
  const remove = useCallback(id => setToasts(p => p.filter(t => t.id !== id)), [])
  const add    = useCallback((type, message, duration) => {
    setToasts(p => [...p, { id: ++_id, type, message, duration }])
  }, [])
  return {
    toasts, removeToast: remove,
    toast: { success: (m,d) => add('success',m,d), error: (m,d) => add('error',m,d), info: (m,d) => add('info',m,d) }
  }
}
