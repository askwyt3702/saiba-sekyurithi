import './GameDialog.css';
import { useLayoutEffect, useRef, type ReactNode } from 'react';

export function GameDialog({ label, onClose, children, wide = false }: {
  label: string; onClose: () => void; children: ReactNode; wide?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => { element?.close(); };
  }, []);
  return <dialog ref={dialog} className={`db-ux-dialog${wide ? ' db-ux-dialog--wide' : ''}`} aria-label={label}
    onCancel={(event) => { event.preventDefault(); event.stopPropagation(); onClose(); }}
    onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="db-ux-dialog__body">{children}</div>
  </dialog>;
}
