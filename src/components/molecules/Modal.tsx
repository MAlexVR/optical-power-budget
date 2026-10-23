'use client';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  children: ReactNode;
  closeLabel?: string;
  wide?: boolean;
  footer?: ReactNode;
}

/** Native modal dialog: focus trap, Escape and inert background come from the browser. */
export default function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  closeLabel = 'Cerrar',
  wide = false,
  footer,
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onClose={() => onOpenChange(false)}
      onClick={(event) => {
        if (event.target === ref.current) onOpenChange(false);
      }}
    >
      <div className={wide ? 'modal-panel modal-panel-wide' : 'modal-panel'}>
        <header className="modal-header">
          <div>
            <h2 id={`${id}-title`}>{title}</h2>
            <p id={`${id}-description`}>{description}</p>
          </div>
          <button
            type="button"
            className="modal-x"
            aria-label={closeLabel}
            onClick={() => onOpenChange(false)}
          >
            <X size={20} />
          </button>
        </header>
        <div className="modal-body" tabIndex={0} role="region" aria-labelledby={`${id}-title`}>
          {children}
        </div>
        <footer className="modal-footer">
          {footer ?? (
            <button type="button" className="modal-close" onClick={() => onOpenChange(false)}>
              {closeLabel}
            </button>
          )}
        </footer>
      </div>
    </dialog>
  );
}
