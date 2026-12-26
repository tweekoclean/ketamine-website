import { motion } from 'framer-motion';
import { Cloud, RefreshCw, Zap, type LucideIcon } from 'lucide-react';

interface Pillar {
  title: string;
  subtitle: string;
  tag: string;
  icon: LucideIcon;
}

const PILLARS: Pillar[] = [
  {
    title: 'Instant Delivery',
    subtitle: 'Automated license key and Ketamine Loader access right after checkout.',
    tag: 'AUTOMATED',
    icon: Zap,
  },
  {
    title: 'Cloud Configs',
    subtitle: 'Save, load, and share custom menu presets directly through the loader.',
    tag: 'CLOUD SYNC',
    icon: Cloud,
  },
  {
    title: 'Silent Updates',
    subtitle: 'Automatic cloud builds keep every module up to date with zero manual downloads.',
    tag: 'ALWAYS READY',
    icon: RefreshCw,
  },
];

export function StatsBar() {
  return (
    <section className="relative pt-2 pb-10 sm:pt-4 sm:pb-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="rim-top relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#08070F]/75 shadow-[0_24px_70px_rgba(0,0,0,0.65)] backdrop-blur-xl"
        >
          {/* Subtle internal ambient violet glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[640px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(123,63,228,0.18)_0%,transparent_70%)] blur-2xl"
          />

          <div className="relative grid grid-cols-1 divide-y divide-white/[0.07] md:grid-cols-3 md:divide-x md:divide-y-0">
            {PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <motion.div
                  key={pillar.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{
                    duration: 0.5,
                    delay: idx * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="group relative flex flex-col justify-between p-6 transition-colors duration-300 hover:bg-[#7B3FE4]/[0.05] sm:p-7"
                >
                  {/* Top hover accent line */}
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#A77BFF]/70 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.09] bg-[#100D1D] text-[#B688FF] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-300 group-hover:border-[#A77BFF]/45 group-hover:bg-[#7B3FE4]/20 group-hover:text-white group-hover:shadow-[0_0_20px_rgba(123,63,228,0.35)]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="rounded-full border border-white/[0.07] bg-white/[0.025] px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] text-[#8E8E93] transition-colors group-hover:border-[#A77BFF]/30 group-hover:text-[#D6C2FF]">
                        {pillar.tag}
                      </span>
                    </div>

                    <h3 className="mt-5 font-display text-base font-bold tracking-tight text-[#F5F5F7]">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#8E8E93] sm:text-[13px]">
                      {pillar.subtitle}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
