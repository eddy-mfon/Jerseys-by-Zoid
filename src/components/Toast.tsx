export interface ToastState {
  message: string;
  linkText?: string;
  linkHref?: string;
}

export function Toast({ toast }: { toast: ToastState | null }) {
  if (!toast) return null;
  return (
    <div
      id="toast"
      role="status"
      className="fixed bottom-[calc(20px+env(safe-area-inset-bottom,0px))] left-1/2 z-[11] w-max max-w-[92vw] -translate-x-1/2 rounded-[8px] border-l-4 border-[#c01414] bg-ink px-[18px] py-3 text-white"
    >
      {toast.message}
      {toast.linkText && toast.linkHref && (
        <a href={toast.linkHref} className="ml-[14px] font-semibold text-white no-underline">
          {toast.linkText}
        </a>
      )}
    </div>
  );
}
