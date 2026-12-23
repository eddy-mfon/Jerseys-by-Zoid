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
    <header className="sticky top-0 z-[9] grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-b border-line bg-bg/95 px-[5%] py-[10px] backdrop-blur-[6px]">
      <a
        className="inline-flex items-center justify-self-start font-poppins text-[30px] font-bold lowercase leading-none tracking-[-0.03em] text-ink no-underline"
        href="#catalog"
        aria-label="zoid home"
      >
        <span>
          zoid<i className="not-italic text-accent">.</i>
        </span>
      </a>

      <a
        href="#catalog"
        aria-label="zoid logo"
        className="grid h-10 w-10 place-items-center justify-self-center text-ink no-underline"
      >
        <ZoidLogoMark className="h-[28px] w-auto flex-none text-ink" />
      </a>

      <div className="flex items-center justify-self-end gap-1 max-[420px]:gap-0">
        <button
          type="button"
          className="z-ic relative grid h-11 min-h-0 w-11 place-items-center rounded-full border-0 bg-transparent p-0 text-ink transition-all duration-200 hover:-translate-y-0.5 hover:bg-pill hover:shadow-none active:scale-90"
          onClick={onOpenSearch}
          aria-label="Search jerseys"
        >
          <Icon name="s" size={20} />
        </button>
        <a
          className="z-ic relative grid h-11 w-11 place-items-center rounded-full border-0 bg-transparent p-0 text-ink no-underline transition-all duration-200 hover:-translate-y-0.5 hover:bg-pill active:scale-90"
          href="#saved"
          aria-label="Saved jerseys"
          aria-current={activeKey === '#saved' ? 'page' : undefined}
        >
          <Icon name="h" size={20} />
          <span
            id="sc"
            className={
              savedCount
                ? 'absolute right-0 top-[2px] grid h-4 min-w-[16px] place-items-center rounded-full bg-accent text-[10px] text-white transition-transform duration-200'
                : 'hidden'
            }
          >
            {savedCount || ''}
          </span>
        </a>
        <a
          className="z-ic relative grid h-11 w-11 place-items-center rounded-full border-0 bg-transparent p-0 text-ink no-underline transition-all duration-200 hover:-translate-y-0.5 hover:bg-pill active:scale-90"
          href="#cart"
          aria-label="Cart"
          aria-current={activeKey === '#cart' ? 'page' : undefined}
        >
          <Icon name="b" size={20} />
          <span
            id="cc"
            className={
              cartCount
                ? 'absolute right-0 top-[2px] grid h-4 min-w-[16px] place-items-center rounded-full bg-accent text-[10px] text-white transition-transform duration-200'
                : 'hidden'
            }
          >
            {cartCount || ''}
          </span>
        </a>
      </div>
    </header>
  );
}
