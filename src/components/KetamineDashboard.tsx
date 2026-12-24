import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowUpRight,
  Check,
  Cloud,
  Copy,
  Crosshair,
  Eye,
  FolderSync,
  LayoutDashboard,
  Maximize2,
  Play,
  Plus,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Sliders,
  Terminal,
} from 'lucide-react';
import { CHANGELOG, DISCORD_URL, PRODUCTS, type Product } from '../data/products';
import { KetamineLogo } from './KetamineLogo';

type DashTab = 'overview' | 'config' | 'profiles' | 'status';
type ModuleCategory = 'Combat' | 'Visuals' | 'System';

interface CloudProfile {
  id: string;
  name: string;
  code: string;
  gameId: Product['id'];
  updated: string;
}

interface KetamineDashboardProps {
  fullScreen?: boolean;
  onExpandFullScreen?: () => void;
  onSelectProduct: (product: Product) => void;
}

const INITIAL_PROFILES: CloudProfile[] = [
  { id: 'p1', name: 'Legit Pro', code: 'KET-FN-884A', gameId: 'fortnite', updated: 'Today, 17:10' },
  { id: 'p2', name: 'CQB Precision', code: 'KET-R6-319C', gameId: 'r6-siege', updated: 'Today, 15:42' },
  { id: 'p3', name: 'Extract Clean', code: 'KET-RR-502B', gameId: 'rob-run', updated: 'Yesterday, 21:08' },
];

