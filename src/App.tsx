import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { QuickViewModal } from './components/QuickViewModal';
import { SearchModal } from './components/SearchModal';
import { Toast, type ToastState } from './components/Toast';
import { navigateHash, useHash } from './hooks/useHashRoute';
import { destOf, modeName } from './lib/delivery';
import { spawnRipple, triggerBump } from './lib/effects';
import { pendCount } from './lib/format';
import { core, resolvePreProduct } from './lib/search';
import {
  applyUpdateToDb,
  initDb,
  loadCart,
  loadWish,
  saveDbAndCart,
  saveWish,
} from './lib/storage';
import { AdminPage } from './pages/AdminPage';
import { CartPage } from './pages/CartPage';
import { CatalogPage } from './pages/CatalogPage';
import { LoginPage } from './pages/LoginPage';
import { ProductPage } from './pages/ProductPage';
import { SavedPage } from './pages/SavedPage';
import { SupplierPage } from './pages/SupplierPage';
import type {
  AdminTab,
  CartLine,
  CheckoutDraft,
  Database,
  Product,
  Role,
  Settings,
  StockUpdate,
  SupplierTab,
} from './types';

export function App() {
  const hash = useHash();
  const [db, setDb] = useState<Database>(() => initDb());
  const [cart, setCart] = useState<CartLine[]>(() => loadCart());
  const [wish, setWish] = useState<Set<number>>(() => loadWish());
  const [query, setQuery] = useState('');
  const [league, setLeague] = useState('');
  const [role, setRole] = useState<Role>('');
  const [adminTab, setAdminTab] = useState<AdminTab>('Orders');
  const [supplierTab, setSupplierTab] = useState<SupplierTab>('Your jerseys');
  const [draft, setDraft] = useState<CheckoutDraft>({});
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickProduct, setQuickProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [quotaWarn, setQuotaWarn] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, linkText?: string, linkHref?: string) => {
    setToast({ message, linkText, linkHref });
    if (toastTimerRef.current != null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3500);
  }, []);

  // Persist db & cart to localStorage with quota check
  useEffect(() => {
    const { quotaExceeded } = saveDbAndCart(db, cart);
    setQuotaWarn(quotaExceeded);
  }, [db, cart]);

  // Global button ripple effect matching original HTML
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const btn = (e.target as HTMLElement | null)?.closest('button');
      if (btn) spawnRipple(btn, e.clientX, e.clientY, e.detail);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  // Scroll to top & hide toast on route change
  useEffect(() => {
    setToast(null);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [hash]);

  const toggleWish = useCallback((id: number) => {
    setWish((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      saveWish(next);
      return next;
    });
    triggerBump('a[href="#saved"].z-ic');
  }, []);

  const handleGoLeague = useCallback((lg: string) => {
    setLeague(lg === 'All' ? '' : lg);
    navigateHash('catalog');
  }, []);

  const handleContact = useCallback(() => {
    window.open(
      `https://wa.me/${db.s.phone}?text=${encodeURIComponent('Hi zoid, I have a question.')}`,
      '_blank',
      'noopener'
    );
  }, [db.s.phone]);

  const handleAddToCart = useCallback(
    ({
      product,
      size,
      qty,
      nm,
      no,
      pre,
      customImg,
    }: {
      product: Product;
      size: string;
      qty: number;
      nm: string;
      no: string;
      pre: boolean;
      customImg?: string;
    }) => {
      setDb((prev) =>
        prev.p.some((x) => x.id === product.id)
          ? prev
          : { ...prev, p: [...prev.p, { ...product, v: 0 }] }
      );
      setCart((prev) => [
        ...prev,
        {
          id: product.id,
          size,
          qty,
          nm,
          no,
          x: [nm, no].filter(Boolean).join(' '),
          pre: pre ? 1 : 0,
          ...(customImg ? { customImg } : {}),
        },
      ]);
    },
    []
  );

  const handleUpdateQty = useCallback((idx: number, delta: number) => {
    setCart((prev) =>
      prev.map((item, i) =>
        i === idx ? { ...item, qty: Math.min(10, Math.max(1, item.qty + delta)) } : item
      )
    );
  }, []);

  const handleRemoveCartItem = useCallback((idx: number) => {
    setCart((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const handlePlaceOrder = useCallback(
    ({
      no,
      snap,
      text,
      d,
      productTotal,
      customTotal,
      fee,
      total,
      distKm,
    }: {
      no: string;
      snap: CartLine[];
      text: string;
      d: CheckoutDraft;
      productTotal: number;
      customTotal: number;
      fee: number;
      total: number;
      distKm?: number | null;
    }) => {
      setDb((prev) => ({
        ...prev,
        o: [
          {
            no,
            text,
            status: 'New',
            pre: snap.some((c) => c.pre) ? 1 : 0,
            email: d.em,
            productTotal,
            customTotal,
            deliveryFee: fee,
            total,
            distKm: distKm ?? null,
            items: snap.map((c) => ({ ...c })),
            customerName: d.n || '',
            customerPhone: d.ph || '',
            destination: destOf(d),
            mode: modeName(d),
            createdAt: Date.now(),
          },
          ...prev.o,
        ],
      }));
      setCart([]);
      setDraft({});
    },
    []
  );

  const handleLogin = useCallback(
    (nextRole: Exclude<Role, ''>) => {
      setRole(nextRole);
      if (nextRole === 'admin' && pendCount(db.u)) {
        setAdminTab('Updates');
      }
      navigateHash(nextRole);
    },
    [db.u]
  );

  const handleOrderStatus = useCallback((idx: number, status: string) => {
    setDb((prev) => ({
      ...prev,
      o: prev.o.map((o, i) => (i === idx ? { ...o, status } : o)),
    }));
  }, []);

  const handleMarkSupplierSent = useCallback((idx: number, supplier: 'lagos' | 'ph') => {
    const now = Date.now();
    setDb((prev) => ({
      ...prev,
      o: prev.o.map((o, i) =>
        i === idx
          ? supplier === 'lagos'
            ? { ...o, sentToLagosAt: now }
            : { ...o, sentToPhAt: now }
          : o
      ),
    }));
  }, []);

  const handleApproveUpdate = useCallback(
    (u: StockUpdate) => {
      setDb((prev) => {
        const { db: next, isNew } = applyUpdateToDb(prev, u);
        window.setTimeout(() => {
          showToast(
            isNew
              ? 'Added to the shop. Set the price and photos in Products.'
              : 'Stock pushed to the shop.'
          );
        }, 0);
        return next;
      });
    },
    [showToast]
  );

  const handleRejectUpdate = useCallback((id: number) => {
    setDb((prev) => ({
      ...prev,
      u: prev.u.map((u) => (u.id === id ? { ...u, st: 'Rejected' } : u)),
    }));
  }, []);

  const handleSaveProduct = useCallback((product: Product) => {
    setDb((prev) => {
      const idx = prev.p.findIndex((x) => x.id === product.id);
      const nextP =
        idx < 0 ? [...prev.p, product] : prev.p.map((x, i) => (i === idx ? product : x));
      return { ...prev, p: nextP };
    });
  }, []);

  const handleSaveSettings = useCallback((settings: Settings) => {
    setDb((prev) => ({ ...prev, s: settings }));
  }, []);

  const handleSubmitSupplierUpdate = useCallback(
    ({
      kind,
      pid,
      name,
      league: lg,
      sizes,
    }: {
      kind: 'update' | 'new';
      pid?: number;
      name: string;
      league: string;
      sizes: Record<string, number>;
    }) => {
      setDb((prev) => {
        const filtered = prev.u.filter(
          (u) =>
            !(
              u.st === 'Pending' &&
              (pid != null ? u.pid === pid : core(u.name) === core(name))
            )
        );
        const entry: StockUpdate = {
          id: Date.now(),
          k: kind,
          pid,
          name,
          league: lg,
          sizes,
          st: 'Pending',
          at: Date.now(),
        };
        return { ...prev, u: [entry, ...filtered] };
      });
    },
    []
  );

  const cartCount = useMemo(() => cart.reduce((a, c) => a + c.qty, 0), [cart]);

  const matchedProduct = useMemo(
    () => db.p.find((p) => `p${p.id}` === hash && p.pub) || null,
    [db.p, hash]
  );

  const preProduct = useMemo(() => {
    if (!hash.startsWith('pre-')) return null;
    let raw = '';
    try {
      raw = decodeURIComponent(hash.slice(4));
    } catch {
      raw = '';
    }
    return resolvePreProduct(db.p, raw);
  }, [db.p, hash]);

  const renderMain = () => {
    if (matchedProduct) {
      return (
        <ProductPage
          product={matchedProduct}
          products={db.p}
          settings={db.s}
          wish={wish}
          onToggleWish={toggleWish}
          onAddToCart={handleAddToCart}
          onToast={showToast}
        />
      );
    }
    if (hash.startsWith('pre-')) {
      if (preProduct) {
        return (
          <ProductPage
            product={preProduct}
            products={db.p}
            settings={db.s}
            wish={wish}
            onToggleWish={toggleWish}
            onAddToCart={handleAddToCart}
            onToast={showToast}
          />
        );
      }
      return (
        <CatalogPage
          products={db.p}
          settings={db.s}
          query={query}
          league={league}
          wish={wish}
          onQueryChange={setQuery}
          onLeagueChange={setLeague}
          onToggleWish={toggleWish}
        />
      );
    }
    if (hash === 'admin') {
      return role === 'admin' ? (
        <AdminPage
          db={db}
          tab={adminTab}
          onTabChange={setAdminTab}
          onLogout={() => setRole('')}
          onOrderStatus={handleOrderStatus}
          onMarkSupplierSent={handleMarkSupplierSent}
          onApproveUpdate={handleApproveUpdate}
          onRejectUpdate={handleRejectUpdate}
          onSaveProduct={handleSaveProduct}
          onSaveSettings={handleSaveSettings}
          onToast={showToast}
        />
      ) : (
        <LoginPage target="admin" onLogin={handleLogin} />
      );
    }
    if (hash === 'supplier') {
      return role === 'supplier' ? (
        <SupplierPage
          db={db}
          tab={supplierTab}
          onTabChange={setSupplierTab}
          onLogout={() => setRole('')}
          onSubmitUpdate={handleSubmitSupplierUpdate}
          onToast={showToast}
        />
      ) : (
        <LoginPage target="supplier" onLogin={handleLogin} />
      );
    }
    if (hash === 'cart') {
      return (
        <CartPage
          cart={cart}
          products={db.p}
          settings={db.s}
          draft={draft}
          onDraftChange={setDraft}
          onUpdateQty={handleUpdateQty}
          onRemove={handleRemoveCartItem}
          onPlaceOrder={handlePlaceOrder}
          onBrowse={() => handleGoLeague('')}
          onToast={showToast}
        />
      );
    }
    if (hash === 'saved') {
      return (
        <SavedPage
          products={db.p}
          wish={wish}
          onToggleWish={toggleWish}
          onBrowse={() => handleGoLeague('')}
        />
      );
    }
    return (
      <CatalogPage
        products={db.p}
        settings={db.s}
        query={query}
        league={league}
        wish={wish}
        onQueryChange={setQuery}
        onLeagueChange={setLeague}
        onToggleWish={toggleWish}
      />
    );
  };

  return (
    <>
      <Header
        currentHash={hash}
        savedCount={wish.size}
        cartCount={cartCount}
        onOpenSearch={() => setSearchOpen(true)}
      />
      <main id="app" className="m-auto min-h-[70vh] max-w-[1280px] px-[5%] pb-14 pt-6">
        {quotaWarn && (
          <p className="mb-3 rounded-[12px] border border-line bg-white p-4" role="status">
            Storage is full. Use fewer or smaller photos.
          </p>
        )}
        {renderMain()}
      </main>
      <Toast toast={toast} />
      <Footer onGoLeague={handleGoLeague} onContact={handleContact} />

      {searchOpen && (
        <SearchModal
          products={db.p}
          onClose={() => setSearchOpen(false)}
          onSelectLeague={handleGoLeague}
        />
      )}

      {quickProduct && (
        <QuickViewModal
          product={quickProduct}
          settings={db.s}
          onClose={() => setQuickProduct(null)}
          onAdd={(size) => {
            setCart((prev) => [...prev, { id: quickProduct.id, size, qty: 1, x: '' }]);
            showToast('Added to cart', 'View cart', '#cart');
          }}
        />
      )}
    </>
  );
}

export default App;
