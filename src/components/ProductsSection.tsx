import { useState, type MouseEvent } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { PRODUCTS, type Product } from '../data/products';

interface ProductsSectionProps {
  onSelectProduct: (product: Product) => void;
}

function ProductCard({
  product,
  index,
  onSelect,
}: {
  product: Product;
  index: number;
  onSelect: (product: Product) => void;
}) {
  const [hovered, setHovered] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 170, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 170, damping: 24 });

  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-4.5, 4.5]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [4.5, -4.5]);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    setHovered(false);
    mouseX.set(0);
    mouseY.set(0);
  };

  const previewFeatures = [
    ...product.featureGroups[0].items.slice(0, 4),
    ...product.featureGroups[1].items.slice(0, 3),
  ].join(' · ');

  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.6, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
      className="perspective-1600"
    >
      <motion.article
        style={{ rotateX, rotateY }}
        onMouseEnter={() => setHovered(true)}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={() => onSelect(product)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(product);
          }
        }}
        className="group preserve-3d relative h-[340px] cursor-pointer overflow-hidden rounded-2xl border border-white/[0.09] bg-[#07060D] shadow-[0_24px_60px_rgba(0,0,0,0.7)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#7B3FE4]/55 hover:shadow-[0_32px_90px_rgba(0,0,0,0.9),0_0_50px_rgba(123,63,228,0.2)] sm:h-[360px]"
      >
        {/* Full-bleed custom dark-violet game artwork */}
        <img
          src={product.banner}
          alt={product.name}
          style={{ objectPosition: product.bannerPosition }}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-108"
        />

        {/* Moody obsidian-violet studio gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#05040A] via-[#070610]/45 to-[#05040A]/30 transition-opacity duration-300 group-hover:via-[#070610]/65" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_30%,rgba(123,63,228,0.22)_0%,transparent_70%)] opacity-70 transition-opacity duration-300 group-hover:opacity-100" />

        {/* Top-left Undetected Pill */}
        <div className="absolute top-3.5 left-3.5 z-20">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#07060D]/80 px-3 py-1 text-[11px] font-semibold text-emerald-400 backdrop-blur-md">
            <span className="animate-pulse-subtle h-1.5 w-1.5 rounded-full bg-emerald-400" />
            {product.statusLabel}
          </span>
        </div>

        {/* Centered Bold Display Game Title over artwork (fades cleanly when hover dock rises) */}
        <div
          className={`pointer-events-none absolute inset-x-5 top-[34%] z-10 text-center transition-all duration-300 ${
            hovered ? '-translate-y-3 opacity-25' : 'translate-y-0 opacity-100'
          }`}
        >
          <span className="font-display text-3xl font-extrabold tracking-[0.06em] text-white uppercase drop-shadow-[0_6px_26px_rgba(0,0,0,0.95)] sm:text-[2rem]">
            {product.name}
          </span>
        </div>

        {/* Bottom Floating Glass Info Dock — expands smoothly on hover to reveal feature list */}
        <div className="absolute inset-x-3 bottom-3 z-20">
          <div className="relative overflow-hidden rounded-xl border border-white/[0.09] bg-[#0B0A14]/92 p-4 backdrop-blur-xl transition-all duration-300 group-hover:border-[#A77BFF]/35 group-hover:bg-[#0D0B18]/95">
            {/* Subtle internal violet spotlight on hover */}
            <div
              className={`pointer-events-none absolute -top-12 left-1/2 h-28 w-44 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(139,82,242,0.32)_0%,transparent_70%)] blur-xl transition-opacity duration-300 ${
                hovered ? 'opacity-100' : 'opacity-0'
              }`}
            />

            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2">
                <h3 className="truncate font-display text-base font-bold text-white">
                  {product.shortName} Cheat
                </h3>
                <span className="shrink-0 rounded-full border border-white/[0.12] bg-white/[0.05] px-2.5 py-1 text-[11px] font-semibold tabular-nums text-[#E5DAFF]">
                  from {product.plans[0].price}
                </span>
              </div>

              <p className="mt-1 text-xs text-[#8E8E93]">{product.plans.length} plans</p>

              {/* Smoothly expanding feature preview on hover */}
              <div
                className={`grid transition-all duration-300 ease-out ${
                  hovered ? 'mt-3.5 grid-rows-[1fr] opacity-100' : 'mt-0 grid-rows-[0fr] opacity-0'
                }`}
              >
                <div className="overflow-hidden">
                  <p className="border-t border-white/[0.07] pt-3 text-xs leading-relaxed text-[#B4B0C8]">
                    {previewFeatures}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.article>
    </motion.div>
  );
}

export function ProductsSection({ onSelectProduct }: ProductsSectionProps) {
  return (
    <section id="products" className="relative bg-transparent pt-14 pb-24 sm:pt-20 sm:pb-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end"
        >
          <div>
            <p className="text-[11px] font-semibold tracking-[0.18em] text-[#A77BFF] uppercase">
              Catalog
            </p>
            <h2 className="mt-2.5 font-display text-3xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
              Choose your title.
            </h2>
          </div>
          <p className="max-w-sm text-sm text-[#8E8E93]">
            Hover any card to preview features, or click to view full requirements, plans, and menu
            details.
          </p>
        </motion.div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {PRODUCTS.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              index={index}
              onSelect={onSelectProduct}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
