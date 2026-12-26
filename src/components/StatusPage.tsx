import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Cloud,
  Download,
  KeyRound,
  Play,
  RefreshCw,
  Server,
  Zap,
} from 'lucide-react';
import { CHANGELOG, DISCORD_URL, PRODUCTS, type Product } from '../data/products';

interface StatusPageProps {
  onBackHome: () => void;
  onSelectProduct: (product: Product) => void;
}

interface LiveProductRow {
  id: number;
  slug: string;
  name: string;
  description: string;
  status: 'working' | 'testing' | 'update' | 'outdated';
  version: string;
  has_file: boolean;
  has_image: boolean;
  updated_at: number;
}

const INFRA_SERVICES = [
  { name: 'Ketamine Loader', detail: 'Authentication & injection servers', icon: Server },
  { name: 'Cloud Config Sync', detail: 'Preset storage & share codes', icon: Cloud },
  { name: 'Automated Delivery', detail: 'Instant key issuance via Discord', icon: Zap },
];

const SETUP_STEPS = [
  {
    icon: KeyRound,
    title: 'Get your key',
    description: 'Select a license tier and receive your key automatically via Discord.',
  },
  {
    icon: Download,
    title: 'Run the Loader',
    description: 'Sign in with your key inside Ketamine Loader — no manual files required.',
  },
  {
    icon: Play,
    title: 'Launch & play',
    description: 'Open your game and press INSERT to toggle the in-game menu.',
  },
];

function statusMeta(status: string) {
  switch (status) {
    case 'working':
      return { label: 'Undetected', color: 'text-emerald-400', dot: 'bg-emerald-400', ok: true };
    case 'testing':
      return { label: 'Testing', color: 'text-amber-300', dot: 'bg-amber-400', ok: true };
    case 'update':
      return { label: 'Updating', color: 'text-[#C4B5FD]', dot: 'bg-[#A77BFF]', ok: false };
    case 'outdated':
      return { label: 'Outdated', color: 'text-rose-400', dot: 'bg-rose-400', ok: false };
    default:
      return { label: 'Undetected', color: 'text-emerald-400', dot: 'bg-emerald-400', ok: true };
  }
}

