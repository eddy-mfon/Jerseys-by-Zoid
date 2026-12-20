import { Icon, ZoidLogoMark } from './Icons';

interface HeaderProps {
  currentHash: string;
  savedCount: number;
  cartCount: number;
  onOpenSearch: () => void;
}

export function Header({ currentHash, savedCount, cartCount, onOpenSearch }: HeaderProps) {
  const activeKey = `#${currentHash || 'catalog'}`;

  return (
    <header className="sticky top-0 z-[9] flex items-center gap-1 border-b border-line bg-bg px-[5%] py-[10px] max-[760px]:justify-between max-[760px]:gap-0">
      <a
        className="inline-flex items-center gap-[9px] text-[30px] font-semibold tracking-[-0.04em] text-ink no-underline"
        href="#catalog"
        aria-label="Zoid home"
      >
        <ZoidLogoMark className="h-[0.9em] w-auto flex-none text-ink" />
        <span>
          Zoid<i className="not-italic text-accent">.</i>
        </span>
      </a>
      <span className="flex-1" />
      <button
        type="button"
        className="z-ic relative grid h-11 min-h-0 w-11 place-items-center rounded-full border-0 bg-transparent p-0 text-ink transition-[0.2s] hover:transform-none hover:bg-pill hover:shadow-none"
        onClick={onOpenSearch}
        aria-label="Search jerseys"
      >
        <Icon name="s" size={20} />
      </button>
      <a
        className="z-ic relative grid h-11 w-11 place-items-center rounded-full border-0 bg-transparent p-0 text-ink no-underline transition-[0.2s] hover:bg-pill"
        href="#saved"
        aria-label="Saved jerseys"
        aria-current={activeKey === '#saved' ? 'page' : undefined}
      >
        <Icon name="h" size={20} />
        <span
          id="sc"
          className={
            savedCount
              ? 'absolute right-0 top-[2px] grid h-4 min-w-[16px] place-items-center rounded-full bg-accent text-[10px] text-white'
              : 'hidden'
          }
        >
          {savedCount || ''}
        </span>
      </a>
      <a
        className="z-ic relative grid h-11 w-11 place-items-center rounded-full border-0 bg-transparent p-0 text-ink no-underline transition-[0.2s] hover:bg-pill"
        href="#cart"
        aria-label="Cart"
        aria-current={activeKey === '#cart' ? 'page' : undefined}
      >
        <Icon name="b" size={20} />
        <span
          id="cc"
          className={
            cartCount
              ? 'absolute right-0 top-[2px] grid h-4 min-w-[16px] place-items-center rounded-full bg-accent text-[10px] text-white'
              : 'hidden'
          }
        >
          {cartCount || ''}
        </span>
      </a>
    </header>
  );
}
