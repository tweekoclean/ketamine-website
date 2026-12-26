import { AnimatePresence, motion } from 'framer-motion';

interface PageLoaderProps {
  visible: boolean;
  mode: 'boot' | 'transition';
  label?: string;
}

/**
 * Sleek dark-luxury boot splash and page-transition overlay
 * centered on the photorealistic 3D Ketamine pill emblem.
 */
export function PageLoader({ visible, mode, label }: PageLoaderProps) {
  const isBoot = mode === 'boot';

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key={`${mode}-${label ?? 'init'}`}
          initial={{ opacity: isBoot ? 1 : 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] } }}
          transition={{ duration: isBoot ? 0.15 : 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#040308]"
          aria-live="polite"
          aria-busy="true"
        >
          {/* Subtle studio violet ambient bloom */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0.3 }}
            animate={{ scale: 1.15, opacity: 0.85 }}
            exit={{ scale: 1.35, opacity: 0 }}
            transition={{ duration: isBoot ? 0.9 : 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(123,63,228,0.28)_0%,rgba(76,29,149,0.08)_48%,transparent_72%)] blur-3xl"
          />

          {/* Subtle hexagonal precision backdrop */}
          <div className="studio-hex-mesh pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(circle_at_50%_50%,#000_12%,transparent_65%)]" />

          {/* Center Emblem + Brand Lockup */}
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 1.04 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex flex-col items-center"
          >
            {/* 3D Pill with subtle rotating luminous halo ring */}
            <div className="relative flex h-24 w-24 items-center justify-center">
              <motion.span
                animate={{ rotate: 360 }}
                transition={{ duration: 2.8, repeat: Infinity, ease: 'linear' }}
                className="pointer-events-none absolute inset-0 rounded-full border border-transparent border-t-[#A77BFF]/75 border-r-[#7B3FE4]/35"
              />
              <motion.img
                src="/images/ketamine-pill.png"
                alt="Ketamine"
                initial={{ scale: 0.86, rotate: -10 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="h-16 w-16 object-contain drop-shadow-[0_12px_28px_rgba(123,63,228,0.58)]"
              />
            </div>

            <span className="mt-5 bg-gradient-to-b from-white via-[#F5F2FF] to-[#B9AED6] bg-clip-text font-display text-sm font-extrabold tracking-[0.34em] text-transparent">
              KETAMINE
            </span>

            {/* Razor-thin animated progress bar */}
            <div className="mt-4 h-[2px] w-40 overflow-hidden rounded-full bg-white/[0.08]">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{
                  duration: isBoot ? 0.85 : 0.36,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="h-full origin-left rounded-full bg-gradient-to-r from-[#5B21B6] via-[#8B52F2] to-[#E2D4FF]"
              />
            </div>

            {label && (
              <span className="mt-3 text-[11px] font-semibold tracking-[0.2em] text-[#8E8E93] uppercase">
                {label}
              </span>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
