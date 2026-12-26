import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { QuickViewModal } from './components/QuickViewModal';
import { Toast, type ToastState } from './components/Toast';
import { KNOWN } from './data/catalog';
import { navigateHash, useHash } from './hooks/useHashRoute';
import { destOf, modeName } from './lib/delivery';
import { spawnRipple, triggerBump } from './lib/effects';
import { pendCount } from './lib/format';
import { buildWhatsAppUrl } from './lib/order';
import { core, resolvePreProduct } from './lib/search';
import {
  applyUpdateToDb,
  initDb,
  loadCart,
  loadWish,
  saveDbAndCart,
  saveWish,
} from './lib/storage';
import {
  buildDefaultStorefront,
  cloneStorefront,
  parseProductHash,
} from './lib/storefront';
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
  KnownClub,
  Product,
  Role,
  Settings,
  StockUpdate,
  StorefrontConfig,
  StorefrontSection,
  SupplierTab,
} from './types';

function syncProductInSections(
  sections: StorefrontSection[],
  productId: number,
  tickedIds: Set<string>
): StorefrontSection[] {
  return sections.map((sec) => {
    if (sec.isDefaultAllOther) return sec;
    const has = sec.productIds.includes(productId);
    const want = tickedIds.has(sec.id);
    if (has === want) return sec;
    if (want) {
      return { ...sec, productIds: [...sec.productIds, productId] };
    }
    const nextPrices = sec.sectionPrices ? { ...sec.sectionPrices } : undefined;
    if (nextPrices) delete nextPrices[productId];
    return {
      ...sec,
      productIds: sec.productIds.filter((id) => id !== productId),
      ...(nextPrices ? { sectionPrices: nextPrices } : {}),
    };
  });
}

