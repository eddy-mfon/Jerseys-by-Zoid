import { ZoidLogoMark } from './Icons';

interface ComingSoonProps {
  className?: string;
}

export function ComingSoon({ className = '' }: ComingSoonProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-[16px] border border-dashed border-line bg-white px-6 py-12 text-center sm:py-16 ${className}`}
      role="status"
    >
      <ZoidLogoMark className="mb-3 h-[42px] w-auto text-ink sm:h-[48px]" />
      <p className="m-0 text-[16px] font-medium tracking-[-0.01em] text-mut sm:text-[18px]">
        Coming soon
      </p>
    </div>
  );
}
