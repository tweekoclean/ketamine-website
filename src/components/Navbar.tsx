import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, LayoutDashboard, Menu, X } from 'lucide-react';
import { DISCORD_URL } from '../data/products';
import { KetamineLogo } from './KetamineLogo';

export type AppRoute = 'home' | 'status' | 'dashboard';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute, hash?: string) => void;
}

const HOME_LINKS = [
  { label: 'Overview', hash: '#overview' },
  { label: 'Products', hash: '#products' },
  { label: 'Features', hash: '#features' },
  { label: 'FAQ', hash: '#faq' },
];

export function Navbar({ currentRoute, onNavigate }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 26,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const isDashboard = currentRoute === 'dashboard';
  const isStatus = currentRoute === 'status';

  return (
    <>
      {!isDashboard && (
        <motion.div
          style={{ scaleX }}
          className="fixed top-0 right-0 left-0 z-50 h-[2px] origin-left bg-gradient-to-r from-[#5B21B6] via-[#7B3FE4] to-[#C4B5FD]"
        />
      )}

      <header
        className={`fixed top-0 right-0 left-0 z-40 transition-all duration-300 ${
          scrolled || isDashboard || isStatus
            ? 'border-b border-white/[0.08] bg-black/80 backdrop-blur-xl'
            : 'border-b border-transparent bg-transparent'
        }`}
      >
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="transition-opacity hover:opacity-90"
            aria-label="Ketamine Home"
          >
            <KetamineLogo size={34} showWordmark />
          </button>

          {!isDashboard ? (
            <nav className="hidden items-center gap-7 md:flex">
              {HOME_LINKS.map((link) => (
                <button
                  key={link.hash}
                  type="button"
                  onClick={() => onNavigate('home', link.hash)}
                  className="text-[13px] font-medium text-[#8E8E93] transition-colors duration-200 hover:text-white"
                >
                  {link.label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => onNavigate('status')}
                className={`inline-flex items-center gap-1.5 text-[13px] font-medium transition-colors duration-200 ${
                  isStatus ? 'text-white' : 'text-[#8E8E93] hover:text-white'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                <span>Status</span>
              </button>
            </nav>
          ) : (
            <div className="hidden items-center gap-2 text-xs font-medium tracking-[0.04em] text-[#8E8E93] md:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>KETAMINE OS • CLIENT PORTAL v5.8</span>
            </div>
          )}

          <div className="hidden items-center gap-2.5 md:flex">
            {isDashboard ? (
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-[#F5F5F7] transition-colors hover:bg-white/[0.09]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Site</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.03] px-3.5 py-1.5 text-xs font-medium text-[#E5E5EA] transition-all hover:border-[#7B3FE4]/50 hover:bg-[#7B3FE4]/15 hover:text-white"
              >
                <LayoutDashboard className="h-3.5 w-3.5 text-[#A77BFF]" />
                <span>Dashboard</span>
              </button>
            )}

            <a
              href={DISCORD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-sheen inline-flex items-center gap-1 rounded-full bg-[#7B3FE4] px-4 py-1.5 text-xs font-semibold text-white transition-all hover:bg-[#8B52F2]"
            >
              <span>Discord</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.03] text-white md:hidden"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-30 bg-black/95 pt-20 backdrop-blur-2xl md:hidden"
          >
            <div className="flex h-full flex-col justify-between px-6 pb-10">
              <div className="space-y-1">
                {HOME_LINKS.map((link) => (
                  <button
                    key={link.hash}
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onNavigate('home', link.hash);
                    }}
                    className="flex w-full items-center justify-between border-b border-white/[0.07] py-4 text-left font-display text-xl font-semibold text-[#F5F5F7]"
                  >
                    <span>{link.label}</span>
                    <ArrowUpRight className="h-4 w-4 text-[#8E8E93]" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onNavigate('status');
                  }}
                  className="flex w-full items-center justify-between border-b border-white/[0.07] py-4 text-left font-display text-xl font-semibold text-[#F5F5F7]"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    Status
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-[#8E8E93]" />
                </button>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onNavigate(isDashboard ? 'home' : 'dashboard');
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.04] py-3.5 text-sm font-semibold text-white"
                >
                  <LayoutDashboard className="h-4 w-4 text-[#A77BFF]" />
                  <span>{isDashboard ? 'Back to Site' : 'Open Full Dashboard'}</span>
                </button>
                <a
                  href={DISCORD_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7B3FE4] py-3.5 text-sm font-semibold text-white"
                >
                  <span>Discord</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