function relativeTime(ts: number) {
  if (!ts) return 'Synced';
  const diff = Math.max(0, Math.floor(Date.now() / 1000) - ts);
  if (diff < 60) return 'Updated just now';
  if (diff < 3600) return `Updated ${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `Updated ${Math.floor(diff / 3600)}h ago`;
  return `Updated ${Math.floor(diff / 86400)}d ago`;
}

export function StatusPage({ onBackHome, onSelectProduct }: StatusPageProps) {
  const [liveRows, setLiveRows] = useState<LiveProductRow[] | null>(null);
  const [hasLoader, setHasLoader] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/public/products')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.ok) return;
        if (typeof data.has_loader === 'boolean') setHasLoader(data.has_loader);
        if (data.database_ready && Array.isArray(data.products) && data.products.length > 0) {
          setLiveRows(data.products);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const displayProducts = liveRows
    ? liveRows.map((row) => {
        const matched = PRODUCTS.find((p) => p.id === row.slug);
        return {
          key: String(row.id),
          name: row.name,
          banner: row.has_image ? `/media/product/${row.id}` : matched?.banner || '/images/banner-fortnite.jpg',
          bannerPosition: matched?.bannerPosition || 'center center',
          architecture: matched?.architecture || 'Windows 10 / 11 x64',
          version: row.version.startsWith('v') ? row.version : `v${row.version}`,
          status: row.status,
          lastUpdate: relativeTime(row.updated_at),
          catalogProduct: matched || null,
        };
      })
    : PRODUCTS.map((p) => ({
        key: p.id,
        name: p.name,
        banner: p.banner,
        bannerPosition: p.bannerPosition || 'center center',
        architecture: p.architecture,
        version: p.version,
        status: 'working' as const,
        lastUpdate: p.lastUpdate,
        catalogProduct: p,
      }));

  const workingCount = displayProducts.filter((p) => p.status === 'working' || p.status === 'testing').length;

  return (
    <section className="min-h-screen bg-transparent pt-28 pb-24 sm:pt-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="mb-10"
        >
          <button
            type="button"
            onClick={onBackHome}
            className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-[#8E8E93] transition-colors hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to store</span>
          </button>

          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                <span className="animate-pulse-subtle h-2 w-2 rounded-full bg-emerald-400" />
                <span>
                  {workingCount === displayProducts.length
                    ? 'All Systems Operational'
                    : `${workingCount}/${displayProducts.length} Operational`}
                </span>
              </div>
              <h1 className="font-display text-4xl font-bold tracking-[-0.035em] text-white sm:text-5xl">
                Live Status
              </h1>
              <p className="mt-2.5 max-w-xl text-sm text-[#8E8E93] sm:text-base">
                Real-time detection status, current build versions, and cloud update history across
                every supported title.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
              {hasLoader && (
                <a
                  href="/download/loader"
                  className="inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-md transition-all hover:border-[#7B3FE4] hover:bg-[#7B3FE4]/20"
                >
                  <Download className="h-3.5 w-3.5 text-[#A77BFF]" />
                  <span>Download Loader</span>
                </a>
              )}
              <a
                href={DISCORD_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-sheen inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.04] px-5 py-2.5 text-xs font-semibold text-white backdrop-blur-md transition-all hover:border-[#7B3FE4] hover:bg-[#7B3FE4]"
              >
                <span>Live alerts on Discord</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </motion.div>

        {/* Product Status Matrix */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="rim-top overflow-hidden rounded-2xl border border-white/[0.08] bg-[#08070F]/85 shadow-[0_28px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl"
        >
          <div className="flex items-center justify-between border-b border-white/[0.07] bg-white/[0.02] px-6 py-3.5 text-[11px] font-semibold tracking-[0.14em] text-[#7D7D85] uppercase">
            <span>Supported Titles</span>
            <span>
              {workingCount} / {displayProducts.length} Active
            </span>
          </div>

          <div className="divide-y divide-white/[0.07]">
            {displayProducts.map((item) => {
              const st = statusMeta(item.status);
              return (
                <div
                  key={item.key}
                  onClick={() => item.catalogProduct && onSelectProduct(item.catalogProduct)}
                  className={`group flex flex-col justify-between gap-4 p-5 transition-colors hover:bg-[#7B3FE4]/[0.06] sm:flex-row sm:items-center sm:px-6 ${
                    item.catalogProduct ? 'cursor-pointer' : ''
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-20 shrink-0 overflow-hidden rounded-lg border border-white/[0.08] bg-black">
                      <img
                        src={item.banner}
                        alt={item.name}
                        style={{ objectPosition: item.bannerPosition }}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div>
                      <h2 className="font-display text-base font-bold text-white">{item.name}</h2>
                      <p className="mt-0.5 text-xs font-medium text-[#7D7D85]">
                        {item.architecture} · {item.version}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-6 sm:justify-end">
                    <div className={`flex items-center gap-2 text-xs font-semibold ${st.color}`}>
                      {st.ok ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : item.status === 'update' ? (
                        <RefreshCw className="h-4 w-4" />
                      ) : (
                        <AlertTriangle className="h-4 w-4" />
                      )}
                      <span>{st.label}</span>
                    </div>

                    <span className="hidden text-xs font-medium text-[#8E8E93] md:inline">
                      {item.lastUpdate}
                    </span>

                    {item.catalogProduct && (
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.03] px-3.5 py-2 text-xs font-semibold text-white transition-all group-hover:border-[#7B3FE4] group-hover:bg-[#7B3FE4]">
                        <span>Plans</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Core Services + Recent Changelog */}
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.14 }}
            className="rounded-2xl border border-white/[0.08] bg-[#08070F]/80 p-6 backdrop-blur-xl lg:col-span-5"
          >
            <p className="text-[11px] font-semibold tracking-[0.16em] text-[#A77BFF] uppercase">
              Infrastructure
            </p>
            <h2 className="mt-1.5 font-display text-lg font-bold text-white">Core Services</h2>

            <div className="mt-5 space-y-3">
              {INFRA_SERVICES.map((svc) => {
                const Icon = svc.icon;
                return (
                  <div
                    key={svc.name}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="h-4 w-4 text-[#A77BFF]" />
                      <div>
                        <p className="text-sm font-semibold text-white">{svc.name}</p>
                        <p className="text-[11px] text-[#7D7D85]">{svc.detail}</p>
                      </div>
                    </div>
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      ONLINE
                    </span>
                  </div>
                );
              })}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="rounded-2xl border border-white/[0.08] bg-[#08070F]/80 p-6 backdrop-blur-xl lg:col-span-7"
          >
            <p className="text-[11px] font-semibold tracking-[0.16em] text-[#A77BFF] uppercase">
              Release Feed
            </p>
            <h2 className="mt-1.5 font-display text-lg font-bold text-white">Recent Updates</h2>

            <div className="mt-5 space-y-3">
              {CHANGELOG.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4"
                >
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="font-semibold text-[#D6C2FF]">
                      {entry.game} · {entry.version}
                    </span>
                    <span className="text-[#6E6E77]">{entry.date}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#98989F]">{entry.note}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Minimal 3-Step Getting Started Row */}
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {SETUP_STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.24 + idx * 0.06 }}
                className="flex items-start gap-4 rounded-2xl border border-white/[0.07] bg-[#08070F]/70 p-5 backdrop-blur-xl"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.09] bg-[#100D1D] text-[#A77BFF]">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-white">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#8E8E93]">{item.description}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