export function KetamineDashboard({
  fullScreen = false,
  onExpandFullScreen,
  onSelectProduct,
}: KetamineDashboardProps) {
  const [activeTab, setActiveTab] = useState<DashTab>('overview');
  const [selectedGameId, setSelectedGameId] = useState<Product['id']>('fortnite');
  const [moduleCategory, setModuleCategory] = useState<ModuleCategory>('Combat');
  const [launchState, setLaunchState] = useState<'idle' | 'auth' | 'sync' | 'ready'>('idle');
  const [profiles, setProfiles] = useState<CloudProfile[]>(INITIAL_PROFILES);
  const [activeProfileId, setActiveProfileId] = useState<string>('p1');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [newProfileName, setNewProfileName] = useState('');

  const initialControls = useMemo(() => {
    const map: Record<string, { enabled: boolean; value?: number }> = {};
    for (const p of PRODUCTS) {
      for (const t of p.toggles) {
        map[t.id] = { enabled: t.defaultEnabled, value: t.value };
      }
    }
    return map;
  }, []);

  const [controls, setControls] = useState(initialControls);

  const product = PRODUCTS.find((p) => p.id === selectedGameId) ?? PRODUCTS[1];
  const filteredToggles = product.toggles.filter((t) => t.category === moduleCategory);

  const handleLaunchLoader = () => {
    if (launchState === 'auth' || launchState === 'sync') return;
    setLaunchState('auth');
    window.setTimeout(() => setLaunchState('sync'), 650);
    window.setTimeout(() => setLaunchState('ready'), 1350);
  };

  const handleCreateProfile = () => {
    const clean = newProfileName.trim();
    if (!clean) return;
    const prefix =
      selectedGameId === 'fortnite' ? 'FN' : selectedGameId === 'r6-siege' ? 'R6' : 'RR';
    const randomCode = `KET-${prefix}-${Math.floor(100 + Math.random() * 899)}X`;
    const created: CloudProfile = {
      id: `p-${Date.now()}`,
      name: clean,
      code: randomCode,
      gameId: selectedGameId,
      updated: 'Just now',
    };
    setProfiles((prev) => [created, ...prev]);
    setActiveProfileId(created.id);
    setNewProfileName('');
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 1600);
  };

  const primarySliderToggle = product.toggles.find((t) => t.value !== undefined);
  const sliderVal = primarySliderToggle ? controls[primarySliderToggle.id]?.value ?? 68 : 68;
  const anyCombatOn = product.toggles
    .filter((t) => t.category === 'Combat')
    .some((t) => controls[t.id]?.enabled);
  const anyVisualOn = product.toggles
    .filter((t) => t.category === 'Visuals')
    .some((t) => controls[t.id]?.enabled);

  const dashboardShell = (
    <div className="rim-top overflow-hidden rounded-2xl border border-white/[0.09] bg-[#08070E]/88 shadow-[0_36px_110px_rgba(0,0,0,0.85)] backdrop-blur-2xl">
      {/* Top Command Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] bg-[#0B0B11] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#7B3FE4]" />
          </div>
          <span className="font-mono text-[11px] text-[#8E8E93]">
            ketamine-os — {product.shortName.toLowerCase()} ({product.version})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-white/[0.08] bg-black/50 p-0.5">
            {PRODUCTS.map((item) => {
              const active = item.id === selectedGameId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedGameId(item.id);
                    setLaunchState('idle');
                  }}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active ? 'bg-[#7B3FE4] text-white' : 'text-[#8E8E93] hover:text-white'
                  }`}
                >
                  {item.shortName}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleLaunchLoader}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              launchState === 'ready'
                ? 'border border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                : 'bg-[#7B3FE4] text-white hover:bg-[#8B52F2]'
            }`}
          >
            {launchState === 'idle' && (
              <>
                <Play className="h-3 w-3 fill-current" />
                <span>Launch Loader</span>
              </>
            )}
            {launchState === 'auth' && (
              <>
                <RefreshCw className="h-3 w-3 animate-spin" />
                <span>Authenticating...</span>
              </>
            )}
            {launchState === 'sync' && (
              <>
                <Cloud className="h-3 w-3 animate-pulse" />
                <span>Syncing Cloud...</span>
              </>
            )}
            {launchState === 'ready' && (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Module Ready</span>
              </>
            )}
          </button>

          {!fullScreen && onExpandFullScreen && (
            <button
              type="button"
              onClick={onExpandFullScreen}
              title="Open Fullscreen Dashboard"
              className="hidden h-7 w-7 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-[#8E8E93] transition-colors hover:border-[#7B3FE4]/50 hover:text-white sm:inline-flex"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Dashboard Body */}
      <div className="grid lg:grid-cols-12">
        <aside className="flex flex-col justify-between border-b border-white/[0.07] bg-[#06060A] p-4 lg:col-span-3 lg:border-r lg:border-b-0 xl:col-span-2">
          <div>
            <div className="mb-6 hidden items-center justify-between lg:flex">
              <KetamineLogo size={26} showWordmark />
            </div>

            <nav className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-1">
              {(
                [
                  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
                  { id: 'config', label: 'Configurator', icon: Sliders },
                  { id: 'profiles', label: 'Cloud Profiles', icon: FolderSync },
                  { id: 'status', label: 'Status & Logs', icon: Terminal },
                ] as const
              ).map((nav) => {
                const active = activeTab === nav.id;
                return (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => setActiveTab(nav.id)}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#7B3FE4]/18 text-white'
                        : 'text-[#8E8E93] hover:bg-white/[0.04] hover:text-white'
                    }`}
                  >
                    <nav.icon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        active ? 'text-[#A77BFF]' : 'text-[#6E6E77]'
                      }`}
                    />
                    <span className="truncate">{nav.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="mt-6 hidden space-y-3 border-t border-white/[0.06] pt-4 lg:block">
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] text-[#A77BFF]">PRO LICENSE</span>
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </div>
              <p className="mt-1 text-xs font-semibold text-white">Session #4092</p>
              <p className="mt-0.5 font-mono text-[10px] text-[#6E6E77]">HWID Verified</p>
            </div>
            <a
              href={DISCORD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-lg border border-white/[0.07] px-3 py-2 text-[11px] text-[#8E8E93] transition-colors hover:border-[#7B3FE4]/40 hover:text-white"
            >
              <span>Discord Support</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </aside>

        {/* Main Workspace Panel */}
        <div className="min-h-[520px] min-w-0 p-4 sm:p-6 lg:col-span-9 xl:col-span-10">
          <AnimatePresence mode="wait">
            {/* TAB 1: OVERVIEW */}
            {activeTab === 'overview' && (
              <motion.div
                key="tab-overview"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { label: 'Network Status', value: 'Operational', accent: 'text-emerald-400' },
                    { label: 'Overlay Latency', value: product.latency, accent: 'text-white' },
                    { label: 'Active Build', value: product.version, accent: 'text-[#C4B5FD]' },
                    { label: 'FPS Impact', value: product.fpsImpact, accent: 'text-white' },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      className="rounded-xl border border-white/[0.07] bg-[#0B0B11] p-4"
                    >
                      <p className="text-[11px] text-[#7D7D85]">{kpi.label}</p>
                      <p className={`mt-1.5 font-mono text-lg font-semibold ${kpi.accent}`}>
                        {kpi.value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="grid gap-5 xl:grid-cols-12">
                  <div className="min-w-0 overflow-hidden rounded-xl border border-white/[0.07] bg-[#0B0B11] p-4 sm:p-5 xl:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] tracking-[0.14em] text-[#A77BFF] uppercase">
                          Live Telemetry
                        </p>
                        <h3 className="mt-1 truncate font-display text-sm font-bold text-white sm:text-base">
                          Pipeline Stability — {product.shortName}
                        </h3>
                      </div>
                      <span className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] text-emerald-400">
                        <Activity className="h-3.5 w-3.5" />
                        99.98%
                      </span>
                    </div>

                    <div className="mt-5 h-40 w-full overflow-hidden sm:h-44">
                      <svg
                        viewBox="0 0 500 160"
                        preserveAspectRatio="none"
                        className="h-full w-full"
                        aria-label="Latency stability graph"
                      >
                        <defs>
                          <linearGradient id="dash-area" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#7B3FE4" stopOpacity="0.34" />
                            <stop offset="100%" stopColor="#7B3FE4" stopOpacity="0" />
                          </linearGradient>
                        </defs>
                        {[30, 75, 120].map((y) => (
                          <line
                            key={y}
                            x1="0"
                            y1={y}
                            x2="500"
                            y2={y}
                            stroke="rgba(255,255,255,0.06)"
                            strokeDasharray="3 4"
                          />
                        ))}
                        <path
                          d="M0 110 C45 104, 70 86, 115 92 C160 98, 190 66, 240 72 C290 78, 325 56, 375 60 C425 64, 460 48, 500 52 L500 155 L0 155 Z"
                          fill="url(#dash-area)"
                        />
                        <path
                          d="M0 110 C45 104, 70 86, 115 92 C160 98, 190 66, 240 72 C290 78, 325 56, 375 60 C425 64, 460 48, 500 52"
                          fill="none"
                          stroke="#A77BFF"
                          strokeWidth="2"
                        />
                        <circle cx="500" cy="52" r="4" fill="#FFFFFF" stroke="#7B3FE4" strokeWidth="2" />
                      </svg>
                    </div>
                    <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-[#6E6E77]">
                      <span>-60s</span>
                      <span>-40s</span>
                      <span>-20s</span>
                      <span>Now ({product.latency})</span>
                    </div>
                  </div>

                  <div className="min-w-0 overflow-hidden rounded-xl border border-white/[0.07] bg-[#0B0B11] p-4 sm:p-5 xl:col-span-5">
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <h3 className="font-display text-sm font-bold text-white">
                        Available Modules
                      </h3>
                      <span className="shrink-0 font-mono text-[10px] text-[#8E8E93]">
                        3/3 ONLINE
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {PRODUCTS.map((item) => {
                        const selected = item.id === selectedGameId;
                        return (
                          <div
                            key={item.id}
                            className={`group flex flex-wrap items-center justify-between gap-2.5 rounded-xl border p-2.5 transition-colors ${
                              selected
                                ? 'border-[#7B3FE4]/50 bg-[#7B3FE4]/10'
                                : 'border-white/[0.06] bg-white/[0.015] hover:border-white/[0.14]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedGameId(item.id)}
                              className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                            >
                              <div className="relative h-10 w-14 shrink-0 overflow-hidden rounded-lg border border-white/[0.08]">
                                <img
                                  src={item.banner}
                                  alt={item.name}
                                  style={{ objectPosition: item.bannerPosition }}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-white">
                                  {item.shortName}
                                </p>
                                <p className="truncate font-mono text-[10px] text-[#8E8E93]">
                                  {item.version} • {item.latency}
                                </p>
                              </div>
                            </button>

                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedGameId(item.id);
                                  setActiveTab('config');
                                }}
                                className="rounded-md border border-white/[0.09] px-2 py-1 text-[11px] font-medium text-[#E5E5EA] transition-colors hover:border-[#7B3FE4]/50 hover:text-white"
                              >
                                Tune
                              </button>
                              <button
                                type="button"
                                onClick={() => onSelectProduct(item)}
                                className="rounded-md bg-white/[0.06] px-2 py-1 text-[11px] font-medium text-white transition-colors hover:bg-[#7B3FE4]"
                              >
                                Plans
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* TAB 2: CONFIGURATOR */}
            {activeTab === 'config' && (
              <motion.div
                key="tab-config"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="grid gap-6 xl:grid-cols-12"
              >
                <div className="space-y-4 xl:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-mono text-[10px] tracking-[0.14em] text-[#A77BFF] uppercase">
                        Configurator — {product.name}
                      </p>
                      <h3 className="mt-0.5 font-display text-lg font-bold text-white">
                        Real-time parameters
                      </h3>
                    </div>

                    <div className="flex gap-1 rounded-lg border border-white/[0.08] bg-black/40 p-1">
                      {(
                        [
                          { id: 'Combat', icon: Crosshair },
                          { id: 'Visuals', icon: Eye },
                          { id: 'System', icon: Settings2 },
                        ] as const
                      ).map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setModuleCategory(cat.id)}
                          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                            moduleCategory === cat.id
                              ? 'bg-[#7B3FE4] text-white'
                              : 'text-[#8E8E93] hover:text-white'
                          }`}
                        >
                          <cat.icon className="h-3.5 w-3.5" />
                          <span>{cat.id}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    {filteredToggles.map((toggle) => {
                      const state = controls[toggle.id] ?? {
                        enabled: toggle.defaultEnabled,
                        value: toggle.value,
                      };
                      return (
                        <div
                          key={toggle.id}
                          className={`rounded-xl border p-4 transition-colors ${
                            state.enabled
                              ? 'border-[#7B3FE4]/45 bg-[#100D1A]'
                              : 'border-white/[0.07] bg-[#0B0B11]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <p className="text-sm font-semibold text-white">{toggle.label}</p>
                              <p className="mt-0.5 text-xs text-[#8E8E93]">{toggle.description}</p>
                            </div>
                            <button
                              type="button"
                              aria-label={`Toggle ${toggle.label}`}
                              onClick={() =>
                                setControls((prev) => ({
                                  ...prev,
                                  [toggle.id]: { ...state, enabled: !state.enabled },
                                }))
                              }
                              className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                                state.enabled ? 'bg-[#7B3FE4]' : 'bg-white/[0.14]'
                              }`}
                            >
                              <span
                                className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                                  state.enabled ? 'translate-x-[18px]' : 'translate-x-[3px]'
                                }`}
                              />
                            </button>
                          </div>

                          {toggle.value !== undefined && (
                            <div className="mt-3.5 border-t border-white/[0.06] pt-3">
                              <div className="mb-1.5 flex items-center justify-between font-mono text-[11px]">
                                <span className="text-[#7D7D85]">Calibration</span>
                                <span className="text-[#D6C2FF]">
                                  {state.value}
                                  {toggle.unit}
                                </span>
                              </div>
                              <input
                                type="range"
                                min={toggle.min ?? 0}
                                max={toggle.max ?? 100}
                                value={state.value ?? toggle.value}
                                onChange={(e) =>
                                  setControls((prev) => ({
                                    ...prev,
                                    [toggle.id]: { ...state, value: Number(e.target.value) },
                                  }))
                                }
                                className="ket-range w-full"
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-white/[0.07] bg-[#0B0B11] p-5 xl:col-span-5">
                  <div>
                    <div className="mb-3 flex items-center justify-between font-mono text-[10px]">
                      <span className="text-[#8E8E93] uppercase">Overlay Preview</span>
                      <span className="text-[#A77BFF]">HOTKEY: INSERT</span>
                    </div>

                    <div className="relative h-64 overflow-hidden rounded-xl border border-white/[0.08] bg-black">
                      <img
                        src={product.banner}
                        alt={product.name}
                        style={{ objectPosition: product.bannerPosition }}
                        className="h-full w-full object-cover opacity-50"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />

                      <svg
                        viewBox="0 0 280 220"
                        className="absolute inset-0 h-full w-full"
                        aria-hidden="true"
                      >
                        <line x1="140" y1="0" x2="140" y2="220" stroke="rgba(255,255,255,0.05)" />
                        <line x1="0" y1="110" x2="280" y2="110" stroke="rgba(255,255,255,0.05)" />
                        {anyCombatOn && (
                          <circle
                            cx="140"
                            cy="110"
                            r={Math.max(22, Math.min(72, sliderVal * 0.72))}
                            fill="rgba(123,63,228,0.06)"
                            stroke="#A77BFF"
                            strokeWidth="1"
                            strokeDasharray="4 4"
                          />
                        )}
                        {anyVisualOn && (
                          <g>
                            <path
                              d="M104 54 L104 42 L116 42 M164 42 L176 42 L176 54 M176 166 L176 178 L164 178 M116 178 L104 178 L104 166"
                              fill="none"
                              stroke="#D6C2FF"
                              strokeWidth="1.5"
                            />
                            <rect x="96" y="42" width="2.5" height="136" fill="rgba(255,255,255,0.14)" />
                            <rect x="96" y="62" width="2.5" height="116" fill="#34D399" />
                          </g>
                        )}
                        <circle cx="140" cy="110" r="2" fill="#FFFFFF" />
                      </svg>

                      <div className="absolute inset-x-3.5 bottom-3 flex items-center justify-between font-mono text-[10px]">
                        <span className="text-[#8E8E93]">{product.architecture}</span>
                        <span className="text-emerald-400">{product.latency}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="btn-sheen mt-5 w-full rounded-xl bg-[#7B3FE4] py-3 text-xs font-semibold text-white transition-colors hover:bg-[#8B52F2]"
                  >
                    Get {product.name} License
                  </button>
                </div>
              </motion.div>
            )}

            {/* TAB 3: CLOUD PROFILES */}
            {activeTab === 'profiles' && (
              <motion.div
                key="tab-profiles"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="space-y-5"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.14em] text-[#A77BFF] uppercase">
                      Cloud Storage
                    </p>
                    <h3 className="mt-0.5 font-display text-lg font-bold text-white">
                      Synced profiles
                    </h3>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newProfileName}
                      onChange={(e) => setNewProfileName(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleCreateProfile()}
                      placeholder="New profile name..."
                      className="rounded-lg border border-white/[0.1] bg-black/50 px-3 py-2 text-xs text-white placeholder-[#6E6E77] focus:border-[#7B3FE4] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCreateProfile}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#7B3FE4] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#8B52F2]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Save</span>
                    </button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {profiles.map((prof) => {
                    const active = prof.id === activeProfileId;
                    const game = PRODUCTS.find((g) => g.id === prof.gameId) ?? PRODUCTS[0];
                    return (
                      <div
                        key={prof.id}
                        className={`rounded-xl border p-4 transition-colors ${
                          active
                            ? 'border-[#7B3FE4]/55 bg-[#110E1C]'
                            : 'border-white/[0.07] bg-[#0B0B11]'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-display text-sm font-bold text-white">{prof.name}</p>
                            <p className="mt-0.5 text-xs text-[#8E8E93]">{game.name}</p>
                          </div>
                          {active && (
                            <span className="rounded bg-[#7B3FE4]/25 px-2 py-0.5 font-mono text-[10px] text-[#D6C2FF]">
                              ACTIVE
                            </span>
                          )}
                        </div>

                        <div className="mt-4 flex items-center justify-between rounded-lg border border-white/[0.06] bg-black/40 px-3 py-2 font-mono text-[11px]">
                          <span className="text-[#C4B5FD]">{prof.code}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyCode(prof.code)}
                            className="inline-flex items-center gap-1 text-[#8E8E93] hover:text-white"
                          >
                            {copiedCode === prof.code ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-400" />
                                <span className="text-emerald-400">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="mt-3 flex items-center justify-between text-[11px]">
                          <span className="text-[#6E6E77]">{prof.updated}</span>
                          {!active && (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveProfileId(prof.id);
                                setSelectedGameId(prof.gameId);
                              }}
                              className="font-medium text-[#A77BFF] hover:text-white"
                            >
                              Activate profile
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* TAB 4: STATUS & LOGS */}
            {activeTab === 'status' && (
              <motion.div
                key="tab-status"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="grid gap-6 xl:grid-cols-12"
              >
                <div className="space-y-3 xl:col-span-6">
                  <h3 className="font-display text-base font-bold text-white">Module Status</h3>
                  {PRODUCTS.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#0B0B11] px-4 py-3.5"
                    >
                      <div className="flex items-center gap-3">
                        <ShieldCheck className="h-4 w-4 text-emerald-400" />
                        <div>
                          <p className="text-sm font-semibold text-white">{item.name}</p>
                          <p className="font-mono text-[11px] text-[#7D7D85]">
                            {item.version} • {item.lastUpdate}
                          </p>
                        </div>
                      </div>
                      <span className="flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] text-emerald-300">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        ONLINE
                      </span>
                    </div>
                  ))}
                </div>

                <div className="space-y-3 xl:col-span-6">
                  <h3 className="font-display text-base font-bold text-white">Recent Updates</h3>
                  {CHANGELOG.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-xl border border-white/[0.07] bg-[#0B0B11] p-4"
                    >
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="text-[#C4B5FD]">
                          {entry.game} • {entry.version}
                        </span>
                        <span className="text-[#6E6E77]">{entry.date}</span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA]">{entry.note}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );

  if (fullScreen) {
    return (
      <section className="min-h-screen bg-transparent pt-20 pb-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">{dashboardShell}</div>
      </section>
    );
  }

  return (
    <section id="dashboard" className="relative bg-transparent py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end"
        >
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] tracking-[0.18em] text-[#A77BFF] uppercase">
              Ketamine OS • Interactive Dashboard
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
              Total control from one workspace.
            </h2>
          </div>

          {onExpandFullScreen && (
            <button
              type="button"
              onClick={onExpandFullScreen}
              className="inline-flex items-center gap-2 self-start rounded-full border border-white/[0.12] bg-white/[0.03] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:border-[#7B3FE4]/55 hover:bg-[#7B3FE4]/15 md:self-auto"
            >
              <Maximize2 className="h-3.5 w-3.5 text-[#A77BFF]" />
              <span>Open Fullscreen</span>
            </button>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        >
          {dashboardShell}
        </motion.div>
      </div>
    </section>
  );
}
