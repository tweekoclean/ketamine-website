import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { ArrowUpRight, LayoutDashboard, Menu, X } from 'lucide-react';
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
  const solidBar = scrolled || isDashboard || isStatus;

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
          solidBar
            ? 'border-b border-white/[0.08] bg-[#06050B]/82 shadow-[0_12px_40px_rgba(0,0,0,0.45)] backdrop-blur-2xl'
            : 'border-b border-transparent bg-gradient-to-b from-[#040308]/80 to-transparent'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Brand Logo */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="rounded-xl px-1 py-0.5 transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7B3FE4]/60"
            aria-label="Ketamine Home"
          >
            <KetamineLogo size={34} showWordmark />
          </button>

          {/* Center: Unified Frosted Navigation Pill (Identical across every page) */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.025] p-1 backdrop-blur-xl md:flex"
          >
            {HOME_LINKS.map((link) => (
              <button
                key={link.hash}
                type="button"
                onClick={() => onNavigate('home', link.hash)}
                className="rounded-full px-3.5 py-1.5 text-[13px] font-medium text-[#9A9AA4] transition-all duration-200 hover:bg-white/[0.06] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7B3FE4]/60"
              >
                {link.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => onNavigate('status')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7B3FE4]/60 ${
                isStatus
                  ? 'bg-white/[0.09] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                  : 'text-[#9A9AA4] hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              <span className="animate-pulse-subtle h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]" />
              <span>Status</span>
            </button>
          </nav>

          {/* Right: Unified Portal + Discord Actions */}
          <div className="hidden items-center gap-2.5 md:flex">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7B3FE4]/60 ${
                isDashboard
                  ? 'border-[#8B52F2]/60 bg-[#7B3FE4]/20 text-white shadow-[0_0_24px_rgba(123,63,228,0.28)]'
                  : 'border-white/[0.11] bg-white/[0.035] text-[#E5E5EA] hover:border-[#7B3FE4]/50 hover:bg-[#7B3FE4]/15 hover:text-white'
              }`}
            >
              <LayoutDashboard
                className={`h-3.5 w-3.5 ${isDashboard ? 'text-[#D6C2FF]' : 'text-[#A77BFF]'}`}
              />
              <span>Dashboard</span>
            </button>

            <a
              href={DISCORD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-sheen inline-flex items-center gap-1.5 rounded-full bg-[#7B3FE4] px-4 py-2 text-xs font-semibold text-white shadow-[0_6px_22px_rgba(123,63,228,0.38)] transition-all hover:bg-[#8B52F2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A77BFF]/70"
            >
              <span>Discord</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-white transition-colors hover:border-white/[0.2] md:hidden"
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
            className="fixed inset-0 z-30 bg-[#040308]/96 pt-20 backdrop-blur-2xl md:hidden"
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
                    onNavigate('dashboard');
                  }}
                  className={`flex w-full items-center justify-center gap-2 rounded-xl border py-3.5 text-sm font-semibold text-white ${
                    isDashboard
                      ? 'border-[#8B52F2]/60 bg-[#7B3FE4]/20'
                      : 'border-white/[0.12] bg-white/[0.04]'
                  }`}
                >
                  <LayoutDashboard className="h-4 w-4 text-[#A77BFF]" />
                  <span>Dashboard</span>
                </button>
                <a
                  href={DISCORD_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7B3FE4] py-3.5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(123,63,228,0.4)]"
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
