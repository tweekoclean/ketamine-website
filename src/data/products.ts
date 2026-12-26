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
  numericPrice: number;
  perDay: string;
  highlight?: boolean;
  badge?: string;
}

export interface ProductFeatureGroup {
  category: 'Aimbot' | 'Visuals' | 'Misc';
  items: string[];
}

export interface ProductGalleryItem {
  src: string;
  label: string;
}

export interface Product {
  id: 'rob-run' | 'fortnite' | 'r6-siege';
  name: string;
  shortName: string;
  subtitle: string;
  tagline: string;
  description: string;
  banner: string;
  bannerPosition?: string;
  gallery: ProductGalleryItem[];
  version: string;
  status: 'online' | 'updating';
  statusLabel: string;
  os: string;
  cpu: string;
  antiCheat: string;
  displayMode: string;
  architecture: string;
  lastUpdate: string;
  latency: string;
  fpsImpact: string;
  compatibility: string[];
  clientWindowTitle: string;
  miniMetrics: { label: string; value: string }[];
  toggles: SoftwareToggle[];
  featureGroups: ProductFeatureGroup[];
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
    tagline: 'Smooth legit aimbot, full player ESP, extraction radar, and instant color presets in one clean menu.',
    description:
      'Smooth legit-looking aimbot, full player ESP, skeleton overlay, extraction radar, and instant color presets organized in one minimalist menu. Updated after every Rob Run patch with instant delivery.',
    banner: '/images/banner-rob-run.jpg',
    bannerPosition: 'center 30%',
    gallery: [
      { src: '/images/banner-rob-run.jpg', label: 'Rob Run Banner' },
      { src: '/images/menu-main.png', label: 'Ketamine Menu' },
      { src: '/images/menu-preview.png', label: 'Live ESP Preview' },
    ],
    version: 'v3.4.2',
    status: 'online',
    statusLabel: 'Undetected',
    os: 'Windows 10 & 11 (all versions)',
    cpu: 'AMD & Intel',
    antiCheat: 'Kernel Protected',
    displayMode: 'Borderless & Windowed',
    architecture: 'Windows 10 / 11 x64',
    lastUpdate: 'Updated 4h ago',
    latency: '0.19 ms',
    fpsImpact: '< 0.4%',
    compatibility: ['Steam (x64)', 'Windows 10 & 11', 'Intel & AMD', 'Borderless & Windowed'],
    clientWindowTitle: 'ketamine://rob-run/core',
    miniMetrics: [
      { label: 'Sync', value: '240 Hz' },
      { label: 'Latency', value: '0.19 ms' },
      { label: 'Build', value: 'v3.4.2' },
    ],
    highlights: [
      'Works on Windows 10 & 11, AMD and Intel.',
      'Instant license key delivered right after checkout.',
      'Updated automatically after every game patch.',
      '24/7 setup & config support in our Discord.',
    ],
    featureGroups: [
      {
        category: 'Aimbot',
        items: [
          'Enable Aimbot',
          'Visible Check',
          'Draw FOV Circle',
          'Adjustable Smoothing',
          'Target Bone Selector',
          'Dynamic Recoil Control',
          'Custom Aim Hotkey',
          'Team & Dead Check',
          'Prediction Tuning',
          'Max Distance Cap',
        ],
      },
      {
        category: 'Visuals',
        items: [
          'Player ESP',
          'Corner & Full Box',
          'Full Skeleton',
          'Health Bar & HP Text',
          'Snaplines',
          'Distance Telemetry',
          'Extraction Point Markers',
          'High-Value Loot Filter',
          'Adjustable Line Thickness',
          'Custom ESP Colors',
          'One-Click Color Presets',
          'Watermark Toggle',
        ],
      },
      {
        category: 'Misc',
        items: [
          'Cloud Config Profiles',
          'Instant Config Share Codes',
          'Custom Menu Hotkey (INSERT)',
          'Quick Unload / Safe Exit',
        ],
      },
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
        id: 'rr-cloud',
        label: 'Cloud Config Sync',
        category: 'System',
        description: 'Saves and loads your custom presets automatically.',
        defaultEnabled: true,
      },
    ],
    plans: [
      {
        id: 'rr-day',
        name: '1 Day',
        duration: '24 hours',
        price: '$4.99',
        numericPrice: 4.99,
        perDay: '$4.99 / day',
      },
      {
        id: 'rr-week',
        name: '1 Week',
        duration: '7 days',
        price: '$14.99',
        numericPrice: 14.99,
        perDay: '$2.14 / day',
      },
      {
        id: 'rr-month',
        name: '1 Month',
        duration: '30 days',
        price: '$29.99',
        numericPrice: 29.99,
        perDay: '$1.00 / day',
        highlight: true,
        badge: 'Popular',
      },
      {
        id: 'rr-life',
        name: 'Lifetime',
        duration: 'One-time payment',
        price: '$79.99',
        numericPrice: 79.99,
        perDay: 'One-time payment',
      },
    ],
  },
  {
    id: 'fortnite',
    name: 'FORTNITE',
    shortName: 'Fortnite',
    subtitle: 'Competitive DX11 / DX12 Suite',
    tagline: 'Humanized aimbot, full skeleton ESP, weapon config profiles, and native DX11/DX12 performance.',
    description:
      'Humanized competitive aimbot, full corner & skeleton ESP, ballistic prediction, and weapon-specific profiles in one clean menu. Runs natively on DirectX 11, DirectX 12, and Performance Mode with automatic patch updates.',
    banner: '/images/banner-fortnite.jpg',
    bannerPosition: 'center center',
    gallery: [
      { src: '/images/banner-fortnite.jpg', label: 'Fortnite Banner' },
      { src: '/images/menu-main.png', label: 'Ketamine Menu' },
      { src: '/images/menu-preview.png', label: 'Live ESP Preview' },
    ],
    version: 'v5.8.1',
    status: 'online',
    statusLabel: 'Undetected',
    os: 'Windows 10 & 11 (all versions)',
    cpu: 'AMD & Intel',
    antiCheat: 'EAC & BattlEye',
    displayMode: 'Borderless & Windowed',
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
      'Works on Windows 10 & 11, AMD and Intel.',
      'Native DX11, DX12, and Performance Mode support.',
      'Updated automatically after every Fortnite patch.',
      '24/7 setup & config support in our Discord.',
    ],
    featureGroups: [
      {
        category: 'Aimbot',
        items: [
          'Smooth Legit Aimbot',
          'Visible Check',
          'Draw FOV Circle',
          'Weapon-Class Profiles',
          'Ballistic Projectile Prediction',
          'Humanized Smoothing Curve',
          'Target Bone Priority',
          'Close-Range Trigger Mode',
          'Controller & Mouse Support',
          'Knock / Team Filter',
          'Max Aim Distance',
        ],
      },
      {
        category: 'Visuals',
        items: [
          'Player ESP',
          'Corner & 2D Box',
          'Full Skeleton Overlay',
          'Health & Shield Bars',
          'Distance & Platform Tag',
          'Snaplines',
          'Weapon & Rarity Filter',
          'Chest & Supply Drop ESP',
          'Vehicle Indicators',
          'Custom Thickness & Distance',
          'All White / Purple / Cyan Presets',
          'Live 3D Preview Model',
        ],
      },
      {
        category: 'Misc',
        items: [
          'Cloud Config Profiles',
          'Shareable Preset Codes',
          'Zero-Drop External Render',
          'Instant Panic / Unload Key',
        ],
      },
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
      {
        id: 'fn-day',
        name: '1 Day',
        duration: '24 hours',
        price: '$5.99',
        numericPrice: 5.99,
        perDay: '$5.99 / day',
      },
      {
        id: 'fn-week',
        name: '1 Week',
        duration: '7 days',
        price: '$17.99',
        numericPrice: 17.99,
        perDay: '$2.57 / day',
      },
      {
        id: 'fn-month',
        name: '1 Month',
        duration: '30 days',
        price: '$34.99',
        numericPrice: 34.99,
        perDay: '$1.17 / day',
        highlight: true,
        badge: 'Popular',
      },
      {
        id: 'fn-life',
        name: 'Lifetime',
        duration: 'One-time payment',
        price: '$89.99',
        numericPrice: 89.99,
        perDay: 'One-time payment',
      },
    ],
  },
  {
    id: 'r6-siege',
    name: 'RAINBOW SIX SIEGE',
    shortName: 'R6 Siege',
    subtitle: 'High-Precision Tactical Module',
    tagline: 'Surgical CQB aimbot, operator & gadget ESP, recoil control, and clean Vulkan/DX12 overlay.',
    description:
      'Surgical close-quarters aimbot, full operator & gadget ESP, progressive recoil stabilization, and real-time skeleton preview in one clean dark menu. Built for DirectX 12 and Vulkan with rapid seasonal patch updates.',
    banner: '/images/banner-r6-siege.jpg',
    bannerPosition: 'center 22%',
    gallery: [
      { src: '/images/banner-r6-siege.jpg', label: 'Rainbow Six Siege Banner' },
      { src: '/images/menu-main.png', label: 'Ketamine Menu' },
      { src: '/images/menu-preview.png', label: 'Live ESP Preview' },
    ],
    version: 'v4.2.0',
    status: 'online',
    statusLabel: 'Undetected',
    os: 'Windows 10 & 11 (all versions)',
    cpu: 'AMD & Intel',
    antiCheat: 'BattlEye',
    displayMode: 'Borderless & Windowed',
    architecture: 'DirectX 12 & Vulkan',
    lastUpdate: 'Updated 3h ago',
    latency: '0.14 ms',
    fpsImpact: '< 0.2%',
    compatibility: ['Ubisoft Connect & Steam', 'DX12 & Vulkan', 'Windows 10 & 11', 'Borderless & Windowed'],
    clientWindowTitle: 'ketamine://r6-siege/tactical',
    miniMetrics: [
      { label: 'Engine', value: 'Vulkan' },
      { label: 'Latency', value: '0.14 ms' },
      { label: 'Build', value: 'v4.2.0' },
    ],
    highlights: [
      'Works on Windows 10 & 11, AMD and Intel.',
      'Full Ubisoft Connect, Steam, DX12 & Vulkan support.',
      'Updated rapidly after every seasonal operation patch.',
      '24/7 setup & config support in our Discord.',
    ],
    featureGroups: [
      {
        category: 'Aimbot',
        items: [
          'CQB Micro-Aimbot',
          'Visible Check',
          'Draw FOV Circle',
          'Progressive Recoil Control',
          'Head / Neck / Chest Bone Lock',
          'Legit Smoothing Scale',
          'ADS-Only Activation',
          'Team & Dead Check',
          'Per-Weapon Tuning',
          'Custom Hold / Toggle Key',
        ],
      },
      {
        category: 'Visuals',
        items: [
          'Operator ESP',
          'Corner & Full Box',
          'Full Skeleton & Head Dot',
          'Health Bar & HP Text',
          'Distance & Operator Name',
          'Snaplines',
          'Camera & Drone Scanner',
          'Trap & Gadget ESP',
          'Adjustable Line Thickness',
          'Custom Color Palette',
          'All White / Purple / Cyan Presets',
          'Live 3D Preview Window',
        ],
      },
      {
        category: 'Misc',
        items: [
          'Cloud Config Profiles',
          'Instant Profile Sync',
          'Custom Menu Toggle (INSERT)',
          'One-Key Safe Pause',
        ],
      },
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
      {
        id: 'r6-day',
        name: '1 Day',
        duration: '24 hours',
        price: '$6.99',
        numericPrice: 6.99,
        perDay: '$6.99 / day',
      },
      {
        id: 'r6-week',
        name: '1 Week',
        duration: '7 days',
        price: '$19.99',
        numericPrice: 19.99,
        perDay: '$2.86 / day',
      },
      {
        id: 'r6-month',
        name: '1 Month',
        duration: '30 days',
        price: '$39.99',
        numericPrice: 39.99,
        perDay: '$1.33 / day',
        highlight: true,
        badge: 'Popular',
      },
      {
        id: 'r6-life',
        name: 'Lifetime',
        duration: 'One-time payment',
        price: '$99.99',
        numericPrice: 99.99,
        perDay: 'One-time payment',
      },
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
      'Choose your title (Rob Run, Fortnite, or Rainbow Six Siege), select your preferred plan on the product page, and complete your order through our official Discord server with automated key delivery.',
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
      'Our technical support team operates daily via dedicated tickets in our Discord, assisting with first-time setup, cloud profile tuning, and system compatibility.',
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
    note: 'DirectX 12 render pipeline optimized for smoother overlay frame pacing.',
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
