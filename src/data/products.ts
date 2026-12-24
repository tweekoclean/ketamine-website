export interface SoftwareToggle {
  id: string;
  label: string;
  category: 'Combat' | 'Visuals' | 'System';
  description: string;
  defaultEnabled: boolean;
  value?: number;
  unit?: string;
  min?: number;
  max?: number;
}

export interface ProductPlan {
  id: string;
  name: string;
  duration: string;
  price: string;
  highlight?: boolean;
  badge?: string;
}

export interface Product {
  id: 'rob-run' | 'fortnite' | 'r6-siege';
  name: string;
  shortName: string;
  subtitle: string;
  tagline: string;
  description: string;
  /** Official game banner edited via dark editorial grading */
  banner: string;
  bannerPosition?: string;
  version: string;
  status: 'online' | 'updating';
  statusLabel: string;
  architecture: string;
  lastUpdate: string;
  latency: string;
  fpsImpact: string;
  compatibility: string[];
  clientWindowTitle: string;
  miniMetrics: { label: string; value: string }[];
  toggles: SoftwareToggle[];
  plans: ProductPlan[];
  highlights: string[];
}

export const DISCORD_URL = 'https://discord.gg/ketamine';

export const PRODUCTS: Product[] = [
  {
    id: 'rob-run',
    name: 'ROB RUN',
    shortName: 'Rob Run',
    subtitle: 'Extraction & Precision Module',
    tagline: 'Clean route awareness, objective tracking, and calibrated precision for extraction runs.',
    description:
      'Engineered specifically for ROB RUN. Delivers an ultra-lightweight native overlay with sub-millisecond response, instant cloud profile sync, and rock-solid stability with zero frame drops.',
    banner: '/images/banner-rob-run.jpg',
    bannerPosition: 'center 30%',
    version: 'v3.4.2',
    status: 'online',
    statusLabel: 'Online',
    architecture: 'Windows 10 / 11 x64',
    lastUpdate: 'Updated 4h ago',
    latency: '0.19 ms',
    fpsImpact: '< 0.4%',
    compatibility: ['Steam (x64)', 'Windows 10 & 11', 'Intel & AMD', 'Fullscreen & Borderless'],
    clientWindowTitle: 'ketamine://rob-run/core',
    miniMetrics: [
      { label: 'Sync', value: '240 Hz' },
      { label: 'Latency', value: '0.19 ms' },
      { label: 'Build', value: 'v3.4.2' },
    ],
    highlights: [
      'Ultra-light external overlay with zero noticeable FPS impact',
      'Clean extraction point, item, and distance indicators',
      'Ready-to-use profiles stored and synced in the cloud',
      'Instant activation in seconds via Ketamine Loader',
    ],
    toggles: [
      {
        id: 'rr-assist',
        label: 'Adaptive Assist',
        category: 'Combat',
        description: 'Progressive response curve with tunable smoothing.',
        defaultEnabled: true,
        value: 68,
        unit: '%',
        min: 10,
        max: 100,
      },
      {
        id: 'rr-fov',
        label: 'Active Radius',
        category: 'Combat',
        description: 'Discreet circular engagement zone adjustable in pixels.',
        defaultEnabled: true,
        value: 44,
        unit: 'px',
        min: 15,
        max: 110,
      },
      {
        id: 'rr-esp',
        label: 'Clean Spatial Overlay',
        category: 'Visuals',
        description: 'Crisp outlines with live distance telemetry.',
        defaultEnabled: true,
      },
      {
        id: 'rr-loot',
        label: 'Objective Filter',
        category: 'Visuals',
        description: 'Highlights high-priority targets and extraction routes.',
        defaultEnabled: false,
      },
      {
        id: 'rr-stream',
        label: 'Stream-Proof Mode',
        category: 'System',
        description: 'Completely hidden from recordings and livestreams.',
        defaultEnabled: true,
      },
    ],
    plans: [
      { id: 'rr-day', name: 'Daily', duration: '24 hours', price: '$4.99' },
      { id: 'rr-week', name: 'Weekly', duration: '7 days', price: '$14.99' },
      {
        id: 'rr-month',
        name: 'Monthly',
        duration: '30 days',
        price: '$29.99',
        highlight: true,
        badge: 'Recommended',
      },
      { id: 'rr-life', name: 'Lifetime', duration: 'Permanent', price: '$79.99' },
    ],
  },
  {
    id: 'fortnite',
    name: 'FORTNITE',
    shortName: 'Fortnite',
    subtitle: 'Competitive DX11 / DX12 Suite',
    tagline: 'Consistent precision, native rendering, and tournament-grade stability.',
    description:
      'Built to run natively across DirectX 11, DirectX 12, and Performance Mode. Minimalist control surface with per-weapon calibration and automatic cloud updates for every Epic patch.',
    banner: '/images/banner-fortnite.jpg',
    bannerPosition: 'center center',
    version: 'v5.8.1',
    status: 'online',
    statusLabel: 'Online',
    architecture: 'DX11 / DX12 / Performance',
    lastUpdate: 'Updated 2h ago',
    latency: '0.16 ms',
    fpsImpact: '< 0.3%',
    compatibility: ['DirectX 11 & 12', 'Performance Mode', 'Windows 10 & 11', 'KBM & Controller'],
    clientWindowTitle: 'ketamine://fortnite/engine',
    miniMetrics: [
      { label: 'Render', value: 'DX12' },
      { label: 'Latency', value: '0.16 ms' },
      { label: 'Build', value: 'v5.8.1' },
    ],
    highlights: [
      'Full support for DirectX 11, DirectX 12, and Performance Mode',
      'Humanized precision curves calibrated per weapon class',
      'Minimalist player, build, and rarity visual filters',
      'Competitive cloud configs synced across sessions',
    ],
    toggles: [
      {
        id: 'fn-smooth',
        label: 'Precision Curve',
        category: 'Combat',
        description: 'Linear interpolation with natural micro-smoothing.',
        defaultEnabled: true,
        value: 74,
        unit: '%',
        min: 10,
        max: 100,
      },
      {
        id: 'fn-predict',
        label: 'Ballistic Compensation',
        category: 'Combat',
        description: 'Dynamic lead and drop adjustment at range.',
        defaultEnabled: true,
        value: 58,
        unit: 'm',
        min: 15,
        max: 140,
      },
      {
        id: 'fn-visuals',
        label: 'Vector Outlines',
        category: 'Visuals',
        description: 'Razor-sharp rendering with zero HUD clutter.',
        defaultEnabled: true,
      },
      {
        id: 'fn-loot',
        label: 'Rarity Filter',
        category: 'Visuals',
        description: 'Displays only high-tier gear and consumables.',
        defaultEnabled: false,
      },
      {
        id: 'fn-cloud',
        label: 'Cloud Config Sync',
        category: 'System',
        description: 'Instant profile loading tied to your license key.',
        defaultEnabled: true,
      },
    ],
    plans: [
      { id: 'fn-day', name: 'Daily', duration: '24 hours', price: '$5.99' },
      { id: 'fn-week', name: 'Weekly', duration: '7 days', price: '$17.99' },
      {
        id: 'fn-month',
        name: 'Monthly',
        duration: '30 days',
        price: '$34.99',
        highlight: true,
        badge: 'Recommended',
      },
      { id: 'fn-life', name: 'Lifetime', duration: 'Permanent', price: '$89.99' },
    ],
  },
  {
    id: 'r6-siege',
    name: 'RAINBOW SIX SIEGE',
    shortName: 'R6 Siege',
    subtitle: 'High-Precision Tactical Module',
    tagline: 'Surgical operator, gadget, and angle awareness built for close-quarters combat.',
    description:
      'Designed for maximum visual discretion and rock-solid ranked stability. Live operator and gadget telemetry paired with fine micro-calibration tuned for every weapon class.',
    banner: '/images/banner-r6-siege.jpg',
    bannerPosition: 'center 22%',
    version: 'v4.2.0',
    status: 'online',
    statusLabel: 'Online',
    architecture: 'DirectX 12 & Vulkan',
    lastUpdate: 'Updated 3h ago',
    latency: '0.14 ms',
    fpsImpact: '< 0.2%',
    compatibility: ['Ubisoft Connect & Steam', 'DX12 & Vulkan', 'Windows 10 & 11', 'Up to 360 Hz'],
    clientWindowTitle: 'ketamine://r6-siege/tactical',
    miniMetrics: [
      { label: 'Engine', value: 'Vulkan' },
      { label: 'Latency', value: '0.14 ms' },
      { label: 'Build', value: 'v4.2.0' },
    ],
    highlights: [
      'Discreet operator, health, and gadget identification across the map',
      'Fine micro-calibration engineered for tight CQB angles',
      'Instant panic hotkey and stream-proof capture protection',
      'Rapid updates tracking every seasonal operation',
    ],
    toggles: [
      {
        id: 'r6-micro',
        label: 'CQB Micro-Calibration',
        category: 'Combat',
        description: 'Surgical response tuning for tight pixel angles.',
        defaultEnabled: true,
        value: 80,
        unit: '%',
        min: 10,
        max: 100,
      },
      {
        id: 'r6-recoil',
        label: 'Progressive Stabilization',
        category: 'Combat',
        description: 'Configurable stability compensation per operator.',
        defaultEnabled: true,
        value: 62,
        unit: '%',
        min: 0,
        max: 100,
      },
      {
        id: 'r6-ops',
        label: 'Operator Telemetry',
        category: 'Visuals',
        description: 'Real-time class, distance, and integrity readout.',
        defaultEnabled: true,
      },
      {
        id: 'r6-gadgets',
        label: 'Gadget Scanner',
        category: 'Visuals',
        description: 'Marks active cameras, drones, and traps.',
        defaultEnabled: true,
      },
      {
        id: 'r6-panic',
        label: 'Instant Disable Key',
        category: 'System',
        description: 'Pauses and hides the client on a single keystroke.',
        defaultEnabled: true,
      },
    ],
    plans: [
      { id: 'r6-day', name: 'Daily', duration: '24 hours', price: '$6.99' },
      { id: 'r6-week', name: 'Weekly', duration: '7 days', price: '$19.99' },
      {
        id: 'r6-month',
        name: 'Monthly',
        duration: '30 days',
        price: '$39.99',
        highlight: true,
        badge: 'Recommended',
      },
      { id: 'r6-life', name: 'Lifetime', duration: 'Permanent', price: '$99.99' },
    ],
  },
];

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'How do I purchase?',
    answer:
      'Choose your title (Rob Run, Fortnite, or Rainbow Six Siege), click "View product" to select a license tier, and complete your order through our official Discord server (discord.gg/ketamine) with automated key delivery.',
  },
  {
    question: 'How does activation work?',
    answer:
      'Once payment is confirmed, you instantly receive your unique license key and the Ketamine Loader. Sign in with your key, select your game, and click launch — the environment configures itself automatically.',
  },
  {
    question: 'What payment methods are accepted?',
    answer:
      'We accept instant payments via Credit/Debit Card, Crypto (USDT, LTC, BTC), and regional instant transfer options through our automated Discord checkout.',
  },
  {
    question: 'How do I get support?',
    answer:
      'Our technical support team operates daily via dedicated tickets in discord.gg/ketamine, assisting with first-time setup, cloud profile tuning, and system compatibility.',
  },
  {
    question: 'How do updates work?',
    answer:
      'All updates are pushed automatically over the cloud directly to the Ketamine Loader. Whenever a game ships a new patch, your client syncs silently with no manual re-downloads.',
  },
];

export interface ChangelogEntry {
  id: string;
  game: string;
  version: string;
  date: string;
  note: string;
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    id: 'c1',
    game: 'Fortnite',
    version: 'v5.8.1',
    date: 'Today, 16:40',
    note: 'DirectX 12 render pipeline optimized, bringing overlay latency down to 0.16 ms.',
  },
  {
    id: 'c2',
    game: 'Rainbow Six Siege',
    version: 'v4.2.0',
    date: 'Today, 14:15',
    note: 'Updated full compatibility for the latest Vulkan and DX12 seasonal build.',
  },
  {
    id: 'c3',
    game: 'Rob Run',
    version: 'v3.4.2',
    date: 'Yesterday, 22:05',
    note: 'Added refined extraction filters and instant cloud profile synchronization.',
  },
];
