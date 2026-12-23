import { ZoidLogoMark } from './Icons';

interface FooterProps {
  onGoLeague: (league: string) => void;
  onContact: () => void;
}

export function Footer({ onGoLeague, onContact }: FooterProps) {
  const linkCls =
    'mb-[6px] block text-[13px] text-mut no-underline hover:text-accent';

  return (
    <footer className="m-auto grid max-w-[1180px] grid-cols-[1.2fr_1fr_1fr_1.5fr] gap-8 border-t border-line px-[5%] pb-6 pt-10 max-[760px]:grid-cols-2">
      <div>
        <a
          className="mb-3 inline-flex items-center text-ink no-underline"
          href="#catalog"
          aria-label="zoid home"
        >
          <ZoidLogoMark className="h-[38px] w-auto flex-none text-ink" />
        </a>
        <p className="mb-3 text-[13px] text-mut">Kits for every match.</p>
      </div>
      <div>
        <h3 className="mb-[10px] text-[14px] font-semibold">Shop</h3>
        <a
          href="#catalog"
          className={linkCls}
          onClick={(e) => {
            e.preventDefault();
            onGoLeague('');
          }}
        >
          All jerseys
        </a>
        <a
          href="#catalog"
          className={linkCls}
          onClick={(e) => {
            e.preventDefault();
            onGoLeague('Premier League');
          }}
        >
          Premier League
        </a>
        <a
          href="#catalog"
          className={linkCls}
          onClick={(e) => {
            e.preventDefault();
            onGoLeague('La Liga');
          }}
        >
          La Liga
        </a>
        <a
          href="#catalog"
          className={linkCls}
          onClick={(e) => {
            e.preventDefault();
            onGoLeague('Serie A');
          }}
        >
          Serie A
        </a>
      </div>
      <div>
        <h3 className="mb-[10px] text-[14px] font-semibold">Customer care</h3>
        <a
          href="#"
          className={linkCls}
          onClick={(e) => {
            e.preventDefault();
            onContact();
          }}
        >
          Contact us
        </a>
        <a href="#cart" className={linkCls}>
          Your cart
        </a>
        <a href="#admin" className={linkCls}>
          Administrator
        </a>
        <a href="#supplier" className={linkCls}>
          Supply Chain
        </a>
      </div>
      <div>
        <h3 className="mb-[10px] text-[14px] font-semibold">Order help</h3>
        <p className="mb-3 text-[13px] text-mut">
          Questions about stock, sizes or delivery? Message us on WhatsApp.
        </p>
        <p className="my-[6px] text-[13px] font-semibold text-ink">+234 8111 085097</p>
        <a
          href="#"
          className="mb-[6px] block text-[13px] font-semibold text-ink no-underline hover:text-accent"
          onClick={(e) => {
            e.preventDefault();
            onContact();
          }}
        >
          Chat on WhatsApp →
        </a>
      </div>
      <div className="col-span-full border-t border-line pt-4 text-[12px] text-mut">
        © 2026. All rights reserved.
      </div>
    </footer>
  );
}
