import { Icon } from './Icons';
import { Modal } from './Modal';

interface ConfirmModalProps {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  title,
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  destructive = true,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  return (
    <Modal onClose={onCancel}>
      <div
        className="anim-rise relative w-[min(440px,100%)] rounded-[18px] bg-white p-6 text-left shadow-xl max-[700px]:w-full max-[700px]:rounded-[18px_18px_0_0]"
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
      >
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close"
          className="z-ib absolute right-3 top-3 grid min-h-[38px] w-[38px] place-items-center rounded-full p-0 hover:bg-ink hover:text-white"
        >
          <Icon name="x" size={16} />
        </button>
        <h3 className="m-0 pr-10 text-[19px] font-semibold text-ink">{title}</h3>
        <p className="mt-2 text-[14px] leading-relaxed text-mut">{message}</p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] rounded-[10px] bg-bg px-5 text-[14px] font-medium text-ink"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[44px] rounded-[10px] px-5 text-[14px] font-semibold text-white ${
              destructive
                ? 'border-accent bg-accent hover:bg-[#6d0202]'
                : 'border-ink bg-ink hover:bg-black'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