export function App() {
  const hash = useHash();
  const [db, setDb] = useState<Database>(() => initDb());
  const [cart, setCart] = useState<CartLine[]>(() => loadCart());
  const [wish, setWish] = useState<Set<number>>(() => loadWish());
  const [query, setQuery] = useState('');
  const [league, setLeague] = useState('');
  const [role, setRole] = useState<Role>('');
  const [adminTab, setAdminTab] = useState<AdminTab>('Storefront');
  const [supplierTab, setSupplierTab] = useState<SupplierTab>('Your jerseys');
  const [draft, setDraft] = useState<CheckoutDraft>({});
  const [quickProduct, setQuickProduct] = useState<Product | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [quotaWarn, setQuotaWarn] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, linkText?: string, linkHref?: string) => {
    setToast({ message, linkText, linkHref });
    if (toastTimerRef.current != null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3500);
  }, []);

  const clubs = useMemo<KnownClub[]>(
    () => (db.clubs && db.clubs.length ? db.clubs : KNOWN),
    [db.clubs]
  );

  const storefrontLive = useMemo<StorefrontConfig>(
    () => db.storefrontLive || buildDefaultStorefront(db.p),
    [db.storefrontLive, db.p]
  );

  const storefrontDraft = useMemo<StorefrontConfig>(
    () => db.storefrontDraft || cloneStorefront(storefrontLive),
    [db.storefrontDraft, storefrontLive]
  );

  const activeStorefront = role === 'admin' && previewMode ? storefrontDraft : storefrontLive;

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
      buildWhatsAppUrl(db.s.phone, 'Hi zoid, I have a question.'),
      '_blank',
      'noopener,noreferrer'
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
      sectionId,
      sectionTitle,
      unitPrice,
    }: {
      product: Product;
      size: string;
      qty: number;
      nm: string;
      no: string;
      pre: boolean;
      customImg?: string;
      sectionId?: string;
      sectionTitle?: string;
      unitPrice?: number;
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
          name: product.n,
          size,
          qty,
          nm,
          no,
          x: [nm, no].filter(Boolean).join(' '),
          pre: pre ? 1 : 0,
          ...(customImg ? { customImg } : {}),
          ...(sectionId ? { sectionId } : {}),
          ...(sectionTitle ? { sectionTitle } : {}),
          ...(unitPrice != null ? { unitPrice } : {}),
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

  const handleLogout = useCallback(() => {
    setRole('');
    setPreviewMode(false);
  }, []);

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

  const handleSaveProduct = useCallback(
    (product: Product, sectionIds: string[]) => {
      setDb((prev) => {
        const idx = prev.p.findIndex((x) => x.id === product.id);
        const nextP =
          idx < 0 ? [...prev.p, product] : prev.p.map((x, i) => (i === idx ? product : x));
        const tickedSet = new Set(sectionIds);
        const curLive = prev.storefrontLive || buildDefaultStorefront(nextP);
        const curDraft = prev.storefrontDraft || cloneStorefront(curLive);
        return {
          ...prev,
          p: nextP,
          storefrontDraft: {
            ...curDraft,
            sections: syncProductInSections(curDraft.sections, product.id, tickedSet),
          },
          storefrontLive: {
            ...curLive,
            sections: syncProductInSections(curLive.sections, product.id, tickedSet),
          },
        };
      });
      showToast('Product saved.');
    },
    [showToast]
  );

  const handleDeleteProduct = useCallback(
    (productId: number) => {
      setDb((prev) => {
        const curLive = prev.storefrontLive || buildDefaultStorefront(prev.p);
        const curDraft = prev.storefrontDraft || cloneStorefront(curLive);
        const strip = (cfg: StorefrontConfig): StorefrontConfig => ({
          ...cfg,
          sections: cfg.sections.map((s) => {
            const nextPrices = s.sectionPrices ? { ...s.sectionPrices } : undefined;
            if (nextPrices) delete nextPrices[productId];
            return {
              ...s,
              productIds: s.productIds.filter((id) => id !== productId),
              ...(nextPrices ? { sectionPrices: nextPrices } : {}),
            };
          }),
        });
        return {
          ...prev,
          p: prev.p.filter((p) => p.id !== productId),
          storefrontDraft: strip(curDraft),
          storefrontLive: strip(curLive),
        };
      });
      setCart((prev) => prev.filter((c) => c.id !== productId));
      showToast('Product deleted.');
    },
    [showToast]
  );

  const handleSaveSettings = useCallback((settings: Settings) => {
    setDb((prev) => ({ ...prev, s: settings }));
  }, []);

  const handleUpdateStorefrontDraft = useCallback((next: StorefrontConfig) => {
    setDb((prev) => ({ ...prev, storefrontDraft: next }));
  }, []);

  const handlePublishStorefront = useCallback(() => {
    setDb((prev) => {
      const curLive = prev.storefrontLive || buildDefaultStorefront(prev.p);
      const curDraft = prev.storefrontDraft || cloneStorefront(curLive);
      const published = { ...cloneStorefront(curDraft), updatedAt: Date.now() };
      return {
        ...prev,
        storefrontLive: published,
        storefrontDraft: cloneStorefront(published),
      };
    });
    setPreviewMode(false);
    showToast('Storefront published live.');
  }, [showToast]);

  const handleDiscardStorefrontDraft = useCallback(() => {
    setDb((prev) => {
      const curLive = prev.storefrontLive || buildDefaultStorefront(prev.p);
      return { ...prev, storefrontDraft: cloneStorefront(curLive) };
    });
    setPreviewMode(false);
  }, []);

  const handlePreviewStorefront = useCallback(() => {
    setPreviewMode(true);
    setQuery('');
    setLeague('');
    navigateHash('catalog');
  }, []);

  const handleExitPreview = useCallback(() => {
    setPreviewMode(false);
    setAdminTab('Storefront');
    navigateHash('admin');
  }, []);

  const handleSaveClubs = useCallback((nextClubs: KnownClub[]) => {
    setDb((prev) => ({ ...prev, clubs: nextClubs }));
  }, []);

  const handleSubmitSupplierUpdatesBatch = useCallback(
    (
      entries: Array<{
        kind: 'update' | 'new';
        pid?: number;
        name: string;
        league: string;
        sizes: Record<string, number>;
      }>
    ) => {
      if (!entries.length) return;
      setDb((prev) => {
        const incomingKeys = entries.map((e) => ({
          pid: e.pid,
          coreName: core(e.name),
        }));
        const filtered = prev.u.filter(
          (u) =>
            !(
              u.st === 'Pending' &&
              incomingKeys.some((k) =>
                k.pid != null ? u.pid === k.pid : core(u.name) === k.coreName
              )
            )
        );
        const now = Date.now();
        const maxId = prev.u.reduce((m, u) => Math.max(m, u.id || 0), 0);
        const baseId = Math.max(now, maxId + 1);
        const created: StockUpdate[] = entries.map((e, idx) => ({
          id: baseId + idx,
          k: e.kind,
          pid: e.pid,
          name: e.name,
          league: e.league,
          sizes: { ...e.sizes },
          st: 'Pending',
          at: now,
        }));
        return { ...prev, u: [...created.reverse(), ...filtered] };
      });
    },
    []
  );

  const handleSubmitSupplierUpdate = useCallback(
    (entry: {
      kind: 'update' | 'new';
      pid?: number;
      name: string;
      league: string;
      sizes: Record<string, number>;
    }) => {
      handleSubmitSupplierUpdatesBatch([entry]);
    },
    [handleSubmitSupplierUpdatesBatch]
  );

  const cartCount = useMemo(() => cart.reduce((a, c) => a + c.qty, 0), [cart]);

  const parsedProduct = useMemo(() => parseProductHash(hash), [hash]);
  const matchedProduct = useMemo(() => {
    if (!parsedProduct) return null;
    return db.p.find((p) => p.id === parsedProduct.id && p.pub) || null;
  }, [db.p, parsedProduct]);

  const preProduct = useMemo(() => {
    if (!hash.startsWith('pre-')) return null;
    let raw = '';
    try {
      raw = decodeURIComponent(hash.slice(4));
    } catch {
      raw = '';
    }
    return resolvePreProduct(db.p, raw, clubs);
  }, [db.p, hash, clubs]);

  const renderMain = () => {
    if (matchedProduct) {
      return (
        <ProductPage
          product={matchedProduct}
          products={db.p}
          settings={db.s}
          sectionId={parsedProduct?.sectionId}
          sections={activeStorefront.sections}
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
            sections={activeStorefront.sections}
            wish={wish}
            onToggleWish={toggleWish}
            onAddToCart={handleAddToCart}
            onToast={showToast}
          />
        );
      }
      return (
        <div className="mx-auto max-w-[560px] rounded-[18px] border border-line bg-white px-6 py-12 text-center shadow-sm">
          <h1 className="m-0 text-[26px] font-semibold tracking-[-0.02em] text-ink">
            No club found
          </h1>
          <p className="mx-auto mt-2 max-w-[30em] text-[14.5px] text-mut">
            Pre-orders are only available for real clubs in the Premier League, La Liga, Serie A,
            Bundesliga, Ligue 1, or teams already in our catalog.
          </p>
          <a
            href="#catalog"
            className="mt-6 inline-flex min-h-[46px] items-center justify-center rounded-full bg-ink px-6 text-[14px] font-semibold text-white no-underline hover:bg-accent"
          >
            Back to catalog
          </a>
        </div>
      );
    }
    if (hash === 'admin') {
      return role === 'admin' ? (
        <AdminPage
          db={db}
          storefrontDraft={storefrontDraft}
          storefrontLive={storefrontLive}
          clubs={clubs}
          tab={adminTab}
          onTabChange={setAdminTab}
          onLogout={handleLogout}
          onOrderStatus={handleOrderStatus}
          onMarkSupplierSent={handleMarkSupplierSent}
          onApproveUpdate={handleApproveUpdate}
          onRejectUpdate={handleRejectUpdate}
          onSaveProduct={handleSaveProduct}
          onDeleteProduct={handleDeleteProduct}
          onSaveSettings={handleSaveSettings}
          onUpdateStorefrontDraft={handleUpdateStorefrontDraft}
          onPublishStorefront={handlePublishStorefront}
          onDiscardStorefrontDraft={handleDiscardStorefrontDraft}
          onPreviewStorefront={handlePreviewStorefront}
          onSaveClubs={handleSaveClubs}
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
          clubs={clubs}
          tab={supplierTab}
          onTabChange={setSupplierTab}
          onLogout={handleLogout}
          onSubmitUpdate={handleSubmitSupplierUpdate}
          onSubmitUpdatesBatch={handleSubmitSupplierUpdatesBatch}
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
          sections={activeStorefront.sections}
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
        storefront={activeStorefront}
        clubs={clubs}
        query={query}
        league={league}
        wish={wish}
        isPreview={role === 'admin' && previewMode}
        onPublishPreview={handlePublishStorefront}
        onExitPreview={handleExitPreview}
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
      />
      <main id="app" className="m-auto min-h-[70vh] max-w-[1280px] px-[5%] pb-14 pt-6">
        {quotaWarn && (
          <p className="mb-3 rounded-[12px] border border-accent/40 bg-[#fff5f5] p-4 text-[13.5px] text-ink" role="status">
            Browser storage is full, so the latest changes could not be saved locally. Use fewer or
            smaller photos until cloud storage is connected on the backend.
          </p>
        )}
        {renderMain()}
      </main>
      <Toast toast={toast} />
      <Footer onGoLeague={handleGoLeague} onContact={handleContact} />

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
