import type { ReactNode } from 'react';

export function Modal({
  title,
  children,
  onClose,
  dismissable = true,
}: {
  title?: ReactNode;
  children: ReactNode;
  onClose?: () => void;
  dismissable?: boolean;
}) {
  return (
    <div
      className="modal-backdrop"
      onClick={() => {
        if (dismissable) onClose?.();
      }}
    >
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        {title && <div className="modal-title">{title}</div>}
        {children}
      </div>
    </div>
  );
}
