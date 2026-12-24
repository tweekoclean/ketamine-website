import { useState, type MouseEvent } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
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
  const [spotlight, setSpotlight] = useState({ x: 50, y: 50, visible: false });

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 160, damping: 22 });
  const smoothY = useSpring(mouseY, { stiffness: 160, damping: 22 });

  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-5, 5]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [5, -5]);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setSpotlight({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      visible: true,
    });
    if (window.matchMedia('(pointer: coarse)').matches) return;
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    setSpotlight((prev) => ({ ...prev, visible: false }));
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.65, delay: index * 0.1, ease: [0.22, 1, 0.36, 1] }}
      className="perspective-1600 h-full"
    >
      <motion.article
        style={{ rotateX, rotateY }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={() => onSelect(product)}
        className="group rim-top preserve-3d relative flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#09080F]/85 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1.5 hover:border-[#7B3FE4]/50 hover:shadow-[0_32px_90px_rgba(0,0,0,0.85),0_0_48px_rgba(123,63,228,0.18)]"
      >
        {/* Subtle cursor-tracking violet highlight */}
        <div
          className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
          style={{
            opacity: spotlight.visible ? 1 : 0,
            background: `radial-gradient(380px circle at ${spotlight.x}% ${spotlight.y}%, rgba(123, 63, 228, 0.14), transparent 65%)`,
          }}
        />

        {/* Clean Customized Game Banner */}
        <div className="relative h-64 overflow-hidden bg-[#06050B]">
          <img
            src={product.banner}
            alt={`${product.name} banner`}
            style={{ objectPosition: product.bannerPosition }}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09080F] via-[#09080F]/20 to-transparent" />

          {/* Single Minimal Status Pill */}
          <div className="absolute top-4 left-4 z-20">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-black/70 px-3 py-1 font-mono text-[10px] font-medium text-emerald-400 backdrop-blur-md">
              <span className="animate-pulse-subtle h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Undetected
            </span>
          </div>
        </div>

        {/* Minimal Uncluttered Footer Content */}
        <div className="relative z-20 flex flex-1 flex-col justify-between p-6 pt-3">
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="font-display text-xl font-bold tracking-[-0.02em] text-white sm:text-2xl">
                {product.name}
              </h3>
              <span className="shrink-0 font-mono text-sm font-semibold text-[#D6C2FF]">
                {product.plans[0].price}
              </span>
            </div>

            <p className="mt-1.5 font-mono text-[11px] text-[#7D7D85]">
              External · {product.architecture} · {product.version}
            </p>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(product);
            }}
            className="btn-sheen group/btn mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.04] py-3 text-sm font-semibold text-white transition-all duration-300 group-hover:border-[#7B3FE4]/60 hover:border-[#7B3FE4] hover:bg-[#7B3FE4]"
          >
            <span>View product</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1" />
          </button>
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
            <p className="font-mono text-[11px] tracking-[0.18em] text-[#A77BFF] uppercase">
              Catalog
            </p>
            <h2 className="mt-2.5 font-display text-3xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
              Choose your title.
            </h2>
          </div>
          <p className="max-w-sm text-sm text-[#8E8E93]">
            Select a product to inspect compatibility, features, and license tiers.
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
