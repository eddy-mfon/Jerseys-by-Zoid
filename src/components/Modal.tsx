import { useEffect, useRef, type ReactNode } from 'react';

interface ModalProps {
  onClose: () => void;
  top?: boolean;
  children: ReactNode;
}

export function Modal({ onClose, top = false, children }: ModalProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    prevFocusRef.current = document.activeElement as HTMLElement | null;
    const focusTarget = wrapRef.current?.querySelector<HTMLElement>('input,button');
    focusTarget?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      prevFocusRef.current?.focus?.();
    };
  }, [onClose]);

  return (
    <div
      ref={wrapRef}
      className={`anim-fade fixed inset-0 z-20 grid place-items-center bg-[#1c211eb3] p-5 backdrop-blur-[4px] ${
        top
          ? 'items-start pt-[10vh]'
          : 'max-[700px]:items-end max-[700px]:p-0'
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {children}
    </div>
  );
}
