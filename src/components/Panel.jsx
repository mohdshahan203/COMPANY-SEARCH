import { useLayoutEffect, useRef } from 'react'
import { X } from 'lucide-react'

/**
 * Side panel used for company details and for filters on small screens. The
 * browser's own <dialog> handles focus, Escape and blocking the page behind it.
 */
export default function Panel({ title, onClose, footer, children }) {
  const ref = useRef(null)

  // A layout effect closes the dialog while it is still on the page. Only then can the
  // browser return focus to the button that opened it.
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => event.target === ref.current && onClose()} // click on the backdrop
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-lg bg-surface text-body shadow-2xl"
    >
      <div className="flex h-full flex-col">
        <header className="flex items-center justify-between border-b border-line py-2 pr-2 pl-5">
          <h2 className="font-semibold text-ink">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-11 place-items-center rounded-lg text-muted hover:bg-canvas hover:text-ink"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto overscroll-contain p-5">{children}</div>
        {footer && <footer className="border-t border-line p-4">{footer}</footer>}
      </div>
    </dialog>
  )
}
