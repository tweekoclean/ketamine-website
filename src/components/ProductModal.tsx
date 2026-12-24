import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Check, Cpu, ShieldCheck, Terminal, X } from 'lucide-react';
import { DISCORD_URL, type Product } from '../data/products';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
}

export function ProductModal({ product, onClose }: ProductModalProps) {
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');

  useEffect(() => {
    if (!product) return;
    const defaultPlan = product.plans.find((p) => p.highlight) ?? product.plans[0];
    setSelectedPlanId(defaultPlan.id);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [product, onClose]);

  const activePlan = product?.plans.find((p) => p.id === selectedPlanId) ?? product?.plans[0];

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xl sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-product-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="rim-top relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/[0.1] bg-[#08080C] shadow-[0_40px_120px_rgba(0,0,0,0.9)]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close product details"
              className="absolute top-4 right-4 z-30 flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.14] bg-black/75 text-[#E5E5EA] backdrop-blur-md transition-colors hover:border-white/30 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative h-52 overflow-hidden sm:h-60">
              <img
                src={product.banner}
                alt={product.name}
                style={{ objectPosition: product.bannerPosition }}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#08080C] via-[#08080C]/45 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-tr from-[#7B3FE4]/25 via-transparent to-transparent mix-blend-screen" />

              <div className="absolute inset-x-6 bottom-5 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <div className="mb-2 flex items-center gap-2 font-mono text-[10px]">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-black/75 px-2.5 py-0.5 text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      {product.statusLabel}
                    </span>
                    <span className="rounded-full border border-white/[0.12] bg-black/75 px-2.5 py-0.5 text-[#D6C2FF]">
                      {product.version}
                    </span>
                  </div>
                  <h3
                    id="modal-product-title"
                    className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl"
                  >
                    {product.name}
                  </h3>
                  <p className="text-xs text-[#A1A1AA] sm:text-sm">{product.subtitle}</p>
                </div>

                <div className="hidden items-center gap-2 rounded-lg border border-white/[0.1] bg-black/75 px-3 py-1.5 font-mono text-[11px] text-[#D1D1D6] backdrop-blur-md sm:flex">
                  <Terminal className="h-3.5 w-3.5 text-[#A77BFF]" />
                  {product.clientWindowTitle}
                </div>
              </div>
            </div>

            <div className="space-y-6 p-6">
              <p className="text-sm leading-relaxed text-[#98989F]">{product.description}</p>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-white/[0.07] bg-[#0B0B11] p-4">
                  <h4 className="mb-3 flex items-center gap-2 font-mono text-[10px] tracking-[0.14em] text-[#A77BFF] uppercase">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Key Features
                  </h4>
                  <ul className="space-y-2">
                    {product.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-xs text-[#D1D1D6]">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A77BFF]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-white/[0.07] bg-[#0B0B11] p-4">
                  <h4 className="mb-3 flex items-center gap-2 font-mono text-[10px] tracking-[0.14em] text-[#A77BFF] uppercase">
                    <Cpu className="h-3.5 w-3.5" />
                    Compatibility
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {product.compatibility.map((spec) => (
                      <span
                        key={spec}
                        className="rounded-md border border-white/[0.07] bg-black/50 px-2.5 py-1 font-mono text-[11px] text-[#D1D1D6]"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                  <p className="mt-4 font-mono text-[11px] text-[#7D7D85]">
                    Latency: <span className="text-emerald-400">{product.latency}</span> •{' '}
                    {product.lastUpdate}
                  </p>
                </div>
              </div>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="font-display text-sm font-bold text-white">License plans</h4>
                  <span className="font-mono text-[11px] text-[#7D7D85]">Instant delivery</span>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {product.plans.map((plan) => {
                    const selected = plan.id === activePlan?.id;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => setSelectedPlanId(plan.id)}
                        className={`rounded-xl border p-3.5 text-left transition-all ${
                          selected
                            ? 'border-[#7B3FE4] bg-[#7B3FE4]/15'
                            : 'border-white/[0.07] bg-[#0B0B11] hover:border-white/[0.16]'
                        }`}
                      >
                        {plan.badge && (
                          <span className="mb-2 inline-block rounded bg-[#7B3FE4]/30 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#D6C2FF]">
                            {plan.badge}
                          </span>
                        )}
                        <p className="text-xs font-semibold text-white">{plan.name}</p>
                        <p className="mt-0.5 text-[11px] text-[#7D7D85]">{plan.duration}</p>
                        <p className="mt-2.5 font-display text-base font-bold text-white">
                          {plan.price}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col items-center justify-between gap-4 border-t border-white/[0.07] pt-5 sm:flex-row">
                <div>
                  <p className="text-xs text-[#7D7D85]">Selected plan</p>
                  <p className="font-display text-lg font-bold text-white">
                    {product.name} — {activePlan?.name}{' '}
                    <span className="text-[#C4B5FD]">({activePlan?.price})</span>
                  </p>
                </div>

                <a
                  href={DISCORD_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-sheen inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#7B3FE4] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#8B52F2] sm:w-auto"
                >
                  <span>Purchase via Discord</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
