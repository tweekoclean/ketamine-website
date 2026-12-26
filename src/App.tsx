import { useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { StudioBackdrop } from './components/StudioBackdrop';
import { PageLoader } from './components/PageLoader';
import { Navbar, type AppRoute } from './components/Navbar';
import { AppleScrollStage } from './components/AppleScrollStage';
import { StatsBar } from './components/StatsBar';
import { ProductsSection } from './components/ProductsSection';
import { ProductDetailPage } from './components/ProductDetailPage';
import { StatusPage } from './components/StatusPage';
import { KetamineDashboard } from './components/KetamineDashboard';
import { FeaturesSection } from './components/FeaturesSection';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { LegalModal, type LegalDocType } from './components/LegalModal';
import { PRODUCTS, type Product } from './data/products';

type PortalMode = 'login' | 'register' | 'admin' | 'reseller';
type PageView = AppRoute | 'product';

function resolveRouteFromPath(pathname: string): {
  view: PageView;
  portalMode: PortalMode;
  productSlug: string | null;
} {
  if (pathname === '/status') {
    return { view: 'status', portalMode: 'login', productSlug: null };
  }
  if (pathname.startsWith('/admin')) {
    return { view: 'dashboard', portalMode: 'admin', productSlug: null };
  }
  if (pathname.startsWith('/reseller')) {
    return { view: 'dashboard', portalMode: 'reseller', productSlug: null };
  }
  if (pathname === '/register') {
    return { view: 'dashboard', portalMode: 'register', productSlug: null };
  }
  if (pathname === '/dashboard' || pathname === '/login') {
    return { view: 'dashboard', portalMode: 'login', productSlug: null };
  }
  if (pathname.startsWith('/product/')) {
    const slug = pathname.slice('/product/'.length).replace(/\/+$/, '');
    const found = PRODUCTS.find((p) => p.id === slug);
    if (found) {
      return { view: 'product', portalMode: 'login', productSlug: found.id };
    }
  }
  return { view: 'home', portalMode: 'login', productSlug: null };
}

function getTransitionLabel(view: PageView, productName?: string): string {
  if (view === 'status') return 'Loading Live Status';
  if (view === 'dashboard') return 'Opening Portal';
  if (view === 'product') return productName ? `Loading ${productName}` : 'Loading Product';
  return 'Loading Store';
}

export default function App() {
  const initial = resolveRouteFromPath(window.location.pathname);
  const [view, setView] = useState<PageView>(initial.view);
  const [portalMode, setPortalMode] = useState<PortalMode>(initial.portalMode);
  const [productSlug, setProductSlug] = useState<string | null>(initial.productSlug);
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);

  const [loader, setLoader] = useState<{
    visible: boolean;
    mode: 'boot' | 'transition';
    label?: string;
  }>({
    visible: true,
    mode: 'boot',
    label: 'Initializing',
  });

  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = prefersReduced ? 150 : 950;
    const id = window.setTimeout(() => {
      setLoader((prev) => ({ ...prev, visible: false }));
    }, duration);
    timersRef.current.push(id);
    return clearTimers;
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const resolved = resolveRouteFromPath(window.location.pathname);
      setView(resolved.view);
      setPortalMode(resolved.portalMode);
      setProductSlug(resolved.productSlug);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (next: AppRoute, hash?: string) => {
    const path = next === 'home' ? '/' : `/${next}`;
    const url = hash ? `${path}${hash}` : path;

    if (next === view && next === 'home') {
      if (window.location.hash !== (hash ?? '')) {
        window.history.pushState({}, '', url);
      }
      if (hash) {
        const el = document.querySelector(hash);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    if (next === view) return;

    clearTimers();
    setLoader({
      visible: true,
      mode: 'transition',
      label: getTransitionLabel(next),
    });

    const swapId = window.setTimeout(() => {
      window.history.pushState({}, '', url);
      setView(next);
      setProductSlug(null);
      if (next === 'dashboard') setPortalMode('login');
      window.scrollTo({ top: 0, behavior: 'auto' });

      if (next === 'home' && hash) {
        window.requestAnimationFrame(() => {
          const el = document.querySelector(hash);
          if (el) el.scrollIntoView({ behavior: 'auto' });
        });
      }
    }, 220);

    const hideId = window.setTimeout(() => {
      setLoader((prev) => ({ ...prev, visible: false }));
    }, 500);

    timersRef.current.push(swapId, hideId);
  };

  const openProductPage = (product: Product) => {
    if (view === 'product' && productSlug === product.id) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    clearTimers();
    setLoader({
      visible: true,
      mode: 'transition',
      label: getTransitionLabel('product', product.shortName),
    });

    const swapId = window.setTimeout(() => {
      window.history.pushState({}, '', `/product/${product.id}`);
      setView('product');
      setProductSlug(product.id);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }, 200);

    const hideId = window.setTimeout(() => {
      setLoader((prev) => ({ ...prev, visible: false }));
    }, 460);

    timersRef.current.push(swapId, hideId);
  };

  const activeProduct = PRODUCTS.find((p) => p.id === productSlug) ?? PRODUCTS[0];
  const navbarRoute: AppRoute = view === 'product' ? 'home' : view;

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen bg-[#040308] text-[#F5F5F7]">
        <PageLoader visible={loader.visible} mode={loader.mode} label={loader.label} />
        <StudioBackdrop />
        <Navbar currentRoute={navbarRoute} onNavigate={navigate} />

        {view === 'dashboard' && (
          <main className="relative z-10">
            <KetamineDashboard initialAuthMode={portalMode} />
          </main>
        )}

        {view === 'status' && (
          <>
            <main className="relative z-10">
              <StatusPage onBackHome={() => navigate('home')} onSelectProduct={openProductPage} />
            </main>
            <Footer
              onNavigate={navigate}
              onSelectProduct={openProductPage}
              onOpenLegal={setLegalDoc}
            />
          </>
        )}

        {view === 'product' && (
          <>
            <main className="relative z-10">
              <ProductDetailPage
                product={activeProduct}
                onNavigate={navigate}
                onSelectProduct={openProductPage}
              />
            </main>
            <Footer
              onNavigate={navigate}
              onSelectProduct={openProductPage}
              onOpenLegal={setLegalDoc}
            />
          </>
        )}

        {view === 'home' && (
          <>
            <main className="relative z-10">
              <AppleScrollStage />
              <StatsBar />
              <ProductsSection onSelectProduct={openProductPage} />
              <FeaturesSection />
              <FaqSection />
            </main>
            <Footer
              onNavigate={navigate}
              onSelectProduct={openProductPage}
              onOpenLegal={setLegalDoc}
            />
          </>
        )}

        <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />
      </div>
    </MotionConfig>
  );
}
