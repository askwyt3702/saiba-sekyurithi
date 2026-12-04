import './DialogFrame.css';
import './GameDialog.css';
import { useLayoutEffect, useRef, type ReactNode } from 'react';

export function GameDialog({ label, onClose, children, wide = false, full = false }: {
  label: string; onClose: () => void; children: ReactNode; wide?: boolean;
  /** 画面いっぱいに広げる(カード一覧など) */
  full?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => { element?.close(); };
  }, []);
  return <dialog ref={dialog} className={`db-ux-dialog${wide ? ' db-ux-dialog--wide' : ''}${full ? ' db-ux-dialog--full' : ' db-frame'}`} aria-label={label}
    onCancel={(event) => { event.preventDefault(); event.stopPropagation(); onClose(); }}
    onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="db-ux-dialog__body">{children}</div>
  </dialog>;
}
