import { useRef, type MouseEvent } from 'react';
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowRight, ArrowUpRight, Crosshair, Layers, Sparkles } from 'lucide-react';
import { DISCORD_URL } from '../data/products';
import { KetamineLogo } from './KetamineLogo';

/**
 * Cinematic Apple-style sticky scroll theater featuring the real cropped
 * Ketamine in-game menu (main panel + live ESP preview panel) with:
 * - Dramatic 3D perspective unfold + kinetic swing between chapters
 * - Scroll-driven specular glass light sweep across both windows
 * - Real 3D split depth where the ESP Preview detaches & pops forward in Chapter 2
 * - Animated vertical violet scan beam over the ESP preview & floating callout chips
 * - Subtle pointer micro-tilt layered cleanly over scroll transforms
 * - Grounded studio floor shadow + vertical chapter progress rail
 */
export function AppleScrollStage() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 88,
    damping: 22,
    mass: 0.35,
  });

  // Subtle pointer micro-tilt layered on top of scroll choreography
  const ptrX = useMotionValue(0);
  const ptrY = useMotionValue(0);
  const smoothPtrX = useSpring(ptrX, { stiffness: 120, damping: 24 });
  const smoothPtrY = useSpring(ptrY, { stiffness: 120, damping: 24 });
  const microRotateY = useTransform(smoothPtrX, [-0.5, 0.5], [-4, 4]);
  const microRotateX = useTransform(smoothPtrY, [-0.5, 0.5], [3, -3]);

  const handleStageMove = (e: MouseEvent<HTMLDivElement>) => {
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    ptrX.set((e.clientX - rect.left) / rect.width - 0.5);
    ptrY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleStageLeave = () => {
    ptrX.set(0);
    ptrY.set(0);
  };

  // --- HERO TEXT (Phase 1: 0.00 -> 0.18, perfectly centered on load) ---
  const heroOpacity = useTransform(smoothProgress, [0, 0.1, 0.18], [1, 1, 0]);
  const heroY = useTransform(smoothProgress, [0, 0.18], [0, -110]);
  const heroScale = useTransform(smoothProgress, [0, 0.18], [1, 0.94]);
  const mouseCueOpacity = useTransform(smoothProgress, [0, 0.08], [1, 0]);

  // --- DUAL-WINDOW 3D RIG (Hidden below fold on load -> dramatic rise on scroll) ---
  const rigRotateX = useTransform(
    smoothProgress,
    [0.04, 0.24, 0.44, 0.72, 0.94, 1],
    [40, 0, 4, -2, 0, 8]
  );
  const rigRotateY = useTransform(
    smoothProgress,
    [0.04, 0.24, 0.36, 0.56, 0.66, 0.94, 1],
    [0, 0, -13, -13, 12, 12, 0]
  );
  const rigRotateZ = useTransform(
    smoothProgress,
    [0.04, 0.24, 0.36, 0.56, 0.66, 0.94, 1],
    [0, 0, -1.2, -1.2, 1.1, 1.1, 0]
  );
  const rigScale = useTransform(
    smoothProgress,
    [0.04, 0.24, 0.36, 0.56, 0.66, 0.94, 1],
    [0.78, 1.02, 0.9, 0.9, 0.9, 0.9, 0.86]
  );
  const rigY = useTransform(
    smoothProgress,
    [0.02, 0.24, 0.5, 0.94, 1],
    ['92vh', '0vh', '0vh', '0vh', '-6vh']
  );
  const rigX = useTransform(
    smoothProgress,
    [0.04, 0.26, 0.38, 0.56, 0.66, 0.94, 1],
    ['0%', '0%', '22%', '22%', '-23%', '-23%', '-12%']
  );
  const rigOpacity = useTransform(
    smoothProgress,
    [0, 0.06, 0.16, 0.94, 1],
    [0, 0, 1, 1, 0.35]
  );

  // Specular glass sheen sweeping across both panels driven 1:1 by scroll
  const sheenX = useTransform(smoothProgress, [0.1, 0.38, 0.72, 1], ['-130%', '20%', '140%', '240%']);

  // Individual panel 3D split parallax (main panel vs live ESP preview panel)
  const mainPanelOpacity = useTransform(
    smoothProgress,
    [0, 0.56, 0.66, 0.94, 1],
    [1, 1, 0.58, 0.58, 0.85]
  );
  const mainPanelScale = useTransform(
    smoothProgress,
    [0, 0.28, 0.44, 0.56, 0.66, 0.94, 1],
    [1, 1.02, 1.03, 1.0, 0.93, 0.93, 0.98]
  );
  const mainPanelX = useTransform(
    smoothProgress,
    [0, 0.56, 0.66, 0.94, 1],
    [0, 0, -14, -14, -4]
  );
  const mainBorderGlow = useTransform(smoothProgress, [0.32, 0.4, 0.52, 0.6], [0, 1, 1, 0]);

  const previewOffsetX = useTransform(
    smoothProgress,
    [0, 0.26, 0.42, 0.66, 0.94, 1],
    [0, 0, 12, 22, 22, 10]
  );
  const previewOffsetY = useTransform(
    smoothProgress,
    [0, 0.26, 0.42, 0.66, 0.94, 1],
    [0, 0, -10, -14, -14, -6]
  );
  const previewScale = useTransform(
    smoothProgress,
    [0, 0.56, 0.68, 0.94, 1],
    [1, 1, 1.11, 1.11, 1.03]
  );
  const previewGlowOpacity = useTransform(
    smoothProgress,
    [0.56, 0.68, 0.92, 0.99],
    [0, 1, 1, 0]
  );

  // Expanding kinetic violet ring as panels unfold from Hero into Chapter 1
  const pulseRingScale = useTransform(smoothProgress, [0.06, 0.34, 0.68, 0.96], [0.55, 1.28, 1.12, 1.38]);
  const pulseRingOpacity = useTransform(smoothProgress, [0.04, 0.14, 0.28, 0.52, 0.72, 0.98], [0, 0.12, 0.38, 0.22, 0.34, 0.08]);

  // Studio violet rim backlight tracking rig horizontal shift
  const glowScale = useTransform(smoothProgress, [0, 0.45, 0.85], [0.85, 1.22, 1.05]);
  const glowOpacity = useTransform(smoothProgress, [0, 0.24, 0.88, 1], [0.55, 0.9, 0.82, 0.35]);

  // Grounded studio floor shadow beneath the floating panels
  const floorShadowOpacity = useTransform(smoothProgress, [0.06, 0.24, 0.92, 1], [0, 0.85, 0.8, 0.25]);
  const floorShadowScaleX = useTransform(smoothProgress, [0.08, 0.26, 0.68, 0.98], [0.7, 1.05, 0.96, 0.84]);

  // --- CHAPTER 1 EDITORIAL OVERLAY (Left side) ---
  const ch1Opacity = useTransform(smoothProgress, [0.32, 0.4, 0.52, 0.58], [0, 1, 1, 0]);
  const ch1Y = useTransform(smoothProgress, [0.32, 0.4, 0.52, 0.58], [40, 0, 0, -40]);
  const ch1FloatChipY = useTransform(smoothProgress, [0.32, 0.58], [16, -16]);

  // --- CHAPTER 2 EDITORIAL OVERLAY (Right side — stays visible right to handoff) ---
  const ch2Opacity = useTransform(smoothProgress, [0.6, 0.68, 0.92, 0.99], [0, 1, 1, 0]);
  const ch2Y = useTransform(smoothProgress, [0.6, 0.68, 0.92, 0.99], [40, 0, 0, -28]);
  const ch2FloatChipY = useTransform(smoothProgress, [0.6, 0.98], [18, -14]);

  // Vertical chapter rail progress fill
  const railHeight = useTransform(smoothProgress, [0, 1], ['0%', '100%']);

  return (
    <section id="overview" className="relative bg-transparent">
      {/* =========================================================
          DESKTOP CINEMATIC APPLE-STYLE PINNED SCROLL THEATER (lg+)
      ========================================================= */}
      <div
        ref={containerRef}
        onMouseMove={handleStageMove}
        onMouseLeave={handleStageLeave}
        className="relative hidden h-[310vh] lg:block"
      >
        <div className="sticky top-0 flex h-screen w-full items-center justify-center overflow-hidden">
          {/* Dynamic studio purple backlight following the 3D rig */}
          <motion.div
            style={{ scale: glowScale, opacity: glowOpacity, x: rigX }}
            className="pointer-events-none absolute top-1/2 left-1/2 h-[540px] w-[820px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(123,63,228,0.34)_0%,rgba(76,29,149,0.1)_46%,transparent_72%)] blur-3xl"
          />

          {/* Kinetic expanding precision halo ring synced to scroll */}
          <motion.div
            style={{ scale: pulseRingScale, opacity: pulseRingOpacity, x: rigX }}
            className="pointer-events-none absolute top-1/2 left-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#A77BFF]/20 shadow-[0_0_80px_rgba(123,63,228,0.2)]"
          />

          {/* LAYER 1: Hero Editorial Headline + Brand Slogan (perfectly centered in viewport) */}
          <motion.div
            style={{ opacity: heroOpacity, y: heroY, scale: heroScale }}
            className="pointer-events-auto absolute inset-0 z-20 mx-auto flex max-w-4xl flex-col items-center justify-center px-6 pb-8 text-center"
          >
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="mb-5 flex justify-center"
            >
              <KetamineLogo size={112} floating />
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="font-display text-6xl leading-[1.02] font-bold tracking-[-0.04em] text-[#F5F5F7] xl:text-[5rem]"
            >
              Dominate every lobby.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className="mt-3.5 font-display text-sm font-semibold tracking-[0.22em] text-[#A77BFF] uppercase"
            >
              Undetected. Unmatched. Ketamine.
            </motion.p>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto mt-3.5 max-w-lg text-base leading-relaxed font-normal text-[#8E8E93]"
            >
              Private gaming software built for total control, instant access, and zero compromise.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.26, ease: [0.22, 1, 0.36, 1] }}
              className="mt-7 flex items-center justify-center gap-3.5"
            >
              <a
                href="#products"
                className="btn-sheen inline-flex items-center gap-2 rounded-full bg-[#7B3FE4] px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_30px_rgba(123,63,228,0.38)] transition-all hover:bg-[#8B52F2]"
              >
                <span>View Products</span>
                <ArrowRight className="h-4 w-4" />
              </a>

              <a
                href={DISCORD_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-white/[0.14] bg-white/[0.04] px-6 py-3 text-sm font-medium text-[#F5F5F7] backdrop-blur-md transition-all hover:border-white/[0.26] hover:bg-white/[0.08]"
              >
                <span>Discord</span>
                <ArrowUpRight className="h-4 w-4 text-[#A77BFF]" />
              </a>
            </motion.div>
          </motion.div>

          {/* LAYER 2: REAL CROPPED KETAMINE MENU IN CINEMATIC 3D SCROLL RIG */}
          <div className="perspective-1600 pointer-events-none relative z-10 flex w-full max-w-6xl flex-col items-center justify-center px-8">
            <motion.div
              style={{
                rotateX: rigRotateX,
                rotateY: rigRotateY,
                rotateZ: rigRotateZ,
                scale: rigScale,
                y: rigY,
                x: rigX,
                opacity: rigOpacity,
              }}
              className="preserve-3d relative w-full max-w-[780px]"
            >
              {/* Nested pointer micro-tilt wrapper */}
              <motion.div
                style={{ rotateX: microRotateX, rotateY: microRotateY }}
                className="preserve-3d relative flex w-full items-stretch gap-3.5"
              >
                {/* Floating Callout Chip for Chapter 1 (positioned cleanly ABOVE main panel) */}
                <motion.div
                  style={{ opacity: ch1Opacity, y: ch1FloatChipY }}
                  className="pointer-events-none absolute -top-12 left-2 z-30 flex items-center gap-2 rounded-full border border-[#A77BFF]/35 bg-[#090812]/90 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.06em] text-[#E5DAFF] shadow-[0_12px_32px_rgba(0,0,0,0.75)] backdrop-blur-xl"
                >
                  <Layers className="h-3 w-3 text-[#A77BFF]" />
                  <span>VISUALS TAB · ACTIVE</span>
                </motion.div>

                {/* Floating Callout Chip for Chapter 1 (cleanly BELOW main panel) */}
                <motion.div
                  style={{ opacity: ch1Opacity, y: ch1FloatChipY }}
                  className="pointer-events-none absolute -bottom-12 left-[28%] z-30 flex items-center gap-2 rounded-full border border-white/[0.1] bg-[#090812]/90 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.06em] text-[#CFCBE0] shadow-[0_12px_32px_rgba(0,0,0,0.75)] backdrop-blur-xl"
                >
                  <Sparkles className="h-3 w-3 text-[#A77BFF]" />
                  <span>INSTANT COLOR PRESETS · OPTIMIZED</span>
                </motion.div>

                {/* Floating Callout Chip for Chapter 2 (positioned cleanly ABOVE ESP Preview) */}
                <motion.div
                  style={{ opacity: ch2Opacity, y: ch2FloatChipY }}
                  className="pointer-events-none absolute -top-14 right-0 z-30 flex items-center gap-2 rounded-full border border-[#A77BFF]/50 bg-[#0D0A1A]/95 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.06em] text-[#EFE8FF] shadow-[0_12px_32px_rgba(123,63,228,0.35)] backdrop-blur-xl"
                >
                  <Crosshair className="h-3 w-3 text-[#A77BFF]" />
                  <span>LIVE ESP · TARGET 42M</span>
                </motion.div>

                {/* Left Window: Real Cropped KETAMINE Main Menu */}
                <motion.div
                  style={{
                    opacity: mainPanelOpacity,
                    scale: mainPanelScale,
                    x: mainPanelX,
                  }}
                  className="relative w-[71%] overflow-hidden rounded-xl border border-white/[0.11] bg-[#111111] shadow-[0_48px_130px_rgba(0,0,0,0.95),0_0_70px_rgba(123,63,228,0.16)]"
                >
                  {/* Active Chapter 1 violet focus border */}
                  <motion.div
                    style={{ opacity: mainBorderGlow }}
                    className="pointer-events-none absolute inset-0 z-20 rounded-xl ring-1 ring-[#A77BFF]/65 shadow-[inset_0_0_28px_rgba(123,63,228,0.22)]"
                  />

                  {/* Scroll-driven specular glass reflection sweep */}
                  <motion.div
                    style={{ x: sheenX }}
                    className="pointer-events-none absolute inset-y-0 -left-1/2 z-20 w-[70%] skew-x-[-22deg] bg-gradient-to-r from-transparent via-[#DFCFFF]/[0.13] to-transparent"
                  />

                  {/* Subtle horizontal telemetry scanline on Chapter 1 */}
                  <motion.div
                    style={{ opacity: mainBorderGlow }}
                    className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
                  >
                    <motion.div
                      animate={{ y: ['0%', '100%'] }}
                      transition={{ duration: 3.4, repeat: Infinity, ease: 'linear' }}
                      className="h-12 w-full bg-gradient-to-b from-transparent via-[#A77BFF]/[0.09] to-transparent"
                    />
                  </motion.div>

                  <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px bg-gradient-to-r from-transparent via-[#C4A1FF]/80 to-transparent" />
                  <img
                    src="/images/menu-main.png"
                    alt="Ketamine in-game menu interface"
                    className="block h-full w-full object-cover"
                  />
                </motion.div>

                {/* Right Window: Real Cropped Live ESP Preview */}
                <motion.div
                  style={{
                    x: previewOffsetX,
                    y: previewOffsetY,
                    scale: previewScale,
                  }}
                  className="relative w-[29%] overflow-hidden rounded-xl border border-white/[0.12] bg-[#111111] shadow-[0_48px_130px_rgba(0,0,0,0.95),0_0_60px_rgba(123,63,228,0.22)]"
                >
                  {/* Animated violet energy rim when Chapter 2 spotlights ESP Preview */}
                  <motion.div
                    style={{ opacity: previewGlowOpacity }}
                    className="pointer-events-none absolute inset-0 z-20 rounded-xl ring-1 ring-[#B688FF]/90 shadow-[inset_0_0_32px_rgba(123,63,228,0.34),0_0_40px_rgba(123,63,228,0.38)]"
                  />

                  {/* Scroll-driven specular glass reflection sweep */}
                  <motion.div
                    style={{ x: sheenX }}
                    className="pointer-events-none absolute inset-y-0 -left-1/2 z-20 w-[85%] skew-x-[-22deg] bg-gradient-to-r from-transparent via-[#E9DCFF]/[0.16] to-transparent"
                  />

                  {/* Live animated ESP scanner laser sweeping across the character preview */}
                  <motion.div
                    style={{ opacity: previewGlowOpacity }}
                    className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
                  >
                    <motion.div
                      animate={{ top: ['10%', '84%', '10%'] }}
                      transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute inset-x-2 h-[2px] bg-gradient-to-r from-transparent via-[#C4A1FF] to-transparent shadow-[0_0_14px_#A77BFF,0_0_28px_#7B3FE4]"
                    />
                  </motion.div>

                  <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px bg-gradient-to-r from-transparent via-[#C4A1FF]/85 to-transparent" />
                  <img
                    src="/images/menu-preview.png"
                    alt="Ketamine live ESP preview window"
                    className="block h-full w-full object-cover"
                  />
                </motion.div>
              </motion.div>

              {/* Grounded Studio Floor Reflection / Shadow Pool */}
              <motion.div
                style={{ opacity: floorShadowOpacity, scaleX: floorShadowScaleX }}
                className="pointer-events-none mx-auto mt-7 h-7 w-[82%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(123,63,228,0.38)_0%,rgba(0,0,0,0.85)_58%,transparent_80%)] blur-xl"
              />
            </motion.div>
          </div>

          {/* LAYER 3: Apple Scroll Chapter 1 (Left side — Main Menu) */}
          <motion.div
            style={{ opacity: ch1Opacity, y: ch1Y }}
            className="pointer-events-none absolute top-1/2 left-8 z-20 max-w-sm -translate-y-1/2 xl:left-16"
          >
            <p className="text-[11px] font-semibold tracking-[0.18em] text-[#A77BFF] uppercase">
              01 — In-Game Interface
            </p>
            <h2 className="mt-3 font-display text-4xl leading-[1.08] font-bold tracking-[-0.03em] text-white">
              Minimalist control. Zero clutter.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#98989F]">
              Built directly around speed and readability. Toggle player ESP, HUD telemetry, and
              instant color presets from a featherweight dark overlay.
            </p>
            <div className="mt-6 flex items-center gap-8 border-t border-white/[0.08] pt-5">
              <div>
                <p className="flex items-center gap-2 font-display text-xl font-bold text-emerald-400">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Undetected
                </p>
                <p className="mt-0.5 text-xs text-[#7D7D85]">Active protection</p>
              </div>
              <div>
                <p className="font-display text-xl font-bold text-white">Optimized</p>
                <p className="mt-0.5 text-xs text-[#7D7D85]">Zero FPS impact</p>
              </div>
            </div>
          </motion.div>

          {/* LAYER 4: Apple Scroll Chapter 2 (Right side — Live ESP Preview) */}
          <motion.div
            style={{ opacity: ch2Opacity, y: ch2Y }}
            className="pointer-events-none absolute top-1/2 right-8 z-20 max-w-sm -translate-y-1/2 xl:right-16"
          >
            <p className="text-[11px] font-semibold tracking-[0.18em] text-[#A77BFF] uppercase">
              02 — Live Visual Preview
            </p>
            <h2 className="mt-3 font-display text-4xl leading-[1.08] font-bold tracking-[-0.03em] text-white">
              See every tweak in real time.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#98989F]">
              Rotate the live 3D model and style corner boxes, full skeletons, health bars,
              snaplines, and distance markers before you even queue.
            </p>

            <div className="mt-6 space-y-2 border-t border-white/[0.08] pt-5 text-xs font-medium text-[#D1D1D6]">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#7B3FE4]" />
                  Corner & Box ESP
                </span>
                <span className="text-[#8E8E93]">1.5px</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#7B3FE4]" />
                  Full Skeleton & Bones
                </span>
                <span className="text-[#8E8E93]">200m</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Health, Distance & Snaplines
                </span>
                <span className="text-emerald-400">LIVE</span>
              </div>
            </div>
          </motion.div>

          {/* Minimal Vertical Scroll Chapter Progress Rail (far right edge) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-5 z-30 hidden -translate-y-1/2 flex-col items-center gap-2 xl:flex"
          >
            <div className="relative h-28 w-[2px] overflow-hidden rounded-full bg-white/[0.08]">
              <motion.div
                style={{ height: railHeight }}
                className="w-full rounded-full bg-gradient-to-b from-[#5B21B6] via-[#8B52F2] to-[#E2D4FF]"
              />
            </div>
          </div>

          {/* Minimalist Animated Scrolling Mouse Cue */}
          <motion.div
            style={{ opacity: mouseCueOpacity }}
            aria-hidden="true"
            className="pointer-events-none absolute bottom-8 left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-1.5"
          >
            <div className="relative flex h-9 w-[22px] justify-center rounded-full border border-white/25 bg-black/75 pt-2 shadow-[0_8px_24px_rgba(0,0,0,0.75)] backdrop-blur-md">
              <motion.span
                animate={{ y: [0, 10, 10], opacity: [1, 0.9, 0] }}
                transition={{
                  duration: 1.6,
                  repeat: Infinity,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="h-2 w-[3px] rounded-full bg-[#A77BFF] shadow-[0_0_8px_rgba(167,123,255,0.85)]"
              />
            </div>

            <div className="flex flex-col items-center -space-y-1.5">
              {[0, 0.22].map((delay, i) => (
                <motion.svg
                  key={i}
                  width="12"
                  height="8"
                  viewBox="0 0 12 8"
                  fill="none"
                  animate={{ opacity: [0.2, 0.95, 0.2], y: [0, 2, 0] }}
                  transition={{
                    duration: 1.6,
                    repeat: Infinity,
                    delay,
                    ease: 'easeInOut',
                  }}
                >
                  <path
                    d="M1.5 1.5L6 6L10.5 1.5"
                    stroke="#A77BFF"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </motion.svg>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* =========================================================
          MOBILE / TABLET CLEAN EDITORIAL HERO (< lg)
      ========================================================= */}
      <div className="relative overflow-hidden pt-24 pb-16 lg:hidden">
        <div className="pointer-events-none absolute top-0 left-1/2 h-[320px] w-[420px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(123,63,228,0.25)_0%,transparent_70%)] blur-3xl" />

        <div className="relative mx-auto max-w-2xl px-4 text-center sm:px-6">
          <div className="mb-5 flex justify-center">
            <KetamineLogo size={88} floating />
          </div>
          <h1 className="font-display text-4xl leading-[1.06] font-bold tracking-[-0.035em] text-[#F5F5F7] sm:text-5xl">
            Dominate every lobby.
          </h1>
          <p className="mt-3 font-display text-xs font-semibold tracking-[0.2em] text-[#A77BFF] uppercase sm:text-sm">
            Undetected. Unmatched. Ketamine.
          </p>
          <p className="mx-auto mt-3.5 max-w-md text-sm leading-relaxed text-[#8E8E93] sm:text-base">
            Private gaming software built for total control, instant access, and zero compromise.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <a
              href="#products"
              className="btn-sheen inline-flex items-center justify-center gap-2 rounded-full bg-[#7B3FE4] px-6 py-3 text-sm font-semibold text-white"
            >
              <span>View Products</span>
              <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href={DISCORD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/[0.14] bg-white/[0.04] px-6 py-3 text-sm font-medium text-white"
            >
              <span>Discord</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>

          {/* Clean Cropped Real Menu Showcase on Mobile */}
          <div className="mt-10 grid grid-cols-12 gap-2.5">
            <div className="col-span-8 overflow-hidden rounded-xl border border-white/[0.1] bg-[#111111] shadow-[0_20px_50px_rgba(0,0,0,0.85)]">
              <img
                src="/images/menu-main.png"
                alt="Ketamine in-game menu"
                className="block h-full w-full object-cover"
              />
            </div>
            <div className="col-span-4 overflow-hidden rounded-xl border border-white/[0.1] bg-[#111111] shadow-[0_20px_50px_rgba(0,0,0,0.85)]">
              <img
                src="/images/menu-preview.png"
                alt="Ketamine ESP preview"
                className="block h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
