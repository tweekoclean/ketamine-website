import { useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { StudioBackdrop } from './components/StudioBackdrop';
import { PageLoader } from './components/PageLoader';
import { Navbar, type AppRoute } from './components/Navbar';
import { AppleScrollStage } from './components/AppleScrollStage';
import { StatsBar } from './components/StatsBar';
import { ProductsSection } from './components/ProductsSection';
import { StatusPage } from './components/StatusPage';
import { KetamineDashboard } from './components/KetamineDashboard';
import { FeaturesSection } from './components/FeaturesSection';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { ProductModal } from './components/ProductModal';
import { LegalModal, type LegalDocType } from './components/LegalModal';
import type { Product } from './data/products';

function resolveRouteFromPath(pathname: string): AppRoute {
  if (pathname === '/status') return 'status';
  if (pathname === '/dashboard') return 'dashboard';
  return 'home';
}

function getTransitionLabel(route: AppRoute): string {
  if (route === 'status') return 'Loading Live Status';
  if (route === 'dashboard') return 'Opening Dashboard';
  return 'Loading Store';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    resolveRouteFromPath(window.location.pathname)
  );
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);

  // Initial boot splash + page route transition loader state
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

  // Initial site load splash (~950ms)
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
      setRoute(resolveRouteFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (next: AppRoute, hash?: string) => {
    const path = next === 'home' ? '/' : `/${next}`;
    const url = hash ? `${path}${hash}` : path;

    // Same-page anchor scroll on Home needs no full-screen transition loader
    if (next === route && next === 'home') {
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

    if (next === route) return;

    clearTimers();
    setLoader({
      visible: true,
      mode: 'transition',
      label: getTransitionLabel(next),
    });

    // Swap page right after the dark transition veil covers the viewport
    const swapId = window.setTimeout(() => {
      window.history.pushState({}, '', url);
      setRoute(next);
      window.scrollTo({ top: 0, behavior: 'auto' });

      if (next === 'home' && hash) {
        window.requestAnimationFrame(() => {
          const el = document.querySelector(hash);
          if (el) el.scrollIntoView({ behavior: 'auto' });
        });
      }
    }, 220);

    // Reveal the new page cleanly
    const hideId = window.setTimeout(() => {
      setLoader((prev) => ({ ...prev, visible: false }));
    }, 500);

    timersRef.current.push(swapId, hideId);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen bg-[#040308] text-[#F5F5F7]">
        <PageLoader visible={loader.visible} mode={loader.mode} label={loader.label} />
        <StudioBackdrop />
        <Navbar currentRoute={route} onNavigate={navigate} />

        {route === 'dashboard' && (
          <main className="relative z-10">
            <KetamineDashboard fullScreen onSelectProduct={setSelectedProduct} />
          </main>
        )}

        {route === 'status' && (
          <>
            <main className="relative z-10">
              <StatusPage
                onBackHome={() => navigate('home')}
                onSelectProduct={setSelectedProduct}
              />
            </main>
            <Footer
              onNavigate={navigate}
              onSelectProduct={setSelectedProduct}
              onOpenLegal={setLegalDoc}
            />
          </>
        )}

        {route === 'home' && (
          <>
            <main className="relative z-10">
              <AppleScrollStage />
              <StatsBar />
              <ProductsSection onSelectProduct={setSelectedProduct} />
              <FeaturesSection />
              <FaqSection />
            </main>
            <Footer
              onNavigate={navigate}
              onSelectProduct={setSelectedProduct}
              onOpenLegal={setLegalDoc}
            />
          </>
        )}

        <ProductModal product={selectedProduct} onClose={() => setSelectedProduct(null)} />
        <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />
      </div>
    </MotionConfig>
  );
}
