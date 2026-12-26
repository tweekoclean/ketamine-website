import { motion } from 'framer-motion';
import {
  Headphones,
  KeyRound,
  LayoutDashboard,
  RefreshCcw,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';

interface FeatureItem {
  number: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

const FEATURES: FeatureItem[] = [
  {
    number: '01',
    title: 'Intuitive interface',
    description:
      'Minimalist desktop panel built for speed and clarity. Configure modules, profiles, and hotkeys in seconds with zero visual clutter.',
    icon: LayoutDashboard,
  },
  {
    number: '02',
    title: 'Frequent updates',
    description:
      'Continuous cloud delivery tracking every game patch, syncing silently through the loader without manual re-installs.',
    icon: RefreshCcw,
  },
  {
    number: '03',
    title: 'Dedicated support',
    description:
      'Fast technical assistance via tickets on discord.gg/ketamine covering setup, profile tuning, and system compatibility.',
    icon: Headphones,
  },
  {
    number: '04',
    title: 'Effortless activation',
    description:
      'Enter your license key in Ketamine Loader, select your title, and launch — the entire environment configures automatically.',
    icon: KeyRound,
  },
  {
    number: '05',
    title: 'Premium experience',
    description:
      'Engineered for zero frame drops, rock-solid session stability, and flagship software craftsmanship from start to finish.',
    icon: Sparkles,
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="border-t border-white/[0.08] bg-[#05040A]/55 py-24 backdrop-blur-md sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="mb-16 max-w-2xl"
        >
          <p className="text-[11px] font-semibold tracking-[0.18em] text-[#A77BFF] uppercase">
            Why Ketamine
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
            Built without excess.
          </h2>
        </motion.div>

        <div className="grid border-t border-white/[0.08] md:grid-cols-2 lg:grid-cols-5">
          {FEATURES.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.55, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                className="group border-b border-white/[0.08] py-8 pr-6 transition-colors hover:bg-white/[0.015] md:px-6 lg:border-r lg:border-b-0 lg:last:border-r-0"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold tabular-nums text-[#5E5E66]">{feature.number}</span>
                  <Icon className="h-4 w-4 text-[#8E8E93] transition-colors duration-200 group-hover:text-[#A77BFF]" />
                </div>

                <h3 className="mt-7 font-display text-lg font-bold tracking-tight text-[#F5F5F7]">
                  {feature.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#8E8E93]">
                  {feature.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
