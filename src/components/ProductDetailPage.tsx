import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Cpu,
  Crosshair,
  Eye,
  KeyRound,
  Lock,
  MessageSquare,
  Minus,
  Monitor,
  Plus,
  Shield,
  Sliders,
  Sparkles,
  Zap,
} from 'lucide-react';
import { DISCORD_URL, PRODUCTS, type Product } from '../data/products';
import type { AppRoute } from './Navbar';

interface ProductDetailPageProps {
  product: Product;
  onNavigate: (route: AppRoute, hash?: string) => void;
  onSelectProduct: (product: Product) => void;
}

const SUBNAV_ITEMS = [
  { id: 'pd-overview', label: 'Overview' },
  { id: 'pd-requirements', label: 'Requirements' },
  { id: 'pd-features', label: 'Features' },
  { id: 'pd-faq', label: 'FAQ' },
];

export function ProductDetailPage({
  product,
  onNavigate,
  onSelectProduct,
}: ProductDetailPageProps) {
  const defaultPlan = useMemo(
    () => product.plans.find((p) => p.highlight) ?? product.plans[0],
    [product]
  );

  const [selectedPlanId, setSelectedPlanId] = useState(defaultPlan.id);
  const [quantity, setQuantity] = useState(1);
  const [activeSlide, setActiveSlide] = useState(0);
  const [activeSection, setActiveSection] = useState('pd-overview');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  // Reset selections whenever the product changes
  useEffect(() => {
    setSelectedPlanId(defaultPlan.id);
    setQuantity(1);
    setActiveSlide(0);
    setExpandedGroups({});
  }, [product.id, defaultPlan.id]);

  const activePlan =
    product.plans.find((p) => p.id === selectedPlanId) ?? defaultPlan;

  const totalPrice = (activePlan.numericPrice * quantity).toFixed(2);
  const totalFeatures = product.featureGroups.reduce((acc, g) => acc + g.items.length, 0);
  const allExpanded = product.featureGroups.every((g) => expandedGroups[g.category]);
  const otherProducts = PRODUCTS.filter((p) => p.id !== product.id);

  const toggleAllFeatures = () => {
    const nextVal = !allExpanded;
    const next: Record<string, boolean> = {};
    for (const g of product.featureGroups) {
      next[g.category] = nextVal;
    }
    setExpandedGroups(next);
  };

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 120;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  const requirements = [
    { icon: Monitor, label: 'Operating System', value: product.os },
    { icon: Cpu, label: 'Processors', value: product.cpu },
    { icon: Shield, label: 'Anti-Cheat', value: product.antiCheat },
    { icon: Sliders, label: 'Display Mode', value: product.displayMode },
    { icon: KeyRound, label: 'Loader', value: 'Ketamine Loader included' },
    { icon: Zap, label: 'Delivery', value: 'Instant key via Discord' },
  ];

  const productFaqs = [
    {
      q: 'How fast do I receive my key?',
      a: 'Instantly. Your license key and Ketamine Loader download access are delivered right after payment is confirmed in Discord.',
    },
    {
      q: 'What happens when the game updates?',
      a: 'We update promptly after every patch. Check the Live Status page before launching; your loader automatically syncs the newest build.',
    },
    {
      q: 'Do I need help setting it up?',
      a: 'Most users are in-game within a few minutes. If you ever run into an issue, open a support ticket in our Discord and our staff will guide you step by step.',
    },
  ];

  const groupIcons = {
    Aimbot: Crosshair,
    Visuals: Eye,
    Misc: Sparkles,
  } as const;

  return (
    <div id="top" className="min-h-screen bg-transparent pt-20 pb-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex items-center gap-2 text-xs text-[#7D7D85]"
        >
          <button
            type="button"
            onClick={() => onNavigate('home', '#products')}
            className="transition-colors hover:text-white"
          >
            Products
          </button>
          <span>/</span>
          <button
            type="button"
            onClick={() => onNavigate('home', '#products')}
            className="transition-colors hover:text-white"
          >
            {product.shortName}
          </button>
          <span>/</span>
          <span className="text-[#D1D1D6]">{product.shortName} Cheat</span>
        </nav>

        {/* =========================================================
            HERO SPLIT: GALLERY + SPECS (LEFT) | PLAN CHECKOUT (RIGHT)
        ========================================================= */}
        <div className="grid items-start gap-7 lg:grid-cols-12">
          {/* Left Column: Gallery Viewer + Thumbnails + Quick Specs */}
          <div className="space-y-4 lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#08070F]/90 p-3 shadow-[0_28px_80px_rgba(0,0,0,0.75)] backdrop-blur-xl">
              {/* Main Viewer */}
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/[0.07] bg-[#050409]">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={product.gallery[activeSlide].src}
                    src={product.gallery[activeSlide].src}
                    alt={product.gallery[activeSlide].label}
                    initial={{ opacity: 0, scale: 1.02 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className={`h-full w-full ${
                      activeSlide === 0 ? 'object-cover' : 'object-contain bg-[#0B0A11] p-4'
                    }`}
                  />
                </AnimatePresence>

                {activeSlide === 0 && (
                  <>
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/20" />
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <span className="font-display text-4xl font-extrabold tracking-[0.08em] text-white uppercase drop-shadow-[0_8px_32px_rgba(0,0,0,0.95)] sm:text-5xl">
                        {product.name}
                      </span>
                    </div>
                  </>
                )}
              </div>

              {/* Thumbnail Strip */}
              <div className="mt-3 flex gap-2.5 overflow-x-auto pb-0.5">
                {product.gallery.map((item, idx) => {
                  const selected = idx === activeSlide;
                  return (
                    <button
                      key={item.src}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      className={`relative h-14 w-24 shrink-0 overflow-hidden rounded-lg border transition-all ${
                        selected
                          ? 'border-[#8B52F2] ring-1 ring-[#8B52F2]/60'
                          : 'border-white/[0.08] opacity-65 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={item.src}
                        alt={item.label}
                        className={`h-full w-full ${
                          idx === 0 ? 'object-cover' : 'bg-[#0B0A11] object-contain p-1'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3-Column Quick Spec Bar */}
            <div className="grid grid-cols-1 divide-y divide-white/[0.07] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#08070F]/85 backdrop-blur-xl sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <div className="px-5 py-4">
                <p className="text-[10px] font-semibold tracking-[0.14em] text-[#6E6E77] uppercase">
                  Operating System
                </p>
                <p className="mt-1.5 text-xs font-semibold text-white sm:text-[13px]">
                  {product.os}
                </p>
              </div>
              <div className="px-5 py-4">
                <p className="text-[10px] font-semibold tracking-[0.14em] text-[#6E6E77] uppercase">
                  Processors
                </p>
                <p className="mt-1.5 text-xs font-semibold text-white sm:text-[13px]">
                  {product.cpu}
                </p>
              </div>
              <div className="px-5 py-4">
                <p className="text-[10px] font-semibold tracking-[0.14em] text-[#6E6E77] uppercase">
                  Anti-Cheat
                </p>
                <p className="mt-1.5 text-xs font-semibold text-white sm:text-[13px]">
                  {product.antiCheat}
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Plan Selector & Checkout Card */}
          <div className="rim-top relative overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0A0912]/92 p-6 shadow-[0_32px_90px_rgba(0,0,0,0.85)] backdrop-blur-2xl lg:col-span-5">
            {/* Subtle top-right royal-violet glow matching Ketamine palette */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(123,63,228,0.28)_0%,transparent_70%)] blur-2xl"
            />

            <div className="relative z-10">
              {/* Top Badges */}
              <div className="flex items-center gap-2.5">
                <span className="rounded-full border border-white/[0.1] bg-white/[0.05] px-3 py-1 text-xs font-medium text-[#E5E5EA]">
                  {product.shortName}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                  <span className="animate-pulse-subtle h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  {product.statusLabel}
                </span>
              </div>

              <h1 className="mt-4 font-display text-3xl font-bold tracking-[-0.03em] text-white sm:text-[2.1rem]">
                {product.shortName} Cheat
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-[#98989F]">
                {product.description}
              </p>

              {/* Plan Selector Header */}
              <div className="mt-6 mb-3 flex items-center justify-between text-xs">
                <span className="font-semibold text-[#E5E5EA]">Choose a plan</span>
                <span className="text-[11px] font-medium text-[#7D7D85]">Prices in USD</span>
              </div>

              {/* 2x2 Radio Plan Cards */}
              <div className="grid grid-cols-2 gap-3">
                {product.plans.map((plan) => {
                  const selected = plan.id === activePlan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`group relative rounded-xl border p-4 text-left transition-all duration-200 ${
                        selected
                          ? 'border-[#8B52F2] bg-[#7B3FE4]/14 shadow-[0_0_24px_rgba(123,63,228,0.22)]'
                          : 'border-white/[0.08] bg-white/[0.02] hover:border-white/[0.18]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-white">{plan.name}</span>
                        <span
                          className={`flex h-4 w-4 items-center justify-center rounded-full border transition-colors ${
                            selected
                              ? 'border-[#A77BFF] bg-[#7B3FE4]'
                              : 'border-white/25 bg-transparent'
                          }`}
                        >
                          {selected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                        </span>
                      </div>

                      <p className="mt-2 font-display text-lg font-bold text-white">{plan.price}</p>
                      <p className="mt-0.5 text-[11px] text-[#8E8E93]">{plan.perDay}</p>
                      <p className="mt-2 text-[11px] font-medium text-[#6E6E77]">Instant key</p>
                    </button>
                  );
                })}
              </div>

              {/* Quantity Stepper + Live Total */}
              <div className="mt-5 flex items-center justify-between border-t border-white/[0.07] pt-5">
                <div className="inline-flex items-center overflow-hidden rounded-xl border border-white/[0.1] bg-black/50">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="flex h-10 w-10 items-center justify-center text-[#A1A1AA] transition-colors hover:bg-white/[0.06] hover:text-white"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-semibold tabular-nums text-white">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                    aria-label="Increase quantity"
                    className="flex h-10 w-10 items-center justify-center text-[#A1A1AA] transition-colors hover:bg-white/[0.06] hover:text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="text-right">
                  <p className="text-xs text-[#8E8E93]">
                    {activePlan.name} {quantity > 1 ? `× ${quantity}` : ''}
                  </p>
                  <p className="font-display text-2xl font-bold text-white">${totalPrice}</p>
                </div>
              </div>

              {/* Primary Checkout CTA */}
              <a
                href={DISCORD_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-sheen mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#7B3FE4] py-3.5 text-sm font-semibold text-white shadow-[0_12px_34px_rgba(123,63,228,0.45)] transition-all hover:bg-[#8B52F2]"
              >
                <span>Purchase via Discord</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>

              {/* 3 Mini Trust Icons */}
              <div className="mt-5 grid grid-cols-3 gap-2 border-t border-white/[0.07] pt-5 text-center text-[11px] text-[#8E8E93]">
                <div className="flex flex-col items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-[#A77BFF]" />
                  <span>Instant delivery</span>
                </div>
                <div className="flex flex-col items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-[#A77BFF]" />
                  <span>Secure checkout</span>
                </div>
                <div className="flex flex-col items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5 text-[#A77BFF]" />
                  <span>24/7 support</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* =========================================================
            STICKY SUB-NAVIGATION TABS (Overview / Requirements / Features / FAQ)
        ========================================================= */}
        <div className="sticky top-14 z-30 mt-14 border-y border-white/[0.07] bg-[#05040A]/85 py-3 backdrop-blur-xl">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {SUBNAV_ITEMS.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-white/[0.1] text-white'
                      : 'text-[#8E8E93] hover:bg-white/[0.04] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* =========================================================
            SECTION 1: OVERVIEW (About + 2x2 Checkmarks)
        ========================================================= */}
        <section id="pd-overview" className="grid gap-10 py-16 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-display text-2xl font-bold tracking-[-0.025em] text-white sm:text-3xl">
              About {product.shortName} Cheat
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#98989F]">{product.description}</p>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:col-span-7">
            {product.highlights.map((text) => (
              <div
                key={text}
                className="flex items-start gap-3 rounded-xl border border-white/[0.08] bg-[#090810]/80 p-4 backdrop-blur-xl"
              >
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#A77BFF]" />
                <p className="text-xs leading-relaxed text-[#D1D1D6] sm:text-sm">{text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* =========================================================
            SECTION 2: REQUIREMENTS (3x2 Spec Cards)
        ========================================================= */}
        <section id="pd-requirements" className="border-t border-white/[0.07] py-16">
          <h2 className="font-display text-2xl font-bold tracking-[-0.025em] text-white sm:text-3xl">
            Requirements
          </h2>
          <p className="mt-2 text-sm text-[#8E8E93]">
            Make sure your setup matches these specs before purchasing.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {requirements.map((req) => {
              const Icon = req.icon;
              return (
                <div
                  key={req.label}
                  className="flex items-center gap-4 rounded-xl border border-white/[0.08] bg-[#090810]/80 p-5 backdrop-blur-xl"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-[#A77BFF]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs text-[#7D7D85]">{req.label}</p>
                    <p className="mt-0.5 text-sm font-semibold text-white">{req.value}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* =========================================================
            SECTION 3: FEATURES (3 Menu Tabs Breakdown)
        ========================================================= */}
        <section id="pd-features" className="border-t border-white/[0.07] py-16">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-[-0.025em] text-white sm:text-3xl">
                Features
              </h2>
              <p className="mt-2 text-sm text-[#8E8E93]">
                {totalFeatures} options organized across three clean menu tabs.
              </p>
            </div>

            <button
              type="button"
              onClick={toggleAllFeatures}
              className="inline-flex items-center gap-1 self-start text-xs font-semibold text-[#C4B5FD] transition-colors hover:text-white sm:self-auto"
            >
              <span>{allExpanded ? 'Collapse feature lists' : `View all ${totalFeatures} features`}</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-8 grid gap-5 lg:grid-cols-3">
            {product.featureGroups.map((group) => {
              const Icon = groupIcons[group.category];
              const isExpanded = Boolean(expandedGroups[group.category]);
              const visibleItems = isExpanded ? group.items : group.items.slice(0, 6);
              const hasMore = group.items.length > 6;

              return (
                <div
                  key={group.category}
                  className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#090810]/85 p-6 backdrop-blur-xl"
                >
                  <div>
                    <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-[#A77BFF]">
                          <Icon className="h-4 w-4" />
                        </div>
                        <h3 className="font-display text-base font-bold text-white">
                          {group.category}
                        </h3>
                      </div>
                      <span className="text-xs font-semibold tabular-nums text-[#7D7D85]">
                        {group.items.length}
                      </span>
                    </div>

                    <ul className="mt-4 space-y-2.5">
                      {visibleItems.map((feat) => (
                        <li
                          key={feat}
                          className="flex items-center gap-2.5 text-sm text-[#CFCBE0]"
                        >
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#8B52F2]" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {hasMore && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedGroups((prev) => ({
                          ...prev,
                          [group.category]: !prev[group.category],
                        }))
                      }
                      className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#A77BFF] transition-colors hover:text-white"
                    >
                      <span>
                        {isExpanded ? 'Show less' : `View all ${group.items.length}`}
                      </span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* =========================================================
            SECTION 4: PRODUCT FAQ + DISCORD BANNER
        ========================================================= */}
        <section id="pd-faq" className="border-t border-white/[0.07] py-16">
          <h2 className="font-display text-2xl font-bold tracking-[-0.025em] text-white sm:text-3xl">
            Questions about {product.shortName} Cheat
          </h2>

          <div className="mt-8 grid gap-8 md:grid-cols-2">
            {productFaqs.map((item) => (
              <div key={item.q} className="flex items-start gap-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-[#A77BFF]">
                  <MessageSquare className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-white sm:text-base">
                    {item.q}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#8E8E93] sm:text-sm">
                    {item.a}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Still unsure Discord callout bar */}
          <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#090810]/85 px-6 py-5 backdrop-blur-xl sm:flex-row sm:items-center">
            <p className="text-sm text-[#A1A1AA]">
              Still unsure? Our team can confirm if{' '}
              <span className="font-medium text-white">{product.shortName} Cheat</span> fits your
              exact PC setup.
            </p>
            <a
              href={DISCORD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-white transition-all hover:border-[#7B3FE4] hover:bg-[#7B3FE4]"
            >
              <span>Discord</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </section>

        {/* =========================================================
            MORE FROM KETAMINE (Strictly our other existing products)
        ========================================================= */}
        <section className="border-t border-white/[0.07] py-14">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-white">More from Ketamine</h2>
            <button
              type="button"
              onClick={() => onNavigate('home', '#products')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#A77BFF] transition-colors hover:text-white"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {otherProducts.map((other) => (
              <button
                key={other.id}
                type="button"
                onClick={() => onSelectProduct(other)}
                className="group flex items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#090810]/85 p-3.5 text-left backdrop-blur-xl transition-all hover:border-[#7B3FE4]/55 hover:bg-[#0D0B18]"
              >
                <div className="flex items-center gap-4">
                  <div className="h-14 w-24 shrink-0 overflow-hidden rounded-xl border border-white/[0.08] bg-black">
                    <img
                      src={other.banner}
                      alt={other.name}
                      style={{ objectPosition: other.bannerPosition }}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div>
                    <p className="font-display text-sm font-bold text-white">
                      {other.shortName} Cheat
                    </p>
                    <p className="mt-0.5 text-xs font-medium tabular-nums text-[#8E8E93]">
                      From <span className="font-semibold text-[#D6C2FF]">{other.plans[0].price}</span>
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-[#6E6E77] transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
              </button>
            ))}
          </div>
        </section>

        {/* =========================================================
            KETAMINE RIGHT NOW (Live Status / Portal / Support Card)
        ========================================================= */}
        <section className="pt-4">
          <div className="rim-top overflow-hidden rounded-2xl border border-white/[0.08] bg-[#090810]/85 backdrop-blur-xl">
            <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.07] px-6 py-3.5 text-xs">
              <Activity className="h-3.5 w-3.5 text-[#A77BFF]" />
              <span className="font-semibold text-white">Ketamine right now</span>
              <span className="text-[#6E6E77]">·</span>
              <span className="text-[#8E8E93]">Live from our status page and client portal</span>
            </div>

            <div className="grid divide-y divide-white/[0.07] md:grid-cols-3 md:divide-x md:divide-y-0">
              <button
                type="button"
                onClick={() => onNavigate('status')}
                className="group p-6 text-left transition-colors hover:bg-white/[0.02]"
              >
                <p className="flex items-center gap-2 text-sm font-bold text-white">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  All systems online
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#8E8E93]">
                  Every supported title monitored and updated continuously.
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#A77BFF] group-hover:text-white">
                  Live status <ArrowUpRight className="h-3 w-3" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="group p-6 text-left transition-colors hover:bg-white/[0.02]"
              >
                <p className="flex items-center gap-2 text-sm font-bold text-white">
                  <KeyRound className="h-3.5 w-3.5 text-[#A77BFF]" />
                  Client Portal & Loader
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#8E8E93]">
                  Manage active keys, redeem licenses, and download KetamineLoader.exe.
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#A77BFF] group-hover:text-white">
                  Open Dashboard <ArrowUpRight className="h-3 w-3" />
                </span>
              </button>

              <a
                href={DISCORD_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group block p-6 text-left transition-colors hover:bg-white/[0.02]"
              >
                <p className="flex items-center gap-2 text-sm font-bold text-white">
                  <MessageSquare className="h-3.5 w-3.5 text-[#A77BFF]" />
                  Support around the clock
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#8E8E93]">
                  Open a ticket in Discord anytime for setup help or license questions.
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#A77BFF] group-hover:text-white">
                  Discord <ArrowUpRight className="h-3 w-3" />
                </span>
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
