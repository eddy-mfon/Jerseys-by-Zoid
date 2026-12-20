import { Icon, type IconName } from './Icons';

interface EmptyStateProps {
  icon: IconName;
  title: string;
  description: string;
  onBrowse: () => void;
}

export function EmptyState({ icon, title, description, onBrowse }: EmptyStateProps) {
  return (
    <div className="py-[70px] text-center">
      <Icon name={icon} size={44} className="mx-auto mb-[14px] text-accent" />
      <h1 className="mb-[10px] text-[clamp(28px,4vw,38px)] font-medium leading-[1.15] tracking-[-0.02em]">
        {title}
      </h1>
      <p className="mx-auto mb-6 max-w-[30em] text-mut">{description}</p>
      <button
        type="button"
        className="inline-flex min-h-[50px] items-center justify-center gap-2 border-ink bg-ink px-[30px] font-medium text-white hover:bg-black"
        onClick={onBrowse}
      >
        Browse jerseys
      </button>
    </div>
  );
}
