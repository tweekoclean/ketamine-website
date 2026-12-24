import { useEffect } from 'react';
import { motion, useMotionValue, useScroll, useSpring, useTransform } from 'framer-motion';

/**
 * Layered dark studio backdrop:
 * - Subtle architectural coordinate + hex precision mesh illuminated selectively by light
 * - Scroll-linked volumetric royal-violet studio lighting & diagonal light rays
 * - Spring-tracked cursor ambient light on desktop
 * - Ultra-fine monochrome OLED film grain to eliminate flat black banding
 */
export function StudioBackdrop() {
  const { scrollYProgress } = useScroll();
  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 70,
    damping: 24,
    mass: 0.4,
  });

  // Scroll-reactive light choreography
  const topLightY = useTransform(smoothScroll, [0, 1], ['0%', '-18%']);
  const midLightY = useTransform(smoothScroll, [0, 1], ['12%', '-28%']);
  const midLightX = useTransform(smoothScroll, [0, 0.5, 1], ['-10%', '14%', '-6%']);
  const bottomLightY = useTransform(smoothScroll, [0, 1], ['22%', '-10%']);
  const gridY = useTransform(smoothScroll, [0, 1], ['0%', '-10%']);
  const beamRotate = useTransform(smoothScroll, [0, 1], [-18, -8]);

  // Smooth cursor-reactive ambient studio glow (desktop only)
  const rawX = useMotionValue(-600);
  const rawY = useMotionValue(-600);
  const cursorX = useSpring(rawX, { stiffness: 120, damping: 28, mass: 0.5 });
  const cursorY = useSpring(rawY, { stiffness: 120, damping: 28, mass: 0.5 });

  useEffect(() => {
    if (window.matchMedia('(pointer: coarse)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const onMove = (e: PointerEvent) => {
      rawX.set(e.clientX - 280);
      rawY.set(e.clientY - 280);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [rawX, rawY]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#040308]"
    >
      {/* 1. Deep Obsidian Base Vertical Tone */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_85%_55%_at_50%_-10%,rgba(123,63,228,0.22)_0%,rgba(34,15,68,0.14)_38%,rgba(4,3,8,0)_74%)]" />

      {/* 2. Architectural Precision Grid + Subtle Logo Hex Mesh (scroll parallax) */}
      <motion.div
        style={{ y: gridY }}
        className="studio-grid-mesh absolute -inset-x-0 -top-24 h-[135vh] opacity-70 [mask-image:radial-gradient(ellipse_80%_65%_at_50%_35%,#000_25%,transparent_100%)]"
      />
      <motion.div
        style={{ y: gridY }}
        className="studio-hex-mesh absolute -inset-x-0 -top-24 h-[135vh] opacity-55 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_20%,#000_15%,transparent_95%)]"
      />

      {/* 3. Volumetric Diagonal Studio Light Beams */}
      <motion.div
        style={{ rotate: beamRotate, y: topLightY }}
        className="absolute -top-[28%] left-[12%] h-[95vh] w-[340px] origin-top bg-gradient-to-b from-[#9F6BFF]/[0.16] via-[#7B3FE4]/[0.07] to-transparent blur-3xl"
      />
      <motion.div
        style={{ rotate: 22, y: topLightY }}
        className="absolute -top-[24%] right-[10%] h-[85vh] w-[280px] origin-top bg-gradient-to-b from-[#C4B5FD]/[0.12] via-[#5B21B6]/[0.07] to-transparent blur-3xl"
      />

      {/* 4. Scroll-Linked Volumetric Royal-Violet Pools */}
      <motion.div
        style={{ y: midLightY, x: midLightX }}
        className="studio-drift-a absolute top-[34%] left-[18%] h-[560px] w-[680px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(123,63,228,0.18)_0%,rgba(76,29,149,0.07)_48%,transparent_72%)] blur-3xl"
      />

      <motion.div
        style={{ y: bottomLightY }}
        className="studio-drift-b absolute -right-24 bottom-[-12%] h-[520px] w-[620px] rounded-full bg-[radial-gradient(circle_at_center,rgba(155,107,255,0.15)_0%,rgba(76,29,149,0.06)_50%,transparent_74%)] blur-3xl"
      />

      {/* 5. Tactile Cursor-Tracking Ambient Studio Halo */}
      <motion.div
        style={{ x: cursorX, y: cursorY }}
        className="hidden h-[560px] w-[560px] rounded-full bg-[radial-gradient(circle_at_center,rgba(139,82,242,0.12)_0%,rgba(123,63,228,0.04)_42%,transparent_70%)] blur-2xl lg:block"
      />

      {/* 6. Fine Monochrome Film Grain Overlay (prevents flat digital black) */}
      <div className="studio-grain absolute inset-0 opacity-[0.032] mix-blend-overlay" />

      {/* 7. Soft Edge Vignette for Contrast Discipline */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_80%_at_50%_50%,transparent_48%,rgba(2,2,5,0.72)_100%)]" />
    </div>
  );
}
